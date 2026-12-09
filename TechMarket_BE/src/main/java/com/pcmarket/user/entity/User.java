package com.pcmarket.user.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "password_hash")
    private String passwordHash;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(name = "avatar_url")
    private String avatarUrl;

    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Role role = Role.USER;

    // Location & Address Hierarchy
    private String city;
    private String district;
    private String ward;
    private String address;

    // Identity Verification (CCCD)
    @Column(name = "identity_number")
    private String identityNumber;

    @Column(name = "identity_issue_date")
    private LocalDate identityIssueDate;

    @Column(name = "identity_issue_place")
    private String identityIssuePlace;

    // Demographics & Bio
    @Enumerated(EnumType.STRING)
    private Gender gender;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Column(columnDefinition = "TEXT")
    private String bio;

    // Bank Payout Account
    @Column(name = "bank_name")
    private String bankName;

    @Column(name = "bank_account_number")
    private String bankAccountNumber;

    @Column(name = "bank_account_name")
    private String bankAccountName;

    @Column(name = "is_verified")
    @Builder.Default
    private Boolean isVerified = false;

    @Column(name = "is_locked", nullable = false)
    @Builder.Default
    private Boolean isLocked = false;

    @Column(name = "locked_until")
    private LocalDateTime lockedUntil;

    @Column(name = "lock_reason", length = 500)
    private String lockReason;

    @Column(name = "locked_at")
    private LocalDateTime lockedAt;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private AuthProvider provider = AuthProvider.LOCAL;

    @Column(name = "provider_id")
    private String providerId;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "last_seen_at")
    private LocalDateTime lastSeenAt;

    public boolean hasContactInfo() {
        return hasText(phone) && hasText(address) && hasText(ward) && hasText(city);
    }

    /** Khu vực hiển thị công khai, không có số nhà. */
    public String publicArea() {
        return hasText(ward) && hasText(city) ? ward.trim() + ", " + city.trim() : null;
    }

    /** Kiểm tra tài khoản hiện có đang trong thời gian bị khóa hay không. */
    public boolean isCurrentlyLocked() {
        if (!Boolean.TRUE.equals(isLocked)) return false;
        return lockedUntil == null || lockedUntil.isAfter(LocalDateTime.now());
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    public enum Role {
        USER, SELLER, ADMIN
    }

    public enum AuthProvider {
        LOCAL, GOOGLE
    }

    public enum Gender {
        MALE, FEMALE, OTHER
    }
}
