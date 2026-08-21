package com.pcmarket.geolocation.controller;

import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.geolocation.service.GeolocationService;
import com.pcmarket.listing.dto.ListingDto;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/geolocation")
@RequiredArgsConstructor
public class GeolocationController {

    private final GeolocationService geolocationService;

    @GetMapping("/nearby")
    public ResponseEntity<ApiResponse<List<ListingDto>>> getNearbyListings(
            @RequestParam("lat") double lat,
            @RequestParam("lng") double lng,
            @RequestParam(value = "radiusKm", defaultValue = "10.0") double radiusKm) {
        List<ListingDto> nearby = geolocationService.findNearbyListings(lat, lng, radiusKm);
        return ResponseEntity.ok(ApiResponse.success(nearby));
    }
}
