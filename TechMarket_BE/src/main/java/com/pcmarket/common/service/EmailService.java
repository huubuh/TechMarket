package com.pcmarket.common.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:noreply@pcmarket.vn}")
    private String fromEmail;

    @Async
    public void sendOtpEmail(String toEmail, String otpCode, String subject, String title, String description) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail, "TechMarket.AI");
            helper.setTo(toEmail);
            helper.setSubject(subject);

            String htmlContent = String.format("""
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <style>
                        body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #0f172a; color: #f8fafc; margin: 0; padding: 20px; }
                        .container { max-width: 500px; margin: 0 auto; background: #1e293b; border-radius: 16px; border: 1px solid #334155; padding: 32px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
                        .logo { text-align: center; font-size: 24px; font-weight: 800; color: #38bdf8; margin-bottom: 24px; }
                        .logo span { color: #06b6d4; }
                        .title { font-size: 18px; font-weight: 700; color: #ffffff; margin-bottom: 8px; text-align: center; }
                        .desc { font-size: 13px; color: #94a3b8; margin-bottom: 24px; text-align: center; line-height: 1.5; }
                        .otp-box { background: #0f172a; border: 2px dashed #06b6d4; border-radius: 12px; padding: 16px; text-align: center; font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #38bdf8; margin-bottom: 24px; }
                        .footer { text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #334155; pt: 16px; margin-top: 24px; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="logo">TechMarket<span>.AI</span></div>
                        <div class="title">%s</div>
                        <div class="desc">%s</div>
                        <div class="otp-box">%s</div>
                        <p class="desc">Mã OTP có hiệu lực trong vòng <strong>10 phút</strong>. Vui lòng không chia sẻ mã này cho bất kỳ ai.</p>
                        <div class="footer">
                            &copy; 2026 TechMarket.AI — Hệ thống TMĐT Tích hợp Trợ lý AI.
                        </div>
                    </div>
                </body>
                </html>
            """, title, description, otpCode);

            helper.setText(htmlContent, true);
            mailSender.send(message);
            log.info("Successfully sent OTP email to: {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send OTP email to {}: {}", toEmail, e.getMessage());
        }
    }
}
