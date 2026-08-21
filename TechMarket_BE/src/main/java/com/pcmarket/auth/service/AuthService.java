package com.pcmarket.auth.service;

import com.pcmarket.auth.dto.*;
import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.auth.security.JwtTokenProvider;
import com.pcmarket.common.exception.DuplicateResourceException;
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
import java.util.concurrent.TimeUnit;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;
    private final EmailService emailService;
    private final RedisTemplate<String, Object> redisTemplate;

    private static final String OTP_PREFIX_FORGOT = "otp:forgot:";
    private static final String OTP_PREFIX_VERIFY = "otp:verify:";
    private final SecureRandom random = new SecureRandom();

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("Email đã được sử dụng: " + request.getEmail());
        }

        User user = User.builder()
                .fullName(request.getFullName())
                .email(request.getEmail())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .role(User.Role.USER)
                .provider(User.AuthProvider.LOCAL)
                .isVerified(false)
                .build();

        user = userRepository.save(user);

        // Send Email Verification OTP in background
        sendVerifyOtp(user.getEmail());

        String accessToken = tokenProvider.generateAccessToken(
                user.getId(), user.getEmail(), user.getRole().name());
        String refreshToken = tokenProvider.generateRefreshToken(user.getId());

        return buildAuthResponse(user, accessToken, refreshToken);
    }

    public AuthResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();

        String accessToken = tokenProvider.generateAccessToken(authentication);
        String refreshToken = tokenProvider.generateRefreshToken(userDetails.getId());

        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userDetails.getId()));

        return buildAuthResponse(user, accessToken, refreshToken);
    }

    public AuthResponse refreshToken(String refreshToken) {
        if (!tokenProvider.validateToken(refreshToken)) {
            throw new IllegalArgumentException("Refresh token không hợp lệ hoặc đã hết hạn");
        }

        UUID userId = tokenProvider.getUserIdFromToken(refreshToken);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        String newAccessToken = tokenProvider.generateAccessToken(
                user.getId(), user.getEmail(), user.getRole().name());
        String newRefreshToken = tokenProvider.generateRefreshToken(user.getId());

        return buildAuthResponse(user, newAccessToken, newRefreshToken);
    }

    public void sendVerifyOtp(String email) {
        String otp = generateOtpCode();
        redisTemplate.opsForValue().set(OTP_PREFIX_VERIFY + email, otp, 10, TimeUnit.MINUTES);

        emailService.sendOtpEmail(
                email,
                otp,
                "TechMarket.AI - Mã OTP xác thực email tài khoản",
                "Xác thực Email tài khoản",
                "Vui lòng sử dụng mã OTP bên dưới để xác thực email tài khoản TechMarket.AI của bạn:"
        );
    }

    @Transactional
    public void verifyEmail(VerifyEmailRequest request) {
        String cachedOtp = (String) redisTemplate.opsForValue().get(OTP_PREFIX_VERIFY + request.getEmail());
        if (cachedOtp == null || !cachedOtp.equals(request.getOtpCode())) {
            throw new IllegalArgumentException("Mã OTP không hợp lệ hoặc đã hết hạn");
        }

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", request.getEmail()));

        user.setIsVerified(true);
        userRepository.save(user);
        redisTemplate.delete(OTP_PREFIX_VERIFY + request.getEmail());
    }

    public void forgotPassword(ForgotPasswordRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản với email: " + request.getEmail()));

        String otp = generateOtpCode();
        redisTemplate.opsForValue().set(OTP_PREFIX_FORGOT + request.getEmail(), otp, 10, TimeUnit.MINUTES);

        emailService.sendOtpEmail(
                user.getEmail(),
                otp,
                "TechMarket.AI - Mã OTP khôi phục mật khẩu",
                "Khôi phục mật khẩu tài khoản",
                "Bạn đã yêu cầu đặt lại mật khẩu. Vui lòng sử dụng mã OTP bên dưới để lấy lại mật khẩu:"
        );
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        String cachedOtp = (String) redisTemplate.opsForValue().get(OTP_PREFIX_FORGOT + request.getEmail());
        if (cachedOtp == null || !cachedOtp.equals(request.getOtpCode())) {
            throw new IllegalArgumentException("Mã OTP khôi phục mật khẩu không hợp lệ hoặc đã hết hạn");
        }

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", request.getEmail()));

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        redisTemplate.delete(OTP_PREFIX_FORGOT + request.getEmail());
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
