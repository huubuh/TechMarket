import type { ListingContent, CategorySpecField } from '../types';
import type { ReactNode } from 'react';
import { CONDITIONS } from '../config/listingFormConfig';

const SPEC_LABELS: Record<string, string> = {
  brand: 'Thương hiệu', model: 'Model', warrantyText: 'Bảo hành', warrantyMonths: 'Tháng bảo hành',
  testDaysText: 'Chính sách bao test', testDays: 'Ngày bao test', contactPhone: 'Điện thoại liên hệ',
  distributor: 'Nhà phân phối', allowInPersonTest: 'Kiểm tra trực tiếp', allowCodShipping: 'Giao hàng COD',
  customSpecs: 'Thông số bổ sung', videoUrl: 'Video', pdfUrl: 'Tài liệu PDF', pdfFiles: 'Tài liệu đính kèm', name: 'Tên tài liệu', url: 'Đường dẫn',
};
function renderSpecValue(value: unknown): ReactNode {
  if (value == null) return '—';
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  if (Array.isArray(value)) return <ul className="space-y-2">{value.map((item, index) => <li key={index}>{renderSpecValue(item)}</li>)}</ul>;
  if (typeof value === 'object') return <dl className="space-y-1">{Object.entries(value).map(([key, item]) => <div key={key}><dt className="text-slate-500">{SPEC_LABELS[key] ?? key.replace(/([A-Z])/g, ' $1').replaceAll('_', ' ')}</dt><dd>{renderSpecValue(item)}</dd></div>)}</dl>;
  return String(value);
}

export default function ListingContentPreview({ content, categoryName, fields = [] }: { content: ListingContent; categoryName?: string; fields?: CategorySpecField[] }) {
  return <div className="space-y-4 text-sm text-slate-700">
    <dl className="grid gap-3 sm:grid-cols-2">
      <div><dt className="text-slate-500">Tiêu đề</dt><dd className="mt-1 font-medium">{content.title || 'Chưa nhập tiêu đề'}</dd></div>
      <div><dt className="text-slate-500">Danh mục</dt><dd className="mt-1">{categoryName ?? (content.categoryId ? `Danh mục #${content.categoryId}` : 'Chưa chọn')}</dd></div>
      <div><dt className="text-slate-500">Tình trạng</dt><dd className="mt-1">{CONDITIONS.find((item) => item.value === content.itemCondition)?.label ?? content.itemCondition ?? 'Chưa chọn'}</dd></div>
      <div><dt className="text-slate-500">Khu vực</dt><dd className="mt-1">{content.city || 'Chưa cập nhật'}</dd></div>
    </dl>
    <div><p className="text-slate-500">Mô tả</p><p className="mt-1 whitespace-pre-wrap break-words">{content.description || 'Chưa nhập mô tả'}</p></div>
    {Boolean(content.images?.length) && <div className="flex flex-wrap gap-2">{content.images?.map((image, index) =>
      <a key={`${image.url}-${index}`} href={image.url} target="_blank" rel="noreferrer"><img src={image.url} alt={`Ảnh sản phẩm ${index + 1}`} className="h-24 w-24 rounded-lg border border-slate-200 object-cover" /></a>)}</div>}
    {Boolean(content.specifications && Object.keys(content.specifications).length) && <details>
      <summary className="cursor-pointer font-medium text-cyan-700">Thông số và thông tin bổ sung</summary>
      <dl className="mt-2 space-y-2">{Object.entries(content.specifications ?? {}).map(([key, value]) =>
        <div key={key} className="break-words"><dt className="text-slate-500">{fields.find((field) => field.key === key)?.label ?? SPEC_LABELS[key] ?? key.replace(/([A-Z])/g, ' $1').replaceAll('_', ' ')}</dt><dd>{renderSpecValue(value)}</dd></div>)}</dl>
    </details>}
  </div>;
}
