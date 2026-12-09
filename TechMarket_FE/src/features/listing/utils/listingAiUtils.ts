import type { CategorySpecField, ListingSpecifications } from '../types';
import type { UploadedImage } from '../../upload/types';

export function imageAnalysisDisabledReason(images: UploadedImage[], uploading: boolean): string | null {
  if (uploading) return 'Chờ tải ảnh lên hoàn tất rồi dùng AI.';
  if (!images.length) return 'Thêm ít nhất 1 ảnh sản phẩm để dùng AI hỗ trợ điền thông tin.';
  if (images.length > 6) return 'AI hỗ trợ tối đa 6 ảnh cho một sản phẩm.';
  const ids = images.map(image => image.publicId);
  if (ids.some(id => !id || id.length > 255 || !/^pcmarket\/listings\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(id))) {
    return 'Có ảnh cũ không dùng được với AI. Hãy tải lại ảnh sản phẩm.';
  }
  if (new Set(ids).size !== ids.length) return 'Hãy bỏ ảnh trùng trước khi dùng AI.';
  return null;
}

export function isEmptySpecification(value: unknown): boolean {
  return value == null || (typeof value === 'string' && !value.trim());
}

export function compatibleSpecifications(values: ListingSpecifications, fields: CategorySpecField[]): ListingSpecifications {
  const output: ListingSpecifications = {};
  for (const field of fields) {
    const value = values[field.key];
    if (isEmptySpecification(value)) continue;
    const valid = field.type === 'number' ? typeof value === 'number' && Number.isFinite(value)
      : field.type === 'boolean' ? typeof value === 'boolean'
      : field.type === 'select' ? typeof value === 'string' && field.options?.includes(value)
      : typeof value === 'string';
    if (valid) output[field.key] = value;
  }
  return output;
}

export function retainCompatibleSpecifications(
  current: ListingSpecifications, previousFields: CategorySpecField[], nextFields: CategorySpecField[],
): ListingSpecifications {
  const previousKeys = new Set(previousFields.map(field => field.key));
  const preserved = Object.fromEntries(Object.entries(current).filter(([key]) => !previousKeys.has(key)));
  return { ...preserved, ...compatibleSpecifications(current, nextFields) };
}
