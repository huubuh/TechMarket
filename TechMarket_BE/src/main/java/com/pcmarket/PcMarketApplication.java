package com.pcmarket;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.io.File;
import java.nio.file.Files;

@SpringBootApplication
@EnableJpaAuditing
@EnableScheduling
@EnableAsync
public class PcMarketApplication {

    public static void main(String[] args) {
        loadDotEnv();
        SpringApplication.run(PcMarketApplication.class, args);
    }

    private static void loadDotEnv() {
        File envFile = new File(".env");
        if (envFile.exists()) {
            try {
                Files.lines(envFile.toPath()).forEach(line -> {
                    String trimmed = line.trim();
                    if (trimmed.contains("=") && !trimmed.startsWith("#")) {
                        String[] parts = trimmed.split("=", 2);
                        System.setProperty(parts[0].trim(), parts[1].trim());
                    }
                });
            } catch (Exception ignored) {
                // Ignore env load failures
            }
        }
    }
}
