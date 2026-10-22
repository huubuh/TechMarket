import type { SpecRow } from '../config/listingFormConfig';

interface ListingFormExtras {
  warrantyText: string;
  testDaysText: string;
  contactPhone: string;
  distributor: string;
  videoUrl: string;
  specRows: SpecRow[];
  allowInPersonTest: boolean;
}

export function buildListingSpecifications(specifications: Record<string, unknown>, extras: ListingFormExtras): Record<string, unknown> {
  const result = { ...specifications };
  for (const key of ['warrantyText', 'testDaysText', 'contactPhone', 'distributor', 'videoUrl'] as const) {
    const value = extras[key].trim();
    if (value) result[key] = value;
    else delete result[key];
  }
  // Dọn dữ liệu cũ.
  delete result.pdfFiles;
  delete result.pdfUrl;
  delete result.allowCodShipping;
  result.customSpecs = Object.fromEntries(extras.specRows.filter((row) => row.key.trim() && row.value.trim()).map((row) => [row.key.trim(), row.value.trim()]));
  result.allowInPersonTest = extras.allowInPersonTest;
  return result;
}
