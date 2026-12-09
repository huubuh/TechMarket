export const REPORT_REASON_OPTIONS = [
  { value: 'SCAM_FRAUD', label: 'Nghi ngờ lừa đảo' },
  { value: 'FAKE_HARDWARE', label: 'Sản phẩm không đúng mô tả' },
  { value: 'MISLEADING_PRICE', label: 'Giá hoặc nội dung gây hiểu nhầm' },
  { value: 'SPAM_OTHER', label: 'Spam hoặc lý do khác' },
];

export const reportReasonLabel = (reason: string) =>
  REPORT_REASON_OPTIONS.find((option) => option.value === reason)?.label ?? reason;
