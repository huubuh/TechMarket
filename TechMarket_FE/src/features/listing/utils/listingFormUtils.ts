import type { PackageSizeInput, SpecRow } from '../config/listingFormConfig';

interface ListingFormExtras {
  warrantyText: string;
  testDaysText: string;
  distributor: string;
  videoUrl: string;
  specRows: SpecRow[];
}

export function buildListingSpecifications(specifications: Record<string, unknown>, extras: ListingFormExtras): Record<string, unknown> {
  const result = { ...specifications };
  for (const key of ['warrantyText', 'testDaysText', 'distributor', 'videoUrl'] as const) {
    const value = extras[key].trim();
    if (value) result[key] = value;
    else delete result[key];
  }
  // Dọn dữ liệu cũ.
  delete result.pdfFiles;
  delete result.pdfUrl;
  delete result.allowCodShipping;
  delete result.contactPhone;
  delete result.allowInPersonTest;
  result.customSpecs = Object.fromEntries(extras.specRows.filter((row) => row.key.trim() && row.value.trim()).map((row) => [row.key.trim(), row.value.trim()]));
  return result;
}

interface PackageSizeFields {
  packageWeightGrams?: number | null;
  packageLengthCm?: number | null;
  packageWidthCm?: number | null;
  packageHeightCm?: number | null;
}

export function toPackageSizeInput(listing: PackageSizeFields): PackageSizeInput {
  const text = (value?: number | null) => (value == null ? '' : String(value));
  return {
    weightKg: listing.packageWeightGrams == null ? '' : String(listing.packageWeightGrams / 1000),
    lengthCm: text(listing.packageLengthCm),
    widthCm: text(listing.packageWidthCm),
    heightCm: text(listing.packageHeightCm),
  };
}

// Ô để trống thì không gửi để lưu nháp không ghi đè giá trị cũ.
export function toPackageSizePayload(input: PackageSizeInput): PackageSizeFields {
  const number = (value: string) => (value.trim() === '' ? undefined : Number(value));
  const weightKg = number(input.weightKg);
  return {
    packageWeightGrams: weightKg == null ? undefined : Math.round(weightKg * 1000),
    packageLengthCm: number(input.lengthCm),
    packageWidthCm: number(input.widthCm),
    packageHeightCm: number(input.heightCm),
  };
}
