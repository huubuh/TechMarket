package com.pcmarket.common.exception;

import com.pcmarket.listing.dto.request.ListingLimits;
import com.pcmarket.user.entity.UserAddress;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {
    // ===== AUTH =====
    EMAIL_NOT_VERIFIED(HttpStatus.FORBIDDEN, "Tài khoản chưa xác thực Email. Vui lòng nhập mã OTP đã gửi tới email của bạn."),
    OTP_INVALID(HttpStatus.BAD_REQUEST, "Mã OTP không đúng hoặc đã hết hạn."),
    OTP_TOO_MANY_ATTEMPTS(HttpStatus.TOO_MANY_REQUESTS, "Nhập sai quá nhiều lần. Vui lòng gửi lại mã mới."),
    OTP_RESEND_TOO_SOON(HttpStatus.TOO_MANY_REQUESTS, "Vui lòng đợi 1 phút trước khi gửi lại mã."),
    REFRESH_TOKEN_INVALID(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại."),
    GOOGLE_TOKEN_INVALID(HttpStatus.UNAUTHORIZED, "Đăng nhập Google thất bại."),

    // ===== USER =====
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng"),
    USER_HAS_HISTORY(HttpStatus.CONFLICT, "Không thể xóa tài khoản có đơn hàng hoặc đánh giá."),
    PROFILE_CONTACT_REQUIRED(HttpStatus.BAD_REQUEST, "Vui lòng cập nhật số điện thoại và địa chỉ trong hồ sơ trước."),
    ADDRESS_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy địa chỉ."),
    ADDRESS_LIMIT_REACHED(HttpStatus.CONFLICT, "Chỉ lưu được tối đa " + UserAddress.MAX_PER_USER + " địa chỉ."),
    SELLER_CONTACT_MISSING(HttpStatus.CONFLICT, "Người bán chưa cập nhật số điện thoại và địa chỉ nên chưa thể đặt mua."),

    // ===== LISTING =====
    LISTING_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy tin đăng"),
    LISTING_FORBIDDEN(HttpStatus.FORBIDDEN, "Bạn không có quyền thao tác tin đăng này"),
    LISTING_SCOPE_IMMUTABLE(HttpStatus.CONFLICT, "Không thể chuyển tin giữa cá nhân và cửa hàng"),
    LISTING_TRANSITION_INVALID(HttpStatus.CONFLICT, "Trạng thái tin đăng không cho phép thao tác này"),
    LISTING_REVIEW_CHANGED(HttpStatus.CONFLICT, "Bản gửi duyệt đã thay đổi. Hãy tải lại tin đăng."),
    LISTING_CONTENT_INVALID(HttpStatus.BAD_REQUEST, "Hãy điền đầy đủ thông tin hợp lệ trước khi gửi đăng"),
    LISTING_PAGINATION_INVALID(HttpStatus.BAD_REQUEST,
            "Trang hoặc kích thước trang không hợp lệ (tối đa 100 mỗi trang)"),
    LISTING_SORT_INVALID(HttpStatus.BAD_REQUEST, "Trường sắp xếp không được hỗ trợ"),
    LISTING_REASON_REQUIRED(HttpStatus.BAD_REQUEST, "Lý do phải có từ 1 đến 500 ký tự"),
    LISTING_EXPECTED_STOCK_REQUIRED(HttpStatus.BAD_REQUEST, "Số lượng gốc là bắt buộc khi thay đổi tồn kho"),
    LISTING_STOCK_CHANGED(HttpStatus.CONFLICT, "Tồn kho đã thay đổi. Hãy tải lại dữ liệu trước khi lưu."),
    LISTING_NOT_AVAILABLE(HttpStatus.CONFLICT, "Tin đăng hiện không đủ điều kiện mua"),
    LISTING_ARCHIVED(HttpStatus.CONFLICT, "Tin đã được ẩn và không thể chỉnh sửa."),
    LISTING_PACKAGE_REQUIRED(HttpStatus.BAD_REQUEST, "Vui lòng nhập khối lượng và kích thước đóng gói của sản phẩm."),
    LISTING_CITY_REQUIRED(HttpStatus.BAD_REQUEST,
            "Tin cá nhân cần có khu vực (tỉnh/thành). Hãy chọn địa chỉ trước khi gửi duyệt."),
    LISTING_CATEGORY_LOCKED(HttpStatus.CONFLICT,
            "Không thể đổi danh mục của tin đã đăng. Hãy đăng tin mới cho sản phẩm khác."),
    LISTING_PERSONAL_LIMIT_REACHED(HttpStatus.CONFLICT,
            "Tài khoản cá nhân chỉ được có tối đa 10 tin chờ duyệt hoặc đang bán. Hãy ẩn, xóa bớt tin hoặc mở cửa hàng."),

    // ===== SHOP =====
    SHOP_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy cửa hàng"),
    SHOP_SUSPENDED(HttpStatus.CONFLICT, "Cửa hàng đang bị đình chỉ."),
    SHOP_AVATAR_TYPE_INVALID(HttpStatus.BAD_REQUEST, "Ảnh cửa hàng phải là JPG, PNG hoặc WebP."),
    SHOP_AVATAR_TOO_LARGE(HttpStatus.BAD_REQUEST, "Ảnh cửa hàng không được vượt quá 5 MB."),
    SHOP_AVATAR_UPLOAD_FAILED(HttpStatus.BAD_GATEWAY, "Không thể tải ảnh cửa hàng lên."),

    // ===== SELLER REQUEST =====
    SELLER_REQUEST_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy yêu cầu đăng ký bán hàng"),
    SELLER_REQUEST_FORBIDDEN(HttpStatus.FORBIDDEN, "Bạn không có quyền thao tác trên hồ sơ này."),
    SELLER_REQUEST_NOT_PENDING(HttpStatus.CONFLICT, "Chỉ có thể xử lý đơn đang chờ xử lý."),
    SELLER_REQUEST_NOT_LATEST(HttpStatus.CONFLICT, "Chỉ có thể gửi lại từ hồ sơ mới nhất."),
    SELLER_REQUEST_PENDING_EXISTS(HttpStatus.CONFLICT, "Bạn đã có hồ sơ đang chờ duyệt."),
    SELLER_NOT_ELIGIBLE(HttpStatus.CONFLICT, "Tài khoản đã có cửa hàng hoặc không đủ điều kiện đăng ký."),
    SELLER_AVATAR_REQUIRED(HttpStatus.BAD_REQUEST, "Ảnh đại diện cửa hàng là bắt buộc."),

    // ===== ORDER =====
    ORDER_FORBIDDEN(HttpStatus.FORBIDDEN, "Bạn không có quyền thao tác đơn hàng này"),
    ORDER_SCOPE_MISMATCH(HttpStatus.FORBIDDEN, "Đơn hàng không thuộc chế độ quản lý hiện tại"),
    ORDER_TRANSITION_INVALID(HttpStatus.CONFLICT, "Trạng thái đơn hàng không cho phép thao tác này"),
    ORDER_SHIPPING_QUOTE_CHANGED(HttpStatus.CONFLICT, "Phí vận chuyển đã thay đổi. Vui lòng tính lại phí trước khi lưu."),
    ORDER_ONLINE_AMOUNT_LOCKED(HttpStatus.CONFLICT, "Đơn VNPay chỉ được đổi địa chỉ khi phí vận chuyển không đổi. Nếu phí thay đổi, vui lòng hủy và đặt lại đơn."),
    REFUND_NOT_PENDING(HttpStatus.CONFLICT, "Đơn hàng không ở trạng thái chờ hoàn tiền"),
    CANCEL_REASON_REQUIRED(HttpStatus.BAD_REQUEST, "Vui lòng chọn lý do hủy đơn."),
    HANDOVER_CODE_INVALID(HttpStatus.BAD_REQUEST, "Mã bàn giao không đúng. Hãy hỏi lại mã trong đơn của người mua."),
    HANDOVER_LOCKED(HttpStatus.TOO_MANY_REQUESTS, "Nhập sai mã quá nhiều lần. Vui lòng thử lại sau 15 phút."),
    MEETUP_REQUIRED(HttpStatus.BAD_REQUEST, "Vui lòng nhập địa điểm và thời gian hẹn sau thời điểm hiện tại."),

    // ===== PAYMENT =====
    PAYMENT_NOT_CONFIGURED(HttpStatus.SERVICE_UNAVAILABLE, "Thanh toán VNPay chưa sẵn sàng. Vui lòng chọn thanh toán khi nhận hàng."),
    PAYMENT_EXPIRED(HttpStatus.CONFLICT, "Đơn hàng đã quá hạn thanh toán."),
    PAYMENT_SIGNATURE_INVALID(HttpStatus.BAD_REQUEST, "Kết quả thanh toán không hợp lệ."),

    // ===== SHIPPING =====
    SHIPPING_ADDRESS_INVALID(HttpStatus.BAD_REQUEST, "Vui lòng chọn địa chỉ nhận hàng."),
    SHIPPING_PROVIDER_ERROR(HttpStatus.BAD_GATEWAY, "Đơn vị vận chuyển chưa xử lý được yêu cầu. Vui lòng kiểm tra địa chỉ hoặc thử lại sau."),
    SHIPPING_PROVIDER_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "Đơn vị vận chuyển đang gián đoạn. Vui lòng thử lại sau."),
    SHIPPING_PARCEL_TOO_LARGE(HttpStatus.BAD_REQUEST, "Đơn vượt giới hạn vận chuyển (tối đa "
            + ListingLimits.PACKAGE_WEIGHT_MAX_GRAMS / 1000 + "kg, mỗi cạnh " + ListingLimits.PACKAGE_SIDE_MAX_CM
            + "cm). Hãy giảm số lượng hoặc chọn nhận trực tiếp."),
    SHIPPING_SIMULATOR_DISABLED(HttpStatus.FORBIDDEN, "Chỉ giả lập vận chuyển được trên môi trường thử nghiệm."),
    WEBHOOK_UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "Webhook không hợp lệ."),

    // ===== OFFER =====
    OFFER_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy đề nghị giá"),
    OFFER_FORBIDDEN(HttpStatus.FORBIDDEN, "Chỉ bên nhận đề nghị mới được phản hồi"),
    OFFER_OWN_LISTING(HttpStatus.CONFLICT, "Bạn không thể trả giá tin đăng của chính mình"),
    OFFER_PRICE_INVALID(HttpStatus.BAD_REQUEST, "Giá đề nghị phải lớn hơn 0 và thấp hơn giá đang đăng"),
    OFFER_ALREADY_OPEN(HttpStatus.CONFLICT, "Bạn đang có một đề nghị chưa kết thúc với tin này"),
    OFFER_EXPIRED(HttpStatus.CONFLICT, "Đề nghị đã hết hạn"),
    OFFER_STATE_CHANGED(HttpStatus.CONFLICT, "Đề nghị đã thay đổi trạng thái. Hãy tải lại."),

    // ===== FAVORITE =====
    FAVORITE_OWN_LISTING(HttpStatus.CONFLICT, "Bạn không thể yêu thích tin đăng của chính mình"),
    FAVORITE_LISTING_UNAVAILABLE(HttpStatus.CONFLICT, "Tin đăng hiện không thể thêm vào yêu thích"),

    // ===== REVIEW =====
    REVIEW_ORDER_INVALID(HttpStatus.CONFLICT, "Chỉ có thể đánh giá đơn đã hoàn tất."),
    REVIEW_ALREADY_EXISTS(HttpStatus.CONFLICT, "Đơn hàng này đã được đánh giá."),

    // ===== CHAT =====
    CHAT_CONVERSATION_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy cuộc trò chuyện"),
    CHAT_NOT_PARTICIPANT(HttpStatus.FORBIDDEN, "Bạn không thuộc cuộc trò chuyện này"),
    CHAT_SELF_CONVERSATION(HttpStatus.BAD_REQUEST, "Không thể tạo cuộc trò chuyện với chính mình"),
    CHAT_SHOP_INACTIVE(HttpStatus.FORBIDDEN, "Tài khoản chưa có cửa hàng hoạt động."),
    CHAT_MESSAGE_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy tin nhắn"),
    CHAT_MESSAGE_EMPTY(HttpStatus.BAD_REQUEST, "Tin nhắn phải có nội dung hoặc tệp đính kèm"),
    CHAT_MESSAGE_TOO_LONG(HttpStatus.BAD_REQUEST, "Nội dung tin nhắn không được vượt quá 4000 ký tự"),
    CHAT_MESSAGE_ALREADY_RECALLED(HttpStatus.CONFLICT, "Tin nhắn đã được thu hồi"),
    CHAT_MESSAGE_RECALL_FORBIDDEN(HttpStatus.FORBIDDEN, "Bạn chỉ có thể thu hồi tin nhắn của mình"),
    CHAT_MESSAGE_RECALL_EXPIRED(HttpStatus.BAD_REQUEST, "Chỉ có thể thu hồi tin nhắn trong vòng 15 phút"),
    CHAT_MESSAGE_ACTION_UNSUPPORTED(HttpStatus.BAD_REQUEST, "Không thể thu hồi hoặc chuyển tiếp thẻ đề nghị và tin hệ thống"),
    CHAT_CLIENT_MESSAGE_CONFLICT(HttpStatus.CONFLICT, "clientMessageId đã được sử dụng cho cuộc trò chuyện khác"),
    CHAT_REACTION_UNSUPPORTED(HttpStatus.BAD_REQUEST, "Biểu cảm không được hỗ trợ"),
    CHAT_TOO_MANY_ATTACHMENTS(HttpStatus.BAD_REQUEST, "Mỗi tin nhắn tối đa 5 tệp đính kèm"),
    CHAT_ATTACHMENT_EMPTY(HttpStatus.BAD_REQUEST, "Tệp đính kèm không được để trống"),
    CHAT_ATTACHMENT_TOO_LARGE(HttpStatus.BAD_REQUEST, "Mỗi tệp đính kèm tối đa 50MB"),
    CHAT_ATTACHMENT_TYPE_UNSUPPORTED(HttpStatus.BAD_REQUEST, "Định dạng tệp chưa được hỗ trợ"),
    CHAT_ATTACHMENT_TOKEN_INVALID(HttpStatus.BAD_REQUEST, "Token tệp đính kèm không hợp lệ"),
    CHAT_ATTACHMENT_NOT_FOUND(HttpStatus.BAD_REQUEST, "Tệp đính kèm đã hết hạn hoặc không tồn tại"),
    CHAT_ATTACHMENT_FORBIDDEN(HttpStatus.FORBIDDEN, "Bạn không có quyền sử dụng tệp đính kèm này"),
    UPLOAD_FORBIDDEN(HttpStatus.FORBIDDEN, "Bạn không có quyền xóa tệp này"),
    IMAGE_UPLOAD_FAILED(HttpStatus.BAD_GATEWAY, "Không thể tải ảnh lên. Vui lòng thử lại."),
    VIDEO_UPLOAD_FAILED(HttpStatus.BAD_GATEWAY, "Không thể tải video lên. Vui lòng thử lại."),
    CHAT_ATTACHMENT_DATA_INVALID(HttpStatus.BAD_REQUEST, "Thông tin tệp đính kèm không hợp lệ"),
    CHAT_ATTACHMENT_UPLOAD_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "Không thể tải tệp đính kèm"),
    CHAT_ATTACHMENT_STORAGE_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "Không thể lưu thông tin tệp đính kèm"),

    // ===== LISTING AI =====
    AI_IMAGES_INVALID(HttpStatus.BAD_REQUEST, "Cần 1–6 ảnh hợp lệ, không trùng, đã tải lên từ form đăng tin."),
    AI_QUOTA_EXCEEDED(HttpStatus.TOO_MANY_REQUESTS, "Đã hết lượt AI hôm nay hoặc đang có quá nhiều yêu cầu xử lý."),
    AI_NOT_CONFIGURED(HttpStatus.SERVICE_UNAVAILABLE, "AI hỗ trợ đăng tin chưa được cấu hình. Bạn vẫn có thể nhập tay."),
    AI_BUSY(HttpStatus.SERVICE_UNAVAILABLE, "AI đang bận. Vui lòng thử lại sau."),
    AI_ANALYSIS_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy lượt phân tích."),
    AI_IMAGE_FETCH_FAILED(HttpStatus.BAD_GATEWAY, "Không đọc được ảnh sản phẩm. Vui lòng kiểm tra hoặc tải lại ảnh."),
    AI_PROVIDER_ERROR(HttpStatus.BAD_GATEWAY, "Dịch vụ AI chưa thể phân tích ảnh. Vui lòng thử lại sau."),
    AI_OUTPUT_INVALID(HttpStatus.BAD_GATEWAY, "AI chưa trả được kết quả hợp lệ. Bạn có thể thử lại hoặc nhập tay."),
    AI_MULTIPLE_PRODUCTS(HttpStatus.BAD_REQUEST, "Ảnh có nhiều sản phẩm. Hãy chỉ giữ ảnh của sản phẩm muốn bán rồi phân tích lại."),
    AI_CATEGORY_UNAVAILABLE(HttpStatus.BAD_REQUEST, "Chưa có danh mục khả dụng để phân tích. Bạn vẫn có thể nhập tay."),
    AI_INTERRUPTED(HttpStatus.SERVICE_UNAVAILABLE, "Lượt phân tích đã bị gián đoạn hoặc hết thời gian xử lý."),

    // ===== CATEGORY =====
    CATEGORY_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy danh mục"),
    CATEGORY_SLUG_EXISTS(HttpStatus.CONFLICT, "Slug danh mục đã tồn tại"),
    CATEGORY_PARENT_INVALID(HttpStatus.BAD_REQUEST, "Danh mục cha không hợp lệ"),
    CATEGORY_PARENT_HAS_LISTINGS(HttpStatus.CONFLICT, "Không thể đặt danh mục con dưới danh mục đang có tin đăng"),
    CATEGORY_PARENT_HAS_SPEC(HttpStatus.CONFLICT,
            "Hãy xóa cấu hình thông số trước khi dùng danh mục này làm nhóm cha"),
    CATEGORY_PARENT_CANNOT_HAVE_SPEC(HttpStatus.BAD_REQUEST,
            "Danh mục cha chỉ dùng để nhóm và không được có cấu hình thông số"),
    CATEGORY_REORDER_INVALID(HttpStatus.BAD_REQUEST, "Chỉ có thể sắp xếp các danh mục cùng cấp"),
    CATEGORY_SPEC_INVALID(HttpStatus.BAD_REQUEST, "Cấu hình thông số danh mục không hợp lệ"),
    CATEGORY_HAS_CHILDREN(HttpStatus.CONFLICT, "Không thể xóa danh mục đang có danh mục con"),
    CATEGORY_HAS_LISTINGS(HttpStatus.CONFLICT, "Không thể xóa danh mục đang được tin đăng sử dụng"),
    CATEGORY_NOT_LEAF(HttpStatus.BAD_REQUEST, "Tin đăng chỉ được gán cho danh mục lá"),
    CATEGORY_USED_BY_ASSISTANT(HttpStatus.CONFLICT,
            "Danh mục đang dùng cho trợ lý build cấu hình nên không thể đổi slug, xóa hoặc thêm danh mục con"),
    CATEGORY_SPEC_USED_BY_ASSISTANT(HttpStatus.CONFLICT,
            "Không thể xóa hoặc đổi key các trường thông số mà trợ lý build cấu hình dùng để kiểm tra lắp vừa");

    private final HttpStatus status;
    private final String message;
}
