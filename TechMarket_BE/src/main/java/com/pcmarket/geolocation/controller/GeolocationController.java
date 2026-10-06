package com.pcmarket.geolocation.controller;

import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.geolocation.service.GeolocationService;
import com.pcmarket.listing.dto.response.ListingResponse;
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
    public ResponseEntity<ApiResponse<List<ListingResponse>>> getNearbyListings(
            @RequestParam("lat") double lat,
            @RequestParam("lng") double lng,
            @RequestParam(value = "radiusKm", defaultValue = "10.0") double radiusKm) {
        List<ListingResponse> nearby = geolocationService.findNearbyListings(lat, lng, radiusKm);
        return ResponseEntity.ok(ApiResponse.success(nearby));
    }
}
