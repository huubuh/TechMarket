export interface UploadedImage {
  url: string;
  publicId: string;
  isPrimary?: boolean;
}

export const CONDITIONS = [
  { value: "NEW", label: "Mới" },
  { value: "LIKE_NEW", label: "Như mới" },
  { value: "GOOD", label: "Tốt" },
  { value: "FAIR", label: "Khá" },
];

export function conditionLabel(value?: string | null) {
  return (
    CONDITIONS.find((option) => option.value === value)?.label ??
    value ??
    undefined
  );
}

export const NO_WARRANTY = "Hết bảo hành";

export const WARRANTY_OPTIONS = [
  NO_WARRANTY,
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

export interface PackageSizeInput {
  weightKg: string;
  lengthCm: string;
  widthCm: string;
  heightCm: string;
}

export const EMPTY_PACKAGE_SIZE: PackageSizeInput = {
  weightKg: "",
  lengthCm: "",
  widthCm: "",
  heightCm: "",
};

export const PACKAGE_PRESETS: {
  label: string;
  hint: string;
  size: PackageSizeInput;
}[] = [
  {
    label: "Nhỏ",
    hint: "RAM, SSD, CPU, chuột",
    size: { weightKg: "0.3", lengthCm: "20", widthCm: "15", heightCm: "5" },
  },
  {
    label: "Vừa",
    hint: "VGA, mainboard, bàn phím",
    size: { weightKg: "1.5", lengthCm: "35", widthCm: "25", heightCm: "10" },
  },
  {
    label: "Lớn",
    hint: "Laptop, nguồn, màn hình nhỏ",
    size: { weightKg: "3", lengthCm: "45", widthCm: "35", heightCm: "15" },
  },
  {
    label: "Rất lớn",
    hint: "Case, PC, màn hình lớn",
    size: { weightKg: "10", lengthCm: "60", widthCm: "50", heightCm: "30" },
  },
];
