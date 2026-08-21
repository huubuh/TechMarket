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
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.security.SecureRandom;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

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
    private static final String TOKEN_PREFIX_VERIFY = "token:verify:";
    private final SecureRandom random = new SecureRandom();
    private final RestTemplate restTemplate = new RestTemplate();

    @Transactional
    public String register(RegisterRequest request) {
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

        userRepository.save(user);

        // Send Hybrid Verification Email (Button + OTP)
        sendVerifyOtp(user.getEmail());

        return user.getEmail();
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản với email: " + request.getEmail()));

        // STRICT REQUIREMENT: Check if email is verified
        if (!Boolean.TRUE.equals(user.getIsVerified())) {
            // Re-send verification email
            sendVerifyOtp(user.getEmail());
            throw new DisabledException("Tài khoản chưa xác thực Email. Chúng tôi đã gửi lại email kích hoạt đến " + user.getEmail());
        }

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();

        String accessToken = tokenProvider.generateAccessToken(authentication);
        String refreshToken = tokenProvider.generateRefreshToken(userDetails.getId());

        return buildAuthResponse(user, accessToken, refreshToken);
    }

    @Transactional
    public AuthResponse googleLogin(GoogleLoginRequest request) {
        String url = "https://oauth2.googleapis.com/tokeninfo?id_token=" + request.getIdToken();
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> googleInfo = restTemplate.getForObject(url, Map.class);

            if (googleInfo == null || !googleInfo.containsKey("email")) {
                throw new IllegalArgumentException("Google ID Token không hợp lệ hoặc đã hết hạn");
            }

            String email = (String) googleInfo.get("email");
            String name = (String) googleInfo.getOrDefault("name", email.split("@")[0]);
            String picture = (String) googleInfo.get("picture");

            // Find existing user or register new Google user
            User user = userRepository.findByEmail(email).orElseGet(() -> {
                User newUser = User.builder()
                        .fullName(name)
                        .email(email)
                        .avatarUrl(picture)
                        .passwordHash(passwordEncoder.encode(UUID.randomUUID().toString()))
                        .role(User.Role.USER)
                        .provider(User.AuthProvider.GOOGLE)
                        .isVerified(true)
                        .build();
                return userRepository.save(newUser);
            });

            // Update avatar or verification status if needed
            if (user.getAvatarUrl() == null && picture != null) {
                user.setAvatarUrl(picture);
            }
            if (!Boolean.TRUE.equals(user.getIsVerified())) {
                user.setIsVerified(true);
            }
            user = userRepository.save(user);

            String accessToken = tokenProvider.generateAccessToken(user.getId(), user.getEmail(), user.getRole().name());
            String refreshToken = tokenProvider.generateRefreshToken(user.getId());

            return buildAuthResponse(user, accessToken, refreshToken);
        } catch (Exception e) {
            throw new IllegalArgumentException("Xác thực Google OAuth2 thất bại: " + e.getMessage());
        }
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
        String verifyToken = UUID.randomUUID().toString();

        // Store OTP & Token in Redis for 10 minutes
        redisTemplate.opsForValue().set(OTP_PREFIX_VERIFY + email, otp, 10, TimeUnit.MINUTES);
        redisTemplate.opsForValue().set(TOKEN_PREFIX_VERIFY + verifyToken, email, 10, TimeUnit.MINUTES);

        emailService.sendHybridVerificationEmail(email, otp, verifyToken);
    }

    @Transactional
    public AuthResponse verifyEmail(VerifyEmailRequest request) {
        String targetEmail = request.getEmail();
        boolean isValid = false;

        // Check 1-Click Verification Token first if present
        if (request.getToken() != null && !request.getToken().isBlank()) {
            String cachedEmail = (String) redisTemplate.opsForValue().get(TOKEN_PREFIX_VERIFY + request.getToken());
            if (cachedEmail != null && cachedEmail.equalsIgnoreCase(request.getEmail())) {
                isValid = true;
                redisTemplate.delete(TOKEN_PREFIX_VERIFY + request.getToken());
            }
        }

        // Check OTP code if token check hasn't passed
        if (!isValid && request.getOtpCode() != null && !request.getOtpCode().isBlank()) {
            String cachedOtp = (String) redisTemplate.opsForValue().get(OTP_PREFIX_VERIFY + targetEmail);
            if (cachedOtp != null && cachedOtp.equals(request.getOtpCode())) {
                isValid = true;
            }
        }

        if (!isValid) {
            throw new IllegalArgumentException("Mã OTP hoặc Link kích hoạt không hợp lệ hoặc đã hết hạn");
        }

        User user = userRepository.findByEmail(targetEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", targetEmail));

        user.setIsVerified(true);
        user = userRepository.save(user);
        redisTemplate.delete(OTP_PREFIX_VERIFY + targetEmail);

        // Generate tokens & return AuthResponse for immediate login
        String accessToken = tokenProvider.generateAccessToken(user.getId(), user.getEmail(), user.getRole().name());
        String refreshToken = tokenProvider.generateRefreshToken(user.getId());

        return buildAuthResponse(user, accessToken, refreshToken);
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
            throw new IllegalArgumentException("Mã OTP khôi phục mật khẩu không đúng hoặc đã hết hạn");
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
