package com.pcmarket.user.service;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.user.dto.UserAddressRequest;
import com.pcmarket.user.dto.UserAddressResponse;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.entity.UserAddress;
import com.pcmarket.user.mapper.UserAddressMapper;
import com.pcmarket.user.repository.UserAddressRepository;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserAddressServiceImpl implements UserAddressService {

    private final UserAddressRepository addressRepository;
    private final UserRepository userRepository;
    private final ListingRepository listingRepository;
    private final UserAddressMapper addressMapper;

    @Override
    @Transactional(readOnly = true)
    public List<UserAddressResponse> getMyAddresses(UUID userId) {
        return addressRepository.findByUser_IdOrderByDefaultAddressDescCreatedAtAsc(userId).stream()
                .map(addressMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public UserAddressResponse create(UUID userId, UserAddressRequest request) {
        long count = addressRepository.countByUser_Id(userId);
        if (count >= UserAddress.MAX_PER_USER) throw new AppException(ErrorCode.ADDRESS_LIMIT_REACHED);
        User user = userRepository.findById(userId).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));

        // Địa chỉ đầu tiên tự thành mặc định.
        UserAddress address = UserAddress.builder().user(user).defaultAddress(count == 0).build();
        apply(address, request);
        address = addressRepository.save(address);
        if (address.isDefaultAddress()) syncProfile(user, address);
        return addressMapper.toResponse(address);
    }

    @Override
    @Transactional
    public UserAddressResponse update(UUID userId, UUID addressId, UserAddressRequest request) {
        UserAddress address = getOwned(userId, addressId);
        apply(address, request);
        if (address.isDefaultAddress()) syncProfile(address.getUser(), address);
        return addressMapper.toResponse(address);
    }

    @Override
    @Transactional
    public void delete(UUID userId, UUID addressId) {
        UserAddress address = getOwned(userId, addressId);
        boolean wasDefault = address.isDefaultAddress();
        User user = address.getUser();
        addressRepository.delete(address);
        addressRepository.flush();
        if (!wasDefault) return;

        // Xóa địa chỉ mặc định thì chọn địa chỉ khác làm mặc định.
        UserAddress next = addressRepository.findByUser_IdOrderByDefaultAddressDescCreatedAtAsc(userId).stream()
                .findFirst()
                .orElse(null);
        if (next != null) next.setDefaultAddress(true);
        syncProfile(user, next);
    }

    @Override
    @Transactional
    public UserAddressResponse setDefault(UUID userId, UUID addressId) {
        getOwned(userId, addressId);
        addressRepository.clearDefault(userId);
        UserAddress address = getOwned(userId, addressId);
        address.setDefaultAddress(true);
        syncProfile(address.getUser(), address);
        return addressMapper.toResponse(address);
    }

    @Override
    public UserAddress getOwned(UUID userId, UUID addressId) {
        return addressRepository.findByIdAndUser_Id(addressId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.ADDRESS_NOT_FOUND));
    }

    private void apply(UserAddress address, UserAddressRequest request) {
        address.setAddressDetail(request.addressDetail().trim());
        address.setWard(request.ward().trim());
        address.setCity(request.city().trim());
    }

    // Chép địa chỉ mặc định vào hồ sơ.
    private void syncProfile(User user, UserAddress address) {
        user.setAddress(address == null ? null : address.getAddressDetail());
        user.setWard(address == null ? null : address.getWard());
        user.setCity(address == null ? null : address.getCity());
        user.setDistrict(null);
        userRepository.save(user);
        // Khu vực trên tin cá nhân đổi theo địa chỉ mặc định.
        String area = user.publicArea();
        if (area != null) listingRepository.updatePersonalArea(user.getId(), area);
    }
}
