package com.pcmarket.shipping.dto;


public record ShipmentRequest(
        String clientOrderCode,
        String receiverName,
        String receiverPhone,
        String receiverAddress,
        String receiverWard,
        String receiverProvince,
        Sender sender,
        long codAmount,
        String content,
        Parcel parcel
) {
    public record Sender(String name, String phone, String address, String ward, String province) {}

    public record Parcel(int weightGrams, Integer lengthCm, Integer widthCm, Integer heightCm) {
        public boolean hasSize() {
            return lengthCm != null && widthCm != null && heightCm != null;
        }
    }
}
