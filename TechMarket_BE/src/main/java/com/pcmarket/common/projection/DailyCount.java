package com.pcmarket.common.projection;

import java.time.LocalDate;

// Kết quả đếm theo ngày, dùng chung cho ba chuỗi dữ liệu biểu đồ.
public interface DailyCount {
    LocalDate getDate();
    long getCount();
}
