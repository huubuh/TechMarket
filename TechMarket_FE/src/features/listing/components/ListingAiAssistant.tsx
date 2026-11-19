import { Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { UploadedImage } from '@/features/upload/types';
import type { CategoryOption } from '../types';
import type { ListingAiResult } from '../types/listingAi';
import { useListingAi } from '../hooks/useListingAi';
import { compatibleSpecifications, imageAnalysisDisabledReason } from '../utils/listingAiUtils';

interface Props {
  images: UploadedImage[];
  uploading: boolean;
  disabled?: boolean;
  categories: CategoryOption[];
  categoryId: string;
  onCategoryChange: (id: string) => void;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onSpecificationChange: (key: string, value: string | number | boolean) => void;
  onExtraSpecifications: (values: Record<string, string>) => void;
}

export default function ListingAiAssistant(props: Props) {
  const imageKey = JSON.stringify(props.images.map(image => image.publicId));
  const ai = useListingAi(imageKey, props.categoryId, Boolean(props.disabled || props.uploading));
  const reason = imageAnalysisDisabledReason(props.images, props.uploading);
  const result = ai.analysis?.result;

  // Điền thẳng kết quả vào form; danh mục người bán đã chọn được giữ nguyên.
  const fill = (suggestion: ListingAiResult) => {
    if (suggestion.title) props.onTitleChange(suggestion.title);
    if (suggestion.description) props.onDescriptionChange(suggestion.description);
    const selected = props.categories.find(category => String(category.id) === props.categoryId);
    const target = selected ?? props.categories.find(category => category.id === suggestion.categoryId);
    if (suggestion.extraSpecifications) props.onExtraSpecifications(suggestion.extraSpecifications);
    if (!target) return;
    if (!selected) props.onCategoryChange(String(target.id));
    const values = compatibleSpecifications(suggestion.specifications, target.specTemplate?.fields ?? []);
    for (const [key, value] of Object.entries(values)) {
      if (value != null) props.onSpecificationChange(key, value);
    }
  };

  const analyze = async () => {
    const analysis = await ai.analyze({
      publicIds: props.images.map(image => image.publicId),
      categoryId: props.categoryId ? Number(props.categoryId) : undefined,
    });
    if (analysis?.result) fill(analysis.result);
  };

  if (!props.images.length) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3" aria-busy={ai.loading}>
      <Button type="button" variant="ghost" size="sm" className="h-auto rounded-xl bg-white px-3 py-2 font-bold text-ai-accent hover:bg-lavender-100 hover:text-ai-accent focus-visible:ring-ai-accent/30"
        disabled={Boolean(reason) || ai.loading || props.disabled} onClick={() => void analyze()}>
        {ai.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {ai.loading ? 'Đang phân tích…' : result ? 'Phân tích lại' : 'Phân tích bằng AI'}
      </Button>
      <p role="status" aria-live="polite" className="text-sm">
        {reason ? <span className="text-slate-600">{reason}</span>
          : ai.error ? <span className="text-status-danger">{ai.error}</span>
          : null}
      </p>
    </div>
  );
}
