package com.pcmarket.auth.service;

import com.pcmarket.auth.dto.*;
import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.auth.security.GoogleTokenVerifier;
import com.pcmarket.auth.security.JwtTokenProvider;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.DuplicateResourceException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.common.service.EmailService;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import org.springframework.security.authentication.LockedException;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;
    private final EmailService emailService;
    private final RedisTemplate<String, Object> redisTemplate;
    private final GoogleTokenVerifier googleTokenVerifier;

    private static final String OTP_PREFIX_FORGOT = "otp:forgot:";
    private static final String OTP_PREFIX_VERIFY = "otp:verify:";
    private static final Duration OTP_TTL = Duration.ofMinutes(10);
    private static final Duration OTP_RESEND_COOLDOWN = Duration.ofMinutes(1);
    private static final int OTP_MAX_ATTEMPTS = 5;
    private final SecureRandom random = new SecureRandom();

    @Transactional
    public String register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("Email đã được sử dụng: " + request.getEmail());
        }

        User user = User.builder()
                .fullName(request.getFullName())
                .email(request.getEmail())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(User.Role.USER)
                .provider(User.AuthProvider.LOCAL)
                .isVerified(false)
                .build();

        userRepository.save(user);
        issueVerifyOtp(user.getEmail());

        return user.getEmail();
    }

    private static final DateTimeFormatter LOCK_DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    // Kiểm mật khẩu trước, đúng mật khẩu mới báo chưa xác thực để không lộ trạng thái tài khoản.
    public AuthResponse login(LoginRequest request) {
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
            );
        } catch (LockedException ex) {
            User lockedUser = userRepository.findByEmail(request.getEmail()).orElse(null);
            throw new IllegalArgumentException(buildLockedMessage(lockedUser));
        }
        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        if (user.isCurrentlyLocked()) {
            throw new IllegalArgumentException(buildLockedMessage(user));
        }

        if (!Boolean.TRUE.equals(user.getIsVerified())) {
            issueVerifyOtp(user.getEmail());
            throw new AppException(ErrorCode.EMAIL_NOT_VERIFIED);
        }

        String accessToken = tokenProvider.generateAccessToken(authentication);
        String refreshToken = tokenProvider.generateRefreshToken(userDetails.getId());

        return buildAuthResponse(user, accessToken, refreshToken);
    }

    @Transactional
    public AuthResponse googleLogin(GoogleLoginRequest request) {
        GoogleTokenVerifier.GoogleProfile profile = googleTokenVerifier.verify(request.getIdToken());

        User user = userRepository.findByEmail(profile.email()).orElseGet(() -> userRepository.save(User.builder()
                .fullName(profile.name())
                .email(profile.email())
                .avatarUrl(profile.picture())
                .passwordHash(passwordEncoder.encode(UUID.randomUUID().toString()))
                .role(User.Role.USER)
                .provider(User.AuthProvider.GOOGLE)
                .isVerified(true)
                .build()));

        if (user.isCurrentlyLocked()) {
            throw new IllegalArgumentException(buildLockedMessage(user));
        }

        if (user.getAvatarUrl() == null && profile.picture() != null) {
            user.setAvatarUrl(profile.picture());
        }
        // Google đã xác minh email nên tài khoản cùng email được coi là đã xác thực.
        if (!Boolean.TRUE.equals(user.getIsVerified())) {
            user.setIsVerified(true);
        }
        user = userRepository.save(user);

        String accessToken = tokenProvider.generateAccessToken(user.getId(), user.getEmail(), user.getRole().name());
        String refreshToken = tokenProvider.generateRefreshToken(user.getId());

        return buildAuthResponse(user, accessToken, refreshToken);
    }

    public AuthResponse refreshToken(String refreshToken) {
        if (refreshToken == null || !tokenProvider.validateRefreshToken(refreshToken)) {
            throw new AppException(ErrorCode.REFRESH_TOKEN_INVALID);
        }

        UUID userId = tokenProvider.getUserIdFromToken(refreshToken);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        if (user.isCurrentlyLocked()) {
            throw new IllegalArgumentException(buildLockedMessage(user));
        }

        String newAccessToken = tokenProvider.generateAccessToken(
                user.getId(), user.getEmail(), user.getRole().name());
        String newRefreshToken = tokenProvider.generateRefreshToken(user.getId());

        return buildAuthResponse(user, newAccessToken, newRefreshToken);
    }

    private String buildLockedMessage(User user) {
        if (user == null) {
            return "Tài khoản của bạn hiện đang bị khóa. Vui lòng liên hệ quản trị viên.";
        }
        String duration = user.getLockedUntil() == null
                ? "vô thời hạn"
                : "đến " + user.getLockedUntil().format(LOCK_DATE_FORMAT);
        String reason = user.getLockReason() != null && !user.getLockReason().isBlank()
                ? " Lý do: " + user.getLockReason()
                : "";
        return "Tài khoản của bạn đã bị khóa " + duration + "." + reason;
    }

    // Chỉ gửi lại cho tài khoản chưa xác thực, email lạ thì bỏ qua để không lộ tài khoản.
    public void resendVerifyOtp(String email) {
        boolean pending = userRepository.findByEmail(email)
                .map(user -> !Boolean.TRUE.equals(user.getIsVerified()))
                .orElse(false);
        if (pending && !issueVerifyOtp(email)) {
            throw new AppException(ErrorCode.OTP_RESEND_TOO_SOON);
        }
    }

    @Transactional
    public AuthResponse verifyEmail(VerifyEmailRequest request) {
        checkOtp(OTP_PREFIX_VERIFY, request.getEmail(), request.getOtpCode());

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", request.getEmail()));

        user.setIsVerified(true);
        user = userRepository.save(user);

        String accessToken = tokenProvider.generateAccessToken(user.getId(), user.getEmail(), user.getRole().name());
        String refreshToken = tokenProvider.generateRefreshToken(user.getId());

        return buildAuthResponse(user, accessToken, refreshToken);
    }

    public void forgotPassword(ForgotPasswordRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản với email: " + request.getEmail()));

        boolean sent = issueOtp(OTP_PREFIX_FORGOT, user.getEmail(),
                "TechMarket.AI - Mã OTP khôi phục mật khẩu",
                "Khôi phục mật khẩu tài khoản",
                "Bạn đã yêu cầu đặt lại mật khẩu. Vui lòng sử dụng mã OTP bên dưới để lấy lại mật khẩu:");
        if (!sent) throw new AppException(ErrorCode.OTP_RESEND_TOO_SOON);
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        checkOtp(OTP_PREFIX_FORGOT, request.getEmail(), request.getOtpCode());

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", request.getEmail()));

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    private boolean issueVerifyOtp(String email) {
        return issueOtp(OTP_PREFIX_VERIFY, email,
                "TechMarket.AI - Mã OTP xác thực tài khoản",
                "Xác thực Email tài khoản",
                "Chào bạn, vui lòng sử dụng mã OTP 6 chữ số dưới đây để kích hoạt tài khoản TechMarket.AI:");
    }

    // Gửi mã mới, chặn gửi dồn dập trong thời gian chờ.
    private boolean issueOtp(String prefix, String email, String subject, String title, String description) {
        Boolean allowed = redisTemplate.opsForValue()
                .setIfAbsent(prefix + "cooldown:" + email, "1", OTP_RESEND_COOLDOWN);
        if (!Boolean.TRUE.equals(allowed)) return false;

        String otp = generateOtpCode();
        redisTemplate.opsForValue().set(prefix + email, otp, OTP_TTL);
        redisTemplate.delete(prefix + "attempts:" + email);
        emailService.sendOtpEmail(email, otp, subject, title, description);
        return true;
    }

    // Nhập sai quá số lần cho phép thì hủy mã để chống dò.
    private void checkOtp(String prefix, String email, String otpCode) {
        String otpKey = prefix + email;
        String attemptsKey = prefix + "attempts:" + email;
        Object cachedOtp = redisTemplate.opsForValue().get(otpKey);
        if (cachedOtp == null) throw new AppException(ErrorCode.OTP_INVALID);

        if (cachedOtp.equals(otpCode)) {
            redisTemplate.delete(List.of(otpKey, attemptsKey));
            return;
        }

        Long attempts = redisTemplate.opsForValue().increment(attemptsKey);
        redisTemplate.expire(attemptsKey, OTP_TTL);
        if (attempts != null && attempts >= OTP_MAX_ATTEMPTS) {
            redisTemplate.delete(List.of(otpKey, attemptsKey));
            throw new AppException(ErrorCode.OTP_TOO_MANY_ATTEMPTS);
        }
        throw new AppException(ErrorCode.OTP_INVALID);
    }

    private String generateOtpCode() {
        int number = random.nextInt(900000) + 100000;
        return String.valueOf(number);
    }

    private AuthResponse buildAuthResponse(User user, String accessToken, String refreshToken) {
        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .user(AuthResponse.UserInfo.builder()
                        .id(user.getId().toString())
                        .email(user.getEmail())
                        .fullName(user.getFullName())
                        .avatarUrl(user.getAvatarUrl())
                        .role(user.getRole().name())
                        .build())
                .build();
    }
}
