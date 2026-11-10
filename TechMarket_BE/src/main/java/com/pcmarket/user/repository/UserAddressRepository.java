package com.pcmarket.user.repository;

import com.pcmarket.user.entity.UserAddress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserAddressRepository extends JpaRepository<UserAddress, UUID> {

    List<UserAddress> findByUser_IdOrderByDefaultAddressDescCreatedAtAsc(UUID userId);

    Optional<UserAddress> findByIdAndUser_Id(UUID id, UUID userId);

    long countByUser_Id(UUID userId);

    // Bỏ địa chỉ mặc định cũ.
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update UserAddress a set a.defaultAddress = false where a.user.id = :userId and a.defaultAddress = true")
    void clearDefault(UUID userId);
}
