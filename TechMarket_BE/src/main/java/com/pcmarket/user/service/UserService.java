package com.pcmarket.user.service;

import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.user.dto.ChangePasswordRequest;
import com.pcmarket.user.dto.UpdateProfileRequest;
import com.pcmarket.user.dto.UserProfileDto;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public UserProfileDto getProfile(UUID userId) {
        User user = findUserById(userId);
        return toProfileDto(user);
    }

    @Transactional(readOnly = true)
    public UserProfileDto getPublicProfile(UUID userId) {
        User user = findUserById(userId);
        return UserProfileDto.builder()
                .id(user.getId().toString())
                .fullName(user.getFullName())
                .avatarUrl(user.getAvatarUrl())
                .city(user.getCity())
                .district(user.getDistrict())
                .bio(user.getBio())
                .isVerified(user.getIsVerified())
                .createdAt(user.getCreatedAt())
                .build();
    }

    @Transactional
    public UserProfileDto updateProfile(UUID userId, UpdateProfileRequest request) {
        User user = findUserById(userId);

        if (request.getFullName() != null) user.setFullName(request.getFullName());
        if (request.getPhone() != null) user.setPhone(request.getPhone());
        if (request.getCity() != null) user.setCity(request.getCity());
        if (request.getDistrict() != null) user.setDistrict(request.getDistrict());
        if (request.getWard() != null) user.setWard(request.getWard());
        if (request.getAddress() != null) user.setAddress(request.getAddress());
        if (request.getLatitude() != null) user.setLatitude(request.getLatitude());
        if (request.getLongitude() != null) user.setLongitude(request.getLongitude());
        if (request.getAvatarUrl() != null) user.setAvatarUrl(request.getAvatarUrl());

        // Identity verification (CCCD)
        if (request.getIdentityNumber() != null) user.setIdentityNumber(request.getIdentityNumber());
        if (request.getIdentityIssueDate() != null) user.setIdentityIssueDate(request.getIdentityIssueDate());
        if (request.getIdentityIssuePlace() != null) user.setIdentityIssuePlace(request.getIdentityIssuePlace());

        // Demographics & Bio
        if (request.getGender() != null) {
            try {
                user.setGender(User.Gender.valueOf(request.getGender().toUpperCase()));
            } catch (Exception ignored) {}
        }
        if (request.getDateOfBirth() != null) user.setDateOfBirth(request.getDateOfBirth());
        if (request.getBio() != null) user.setBio(request.getBio());

        // Bank Account
        if (request.getBankName() != null) user.setBankName(request.getBankName());
        if (request.getBankAccountNumber() != null) user.setBankAccountNumber(request.getBankAccountNumber());
        if (request.getBankAccountName() != null) user.setBankAccountName(request.getBankAccountName());

        user = userRepository.save(user);
        return toProfileDto(user);
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        User user = findUserById(userId);

        if (user.getPasswordHash() != null && !passwordEncoder.matches(request.getOldPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Mật khẩu hiện tại không chính xác");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    private User findUserById(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
    }

    private UserProfileDto toProfileDto(User user) {
        return UserProfileDto.builder()
                .id(user.getId().toString())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .avatarUrl(user.getAvatarUrl())
                .phone(user.getPhone())
                .role(user.getRole().name())
                .city(user.getCity())
                .district(user.getDistrict())
                .ward(user.getWard())
                .address(user.getAddress())
                .latitude(user.getLatitude())
                .longitude(user.getLongitude())

                // Identity (CCCD)
                .identityNumber(user.getIdentityNumber())
                .identityIssueDate(user.getIdentityIssueDate())
                .identityIssuePlace(user.getIdentityIssuePlace())

                // Demographics & Bio
                .gender(user.getGender() != null ? user.getGender().name() : null)
                .dateOfBirth(user.getDateOfBirth())
                .bio(user.getBio())

                // Bank Account
                .bankName(user.getBankName())
                .bankAccountNumber(user.getBankAccountNumber())
                .bankAccountName(user.getBankAccountName())

                .isVerified(user.getIsVerified())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
