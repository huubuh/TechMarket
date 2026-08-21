package com.pcmarket.common.service;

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
    public void sendHybridVerificationEmail(String toEmail, String otpCode, String verifyToken) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail, "TechMarket.AI");
            helper.setTo(toEmail);
            helper.setSubject("TechMarket.AI - Kích hoạt tài khoản & Mã xác thực OTP");

            String magicLink = String.format("http://localhost:3000/verify-email?email=%s&token=%s", toEmail, verifyToken);

            String htmlContent = String.format("""
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <style>
                        body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; color: #0f172a; margin: 0; padding: 24px; }
                        .container { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; padding: 40px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08); }
                        .logo { text-align: center; font-size: 28px; font-weight: 900; color: #0f172a; margin-bottom: 24px; letter-spacing: -0.5px; }
                        .logo span { color: #0284c7; }
                        .title { font-size: 20px; font-weight: 800; color: #0f172a; margin-bottom: 12px; text-align: center; }
                        .desc { font-size: 14px; color: #475569; margin-bottom: 28px; text-align: center; line-height: 1.6; }
                        .btn-container { text-align: center; margin-bottom: 32px; }
                        .btn-verify { display: inline-block; background: linear-gradient(135deg, #0284c7 0%%, #2563eb 100%%); color: #ffffff !important; text-decoration: none; padding: 15px 36px; font-size: 15px; font-weight: 700; border-radius: 14px; box-shadow: 0 8px 20px rgba(2, 132, 199, 0.3); transition: all 0.2s ease; }
                        .divider { border-top: 1px solid #e2e8f0; margin: 32px 0; position: relative; text-align: center; }
                        .divider-text { background: #ffffff; color: #94a3b8; padding: 0 14px; font-size: 11px; position: relative; top: -9px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; }
                        .otp-box { background: #f1f5f9; border: 2px dashed #0284c7; border-radius: 14px; padding: 18px; text-align: center; font-size: 34px; font-weight: 900; letter-spacing: 10px; color: #0369a1; margin-bottom: 24px; }
                        .footer { text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 20px; margin-top: 28px; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="logo">TechMarket<span>.AI</span></div>
                        <div class="title">Kích hoạt tài khoản của bạn</div>
                        <div class="desc">Cảm ơn bạn đã tham gia <strong>TechMarket.AI</strong>! Bạn có thể kích hoạt tài khoản ngay lập tức bằng nút bấm bên dưới:</div>

                        <div class="btn-container">
                            <a href="%s" target="_blank" class="btn-verify">🚀 KÍCH HOẠT TÀI KHOẢN 1-CLICK</a>
                        </div>

                        <div class="divider">
                            <span class="divider-text">HOẶC NHẬP MÃ OTP THỦ CÔNG</span>
                        </div>

                        <div class="desc">Nếu xem email trên thiết bị khác, hãy nhập mã OTP 6 chữ số này trên trang xác thực:</div>

                        <div class="otp-box">%s</div>

                        <p class="desc" style="font-size: 12px; color: #94a3b8;">Mã xác thực & Link có hiệu lực trong <strong>10 phút</strong>. Vui lòng không chia sẻ cho bất kỳ ai.</p>

                        <div class="footer">
                            &copy; 2026 TechMarket.AI — Sàn TMĐT Linh kiện PC tích hợp Trợ lý AI.
                        </div>
                    </div>
                </body>
                </html>
            """, magicLink, otpCode);

            helper.setText(htmlContent, true);
            mailSender.send(message);
            log.info("Successfully sent light-themed hybrid verification email to: {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send hybrid verification email to {}: {}", toEmail, e.getMessage());
        }
    }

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
                        body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; color: #0f172a; margin: 0; padding: 24px; }
                        .container { max-width: 500px; margin: 0 auto; background: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; padding: 36px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08); }
                        .logo { text-align: center; font-size: 26px; font-weight: 900; color: #0f172a; margin-bottom: 24px; letter-spacing: -0.5px; }
                        .logo span { color: #0284c7; }
                        .title { font-size: 20px; font-weight: 800; color: #0f172a; margin-bottom: 10px; text-align: center; }
                        .desc { font-size: 14px; color: #475569; margin-bottom: 24px; text-align: center; line-height: 1.6; }
                        .otp-box { background: #f1f5f9; border: 2px dashed #0284c7; border-radius: 14px; padding: 18px; text-align: center; font-size: 34px; font-weight: 900; letter-spacing: 8px; color: #0369a1; margin-bottom: 24px; }
                        .footer { text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 20px; margin-top: 24px; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="logo">TechMarket<span>.AI</span></div>
                        <div class="title">%s</div>
                        <div class="desc">%s</div>
                        <div class="otp-box">%s</div>
                        <p class="desc" style="font-size: 12px; color: #94a3b8;">Mã OTP có hiệu lực trong <strong>10 phút</strong>. Vui lòng không chia sẻ cho bất kỳ ai.</p>
                        <div class="footer">
                            &copy; 2026 TechMarket.AI — Sàn TMĐT Linh kiện PC tích hợp Trợ lý AI.
                        </div>
                    </div>
                </body>
                </html>
            """, title, description, otpCode);

            helper.setText(htmlContent, true);
            mailSender.send(message);
            log.info("Successfully sent light-themed OTP email to: {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send OTP email to {}: {}", toEmail, e.getMessage());
        }
    }
}
