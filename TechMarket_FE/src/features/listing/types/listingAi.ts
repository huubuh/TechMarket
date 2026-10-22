export interface ListingAiResult {
  description: string;
  title: string;
  categoryId: number | null;
  specifications: Record<string, string | number | boolean>;
  /** Thông số ngoài template: tên -> giá trị. */
  extraSpecifications?: Record<string, string>;
}

export interface ListingAiAnalysis {
  id: string;
  status: 'RUNNING' | 'SUCCEEDED' | 'FAILED';
  result: ListingAiResult | null;
  error: { code: string; message: string } | null;
}

export interface ListingAiRequest {
  publicIds: string[];
  categoryId?: number;
}
