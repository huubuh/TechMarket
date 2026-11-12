package com.pcmarket.geolocation.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.geolocation.dto.NearbyShopResponse;
import com.pcmarket.geolocation.service.GeolocationService;
import com.pcmarket.geolocation.service.NominatimClient.Coordinates;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/geolocation")
@RequiredArgsConstructor
public class GeolocationController {

    private final GeolocationService geolocationService;

    @GetMapping("/nearby-shops")
    public ResponseEntity<ApiResponse<List<NearbyShopResponse>>> getNearbyShops(
            @RequestParam("lat") double lat,
            @RequestParam("lng") double lng,
            @RequestParam(value = "radiusKm", defaultValue = "10.0") double radiusKm) {
        return ResponseEntity.ok(ApiResponse.success(geolocationService.findNearbyShops(lat, lng, radiusKm)));
    }

    @GetMapping("/addresses/{addressId}")
    public ResponseEntity<ApiResponse<Coordinates>> locateAddress(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable UUID addressId) {
        return ResponseEntity.ok(ApiResponse.success(
                geolocationService.locateAddress(currentUser.getId(), addressId)));
    }
}
