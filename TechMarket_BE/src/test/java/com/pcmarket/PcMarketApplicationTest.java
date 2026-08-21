package com.pcmarket;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class PcMarketApplicationTest {

    @Test
    void contextLoadsClassExists() {
        // Verify main class can be instantiated
        PcMarketApplication app = new PcMarketApplication();
        assertNotNull(app);
    }
}
