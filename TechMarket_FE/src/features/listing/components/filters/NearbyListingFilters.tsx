import { useState, type ReactNode } from 'react';
import { Grid, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/antd';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FilterChip } from '@/components/ui/filter-chip';
import { CheckboxList } from '@/components/ui/checkbox-list';
import CategoryIcon from '../CategoryIcon';
import CategoryChip from './CategoryChip';
import CategoryChipRail from './CategoryChipRail';
import PriceHistogramSlider from './PriceHistogramSlider';
import FilterSection from './FilterSection';
import { CONDITION_OPTIONS } from '../../config/listingSearchConfig';
import { EMPTY_NEARBY_FILTERS, type NearbyFilters, type useNearbyListingFilters } from '../../hooks/useNearbyListingFilters';
import { formatSpecOption, getCategoryIcon, getCategoryShortName, getSpecFilterLabel, getSpecFilterOptions } from '../../utils/listingSearchUtils';
import type { CategorySpecField } from '../../types';

interface NearbyListingFiltersProps {
  model: ReturnType<typeof useNearbyListingFilters>;
  onChange: (patch: Partial<NearbyFilters>) => void;
  radiusKm: number;
  renderRadius: (id: string) => ReactNode;
}

export default function NearbyListingFilters({ model, onChange, radiusKm, renderRadius }: NearbyListingFiltersProps) {
  const [open, setOpen] = useState(false);
  const { filters, facets, availableCategories, specFilterFields, categoriesError, hasFilters } = model;
  const hasPrice = Boolean(filters.minPrice || filters.maxPrice);
  const resultCount = model.shops.reduce((total, shop) => total + shop.listings.length, 0);
  const renderPrice = (close?: () => void) => facets.price.buckets.length ? (
    <PriceHistogramSlider {...facets.price} minPrice={filters.minPrice} maxPrice={filters.maxPrice} withApplyButton={Boolean(close)}
      onChange={(minPrice, maxPrice) => { onChange({ minPrice, maxPrice }); close?.(); }} />
  ) : <p className="text-sm text-slate-500">Chưa có tin để lọc giá.</p>;
  const renderConditions = (close?: () => void) => (
    <CheckboxList ariaLabel="Tình trạng" options={CONDITION_OPTIONS} value={filters.conditions} counts={facets.conditionCounts}
      total={Object.values(facets.conditionCounts).reduce<number>((sum, count) => sum + (count ?? 0), 0)} withApplyButton={Boolean(close)}
      onChange={(conditions) => { onChange({ conditions }); close?.(); }} />
  );
  const renderSpec = (field: CategorySpecField, close?: () => void) => (
    <CheckboxList ariaLabel={getSpecFilterLabel(field)} options={getSpecFilterOptions(field).map((option) => ({ value: option, label: formatSpecOption(field, option) }))}
      value={filters.specs[field.key] ?? []} counts={facets.specs[field.key]?.counts} total={facets.specs[field.key]?.total} withApplyButton={Boolean(close)}
      onChange={(values) => {
        const specs = { ...filters.specs };
        if (values.length) specs[field.key] = values; else delete specs[field.key];
        onChange({ specs }); close?.();
      }} />
  );

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <CategoryChipRail activeKey={filters.categorySlug}>
        <CategoryChip label="Tất cả" icon={<Grid className="h-4 w-4" />} active={!filters.categorySlug} onClick={() => onChange({ categorySlug: '' })} />
        {availableCategories.map((category) => (
          <CategoryChip key={category.id} label={getCategoryShortName(category.name)} title={category.name}
            icon={<CategoryIcon iconUrl={category.iconUrl} fallbackIcon={getCategoryIcon(category.slug)} className="h-4 w-4 object-contain" />}
            active={filters.categorySlug === category.slug} onClick={() => onChange({ categorySlug: category.slug })} />
        ))}
      </CategoryChipRail>
      {categoriesError && <p className="text-xs text-status-danger">Không tải được danh mục.</p>}
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <Button type="button" variant="outline" onClick={() => setOpen(true)} className="h-9 rounded-full px-3.5" aria-haspopup="dialog">
          <SlidersHorizontal /> Bộ lọc
        </Button>
        <FilterChip label="Phạm vi" value={`${radiusKm} km`} title="">{renderRadius('radius')}</FilterChip>
        <FilterChip label="Giá" active={hasPrice} title="Giá" wide onClear={hasPrice ? () => onChange({ minPrice: '', maxPrice: '' }) : undefined}>
          {(close) => renderPrice(close)}
        </FilterChip>
        <FilterChip label="Tình trạng" title="Tình trạng"
          value={filters.conditions.length === 1 ? CONDITION_OPTIONS.find((option) => option.value === filters.conditions[0])?.label : ''}
          badge={filters.conditions.length > 1 ? filters.conditions.length : undefined}
          onClear={filters.conditions.length ? () => onChange({ conditions: [] }) : undefined}>
          {(close) => renderConditions(close)}
        </FilterChip>
        {specFilterFields.map((field) => {
          const selected = filters.specs[field.key] ?? [];
          return (
            <FilterChip key={field.key} label={getSpecFilterLabel(field)} title={getSpecFilterLabel(field)}
              value={selected.length === 1 ? formatSpecOption(field, selected[0]) : ''} badge={selected.length > 1 ? selected.length : undefined}
              onClear={selected.length ? () => { const specs = { ...filters.specs }; delete specs[field.key]; onChange({ specs }); } : undefined}>
              {(close) => renderSpec(field, close)}
            </FilterChip>
          );
        })}
        {hasFilters && <Button type="button" variant="ghost" size="sm" onClick={() => onChange(EMPTY_NEARBY_FILTERS)} className="text-slate-500"><X /> Xóa lọc</Button>}
      </div>
      {open && (
        <Modal open centered title="Bộ lọc" width={560} onCancel={() => setOpen(false)}
          styles={{ body: { maxHeight: '65vh', overflowY: 'auto', paddingRight: 8 } }}
          footer={(
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => onChange(EMPTY_NEARBY_FILTERS)}>Đặt lại</Button>
              <Button type="button" className="flex-[2]" onClick={() => setOpen(false)}>Xem {resultCount} tin</Button>
            </div>
          )}>
          <div className="space-y-6 py-2">
            <FilterSection title={`Phạm vi · ${radiusKm} km`} first>{renderRadius('modal-radius')}</FilterSection>
            <FilterSection title="Danh mục">
              <Select value={filters.categorySlug || 'all'} onValueChange={(value) => onChange({ categorySlug: value === 'all' ? '' : value })}>
                <SelectTrigger aria-label="Danh mục"><SelectValue /></SelectTrigger>
                <SelectContent className="z-[1100]">
                  <SelectItem value="all">Tất cả</SelectItem>
                  {availableCategories.map((category) => <SelectItem key={category.id} value={category.slug}>{getCategoryShortName(category.name)}</SelectItem>)}
                </SelectContent>
              </Select>
            </FilterSection>
            <FilterSection title="Giá">{renderPrice()}</FilterSection>
            <FilterSection title="Tình trạng">{renderConditions()}</FilterSection>
            {specFilterFields.map((field) => <FilterSection key={field.key} title={getSpecFilterLabel(field)}>{renderSpec(field)}</FilterSection>)}
          </div>
        </Modal>
      )}
    </div>
  );
}
