package com.pcmarket.offer.mapper;

import com.pcmarket.offer.dto.OfferResponse;
import com.pcmarket.offer.entity.Offer;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface OfferMapper {

    OfferResponse toResponse(Offer offer);
}
