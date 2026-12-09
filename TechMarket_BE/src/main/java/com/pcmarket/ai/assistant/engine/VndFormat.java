package com.pcmarket.ai.assistant.engine;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Locale;

public final class VndFormat {

    private static final Locale VIETNAMESE = Locale.forLanguageTag("vi-VN");

    private VndFormat() {
    }

    public static String format(BigDecimal amount) {
        return String.format(VIETNAMESE, "%,d đ", amount.setScale(0, RoundingMode.HALF_UP).longValue());
    }
}
