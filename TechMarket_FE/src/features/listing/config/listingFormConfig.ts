export interface UploadedImage {
  url: string;
  publicId: string;
  isPrimary?: boolean;
}

export interface PdfDocument {
  name: string;
  url: string;
}
export const CONDITIONS = [
  { value: "NEW", label: "Mới" },
  { value: "LIKE_NEW", label: "Như mới" },
  { value: "GOOD", label: "Tốt" },
  { value: "FAIR", label: "Khá" },
];

export const WARRANTY_OPTIONS = [
  "Hết bảo hành",
  "Còn BH 3 tháng",
  "Còn BH 6 tháng",
  "Còn BH 12 tháng (1 năm)",
  "Còn BH 24 tháng (2 năm)",
  "Còn BH 36 tháng chính hãng",
  "OTHER",
];

export const TEST_POLICY_OPTIONS = [
  "Bao test 7 ngày",
  "Bao test 3 ngày",
  "Bao test 14 ngày",
  "Bao test 30 ngày",
  "Không bao test",
  "OTHER",
];

export interface SpecRow {
  key: string;
  value: string;
}
