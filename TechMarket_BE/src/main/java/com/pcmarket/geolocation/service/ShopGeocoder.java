package com.pcmarket.geolocation.service;

import com.pcmarket.geolocation.service.NominatimClient.Coordinates;
import com.pcmarket.shipping.service.AdministrativeAreaClient;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class ShopGeocoder {
    private final NominatimClient nominatim;
    private final AdministrativeAreaClient areas;
    private final ShopRepository shopRepository;

    // Đổi địa chỉ cửa hàng ra tọa độ, không tìm được thì để trống.
    public void locate(Shop shop) {
        Optional<Coordinates> found = areas.names(shop.getProvinceCode(), shop.getWardCode())
                .flatMap(names -> nominatim.locate(shop.getAddressDetail(), names.ward(), names.province()));
        shop.setLatitude(found.map(Coordinates::latitude).orElse(null));
        shop.setLongitude(found.map(Coordinates::longitude).orElse(null));
    }

    // Bổ sung tọa độ cho cửa hàng cũ, chạy nền để không chặn lúc khởi động.
    @EventListener(ApplicationReadyEvent.class)
    public void fillMissing() {
        Thread.ofVirtual().name("shop-geocode").start(() -> {
            for (Shop shop : shopRepository.findByStatusAndLatitudeIsNull(ShopStatus.ACTIVE)) {
                locate(shop);
                if (shop.getLatitude() != null) shopRepository.save(shop);
            }
        });
    }
}
