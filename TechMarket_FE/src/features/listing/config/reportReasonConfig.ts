export interface ReportReasonOption {
  value: string;
  label: string;
  description: string;
  quickTemplates: string[];
}

export const REPORT_REASON_OPTIONS: ReportReasonOption[] = [
  {
    value: 'SCAM_FRAUD',
    label: 'Nghi ngờ lừa đảo / chiếm đoạt',
    description: 'Yêu cầu chuyển cọc bất thường, giao dịch ngoài sàn đáng ngờ hoặc giả mạo uy tín.',
    quickTemplates: [
      'Người bán yêu cầu chuyển khoản cọc trước ngoài hệ thống và có dấu hiệu bất thường.',
      'Thông tin liên hệ và hình ảnh sản phẩm có dấu hiệu lấy từ nguồn khác để lừa đảo.',
    ],
  },
  {
    value: 'FAKE_HARDWARE',
    label: 'Hàng giả / không đúng mô tả',
    description: 'Linh kiện dựng, hàng nhái, thông số cấu hình không khớp ảnh thực tế hoặc hàng lỗi giấu bệnh.',
    quickTemplates: [
      'Hình ảnh thực tế và thông số kỹ thuật đăng bán không khớp với mẫu linh kiện ghi trên tiêu đề.',
      'Sản phẩm có dấu hiệu hàng nhái / linh kiện đã sửa chữa nhưng rao bán như hàng mới.',
    ],
  },
  {
    value: 'MISLEADING_PRICE',
    label: 'Giá ảo / nội dung gây hiểu nhầm',
    description: 'Để giá tượng trưng câu tương tác (VD: 1.000đ) hoặc mô tả mập mờ dễ gây nhầm lẫn.',
    quickTemplates: [
      'Tin đăng để giá tượng trưng câu view, không đúng giá bán thực tế khi nhắn hỏi.',
      'Tiêu đề ghi một sản phẩm nhưng nội dung bên trong lại bán món khác.',
    ],
  },
  {
    value: 'PROHIBITED_ITEM',
    label: 'Sản phẩm cấm / vi phạm chính sách',
    description: 'Đăng bán mặt hàng không thuộc danh mục cho phép hoặc vi phạm quy định pháp luật.',
    quickTemplates: [
      'Sản phẩm đăng bán không phải thiết bị công nghệ / linh kiện PC hợp lệ trên sàn.',
      'Nội dung tin đăng vi phạm chính sách bán hàng của TechMarket.AI.',
    ],
  },
  {
    value: 'HARASSMENT_ABUSE',
    label: 'Ngôn từ xúc phạm / quấy rối',
    description: 'Có lời lẽ thô tục, đe dọa, xúc phạm hoặc thái độ thiếu chuẩn mực với khách hàng.',
    quickTemplates: [
      'Người bán sử dụng ngôn từ thiếu chuẩn mực, xúc phạm khách hàng khi trao đổi.',
      'Nội dung mô tả có lời lẽ công kích, không phù hợp với cộng đồng.',
    ],
  },
  {
    value: 'SPAM_OTHER',
    label: 'Spam hoặc lý do khác',
    description: 'Đăng trùng lặp nhiều tin giống nhau, quảng cáo rác hoặc vấn đề khác cần hỗ trợ.',
    quickTemplates: [
      'Tài khoản đăng trùng lặp quá nhiều tin giống hệt nhau gây spam trang tìm kiếm.',
      'Nội dung chứa quảng cáo rác, liên kết ngoài không liên quan đến sản phẩm.',
    ],
  },
];

export const reportReasonLabel = (reason: string) =>
  REPORT_REASON_OPTIONS.find((option) => option.value === reason)?.label ?? reason;

export const REPORT_ACTION_LABELS: Record<string, string> = {
  HIDE_LISTING: 'Đã ẩn tin vi phạm',
  WARN_SELLER: 'Đã gửi cảnh cáo người bán / cửa hàng',
  SUSPEND_SHOP: 'Đã tạm khóa cửa hàng vi phạm',
  RESOLVED_OTHER: 'Đã xử lý vi phạm',
  DISMISSED: 'Chưa đủ căn cứ vi phạm',
};

export const reportActionLabel = (action?: string | null) =>
  action ? REPORT_ACTION_LABELS[action] ?? action : null;
