package com.pcmarket.notification.service;

import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.Message;
import com.google.firebase.messaging.Notification;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class FcmService {

    @Async
    public void sendPushNotification(String fcmToken, String title, String body, String targetUrl) {
        if (fcmToken == null || fcmToken.trim().isEmpty()) {
            log.debug("Target FCM Token is empty. Skipping FCM push notification.");
            return;
        }

        if (FirebaseApp.getApps().isEmpty()) {
            log.debug("FirebaseApp is not initialized. Skipping FCM push notification.");
            return;
        }

        try {
            Message message = Message.builder()
                    .setToken(fcmToken)
                    .setNotification(Notification.builder()
                            .setTitle(title)
                            .setBody(body)
                            .build())
                    .putData("click_action", targetUrl != null ? targetUrl : "/")
                    .putData("targetUrl", targetUrl != null ? targetUrl : "/")
                    .build();

            String response = FirebaseMessaging.getInstance().send(message);
            log.info("Successfully sent FCM message: {}", response);
        } catch (Exception e) {
            log.warn("Failed to send FCM push notification to token {}: {}", fcmToken, e.getMessage());
        }
    }
}
