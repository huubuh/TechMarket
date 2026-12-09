package com.pcmarket.ai.assistant.mapper;

import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.listing.entity.Listing;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface BuildPartMapper {

    @Mapping(target = "listingId", source = "id")
    @Mapping(target = "category", source = "category.slug")
    @Mapping(target = "condition", source = "itemCondition")
    @Mapping(target = "sellerId", source = "seller.id")
    @Mapping(target = "specs", source = "specifications")
    BuildPart toPart(Listing listing);
}
