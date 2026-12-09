import { useEffect, useRef, useState } from 'react';
import { listingAiService } from '../services/listingAiService';
import type { ListingAiAnalysis, ListingAiRequest } from '../types/listingAi';

function waitForPoll(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new Error('Đã dừng')); return; }
    const abort = () => { clearTimeout(timer); reject(new Error('Đã dừng')); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, 2000);
    signal.addEventListener('abort', abort, { once: true });
  });
}

export function useListingAi(imageKey: string, categoryId: string, disabled: boolean) {
  const [analysis, setAnalysis] = useState<ListingAiAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = useRef<AbortController | null>(null);

  useEffect(() => {
    setAnalysis(null);
    setError(null);
  }, [imageKey]);

  useEffect(() => {
    setLoading(false);
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, [imageKey, categoryId, disabled]);

  const analyze = async (request: ListingAiRequest): Promise<ListingAiAnalysis | null> => {
    if (active.current || disabled) return null;
    const controller = new AbortController();
    active.current = controller;
    setLoading(true);
    setError(null);
    setAnalysis(null);
    const deadline = setTimeout(() => {
      if (active.current !== controller) return;
      controller.abort();
      active.current = null;
      setLoading(false);
      setError('Chưa nhận được kết quả sau 4 phút. Bạn có thể thử lại hoặc tiếp tục nhập tay.');
    }, 240000);
    try {
      let result = await listingAiService.create(request, controller.signal);
      while (result.status === 'RUNNING' && !controller.signal.aborted) {
        await waitForPoll(controller.signal);
        result = await listingAiService.get(result.id, controller.signal);
      }
      if (controller.signal.aborted || active.current !== controller) return null;
      if (result.status === 'FAILED') {
        setError(result.error?.message ?? 'Phân tích ảnh thất bại. Bạn vẫn có thể nhập tay.');
      } else if (result.status === 'SUCCEEDED' && result.result) {
        const suggestion = result.result;
        if (!suggestion.title.trim() && !suggestion.description.trim() && suggestion.categoryId == null
          && !Object.keys(suggestion.specifications).length && !Object.keys(suggestion.extraSpecifications ?? {}).length) {
          setError('AI chưa nhận diện được sản phẩm. Hãy bổ sung ảnh rõ hơn hoặc tiếp tục nhập tay.');
          return null;
        }
        setAnalysis(result);
        return result;
      } else {
        setError('Chưa nhận được gợi ý hợp lệ. Bạn có thể thử lại.');
      }
    } catch (requestError) {
      if (!controller.signal.aborted && active.current === controller) {
        setError(requestError instanceof Error ? requestError.message : 'Không thể phân tích ảnh.');
      }
    } finally {
      clearTimeout(deadline);
      if (active.current === controller) {
        active.current = null;
        setLoading(false);
      }
    }
    return null;
  };

  return { analysis, loading, error, analyze };
}
