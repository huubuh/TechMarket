import type { PdfDocument, SpecRow } from '../config/listingFormConfig';

interface ListingFormExtras {
  warrantyText: string;
  testDaysText: string;
  contactPhone: string;
  distributor: string;
  videoUrl: string;
  pdfFiles: PdfDocument[];
  specRows: SpecRow[];
  allowInPersonTest: boolean;
  allowCodShipping: boolean;
}

export function buildListingSpecifications(specifications: Record<string, unknown>, extras: ListingFormExtras): Record<string, unknown> {
  const result = { ...specifications };
  for (const key of ['warrantyText', 'testDaysText', 'contactPhone', 'distributor', 'videoUrl'] as const) {
    const value = extras[key].trim();
    if (value) result[key] = value;
    else delete result[key];
  }
  if (extras.pdfFiles.length) {
    result.pdfFiles = extras.pdfFiles;
    result.pdfUrl = extras.pdfFiles[0].url;
  } else {
    delete result.pdfFiles;
    delete result.pdfUrl;
  }
  result.customSpecs = Object.fromEntries(extras.specRows.filter((row) => row.key.trim() && row.value.trim()).map((row) => [row.key.trim(), row.value.trim()]));
  result.allowInPersonTest = extras.allowInPersonTest;
  result.allowCodShipping = extras.allowCodShipping;
  return result;
}
