import { useState } from 'react';
import { Pagination } from '@/components/ui/pagination';
import {
  Filter,
  Package,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/loading-state';
import { EmptyState } from '@/components/ui/empty-state';
import { CheckboxList } from '@/components/ui/checkbox-list';
import { FilterChip } from '@/components/ui/filter-chip';
import { SortMenu } from '@/components/ui/sort-menu';
import { Modal, message } from '@/components/ui/antd';
import ListingCard, { type ListingCardItem } from '@/features/listing/components/ListingCard';
import ListingCompareBar from '@/features/listing/components/ListingCompareBar';
import CategoryChip from '@/features/listing/components/filters/CategoryChip';
import CategoryChipRail from '@/features/listing/components/filters/CategoryChipRail';
import FilterSection from '@/features/listing/components/filters/FilterSection';
import PriceHistogramSlider from '@/features/listing/components/filters/PriceHistogramSlider';
import ProvinceSelect from '@/features/listing/components/filters/ProvinceSelect';
import { CONDITION_OPTIONS, SCOPE_TABS, SORT_OPTIONS } from '../config/listingSearchConfig';
import { useListingsPage } from '../hooks/useListingsPage';
import {
  formatSpecOption,
  getCategoryShortName,
  getSpecFilterLabel,
  getSpecFilterOptions,
} from '../utils/listingSearchUtils';
import type { CategorySpecField } from '../types';

function getCompareGroup(item: ListingCardItem) {
  const slug = (item.categorySlug ?? '').toLowerCase();
  if (slug.startsWith('laptop')) return { key: 'laptop', label: 'Laptop' };
  if (slug.startsWith('pc-')) return { key: 'pc', label: 'PC nguyên bộ' };
  return {
    key: slug || item.categoryName || 'unknown',
    label: item.categoryName || 'cùng danh mục',
  };
}

export default function ListingsPage() {
  const {
    provinceOptions,
    provinceOptionsLoading,
    provinceOptionsError,
    filters,
    categoriesError,
    listings,
    totalElements,
    totalPages,
    loading,
    error,
    retryListings,
    filterOpen,
    setFilterOpen,
    page,
    availableCategories,
    updateSingleFilter,
    updatePriceRange,
    updateConditions,
    clearSingleFilter,
    resetAllFilters,
    activeFilterCount,
    facets,
    updateSpecFilter,
    specFilterFields,
    changePage,
    selectedCategoryName,
  } = useListingsPage();

  const [compareItems, setCompareItems] = useState<ListingCardItem[]>([]);
  const activeCompareGroup = compareItems.length > 0 ? getCompareGroup(compareItems[0]) : null;

  const handleToggleCompare = (item: ListingCardItem) => {
    const alreadySelected = compareItems.some((existing) => existing.id === item.id);
    if (alreadySelected) {
      setCompareItems((prev) => prev.filter((existing) => existing.id !== item.id));
      return;
    }

    if (activeCompareGroup) {
      const incomingGroup = getCompareGroup(item);
      if (incomingGroup.key !== activeCompareGroup.key) {
        message.warning(
          `Chỉ có thể so sánh các sản phẩm cùng danh mục (${activeCompareGroup.label}). Hãy xóa danh sách hiện tại nếu muốn so sánh ${incomingGroup.label}.`,
        );
        return;
      }
    }

    if (compareItems.length >= 3) {
      message.info('Bạn chỉ có thể chọn tối đa 3 sản phẩm để so sánh cùng lúc.');
      return;
    }

    setCompareItems((prev) => [...prev, item]);
  };

  const hasPriceFilter = Boolean(filters.minPrice || filters.maxPrice);
  const provinceChipValue = provinceOptions.find((province) => province.code === filters.provinceCode)?.name ?? '';

  // Cách áp dụng bộ lọc khác nhau giữa thả xuống và cửa sổ bộ lọc.
  const renderPriceSection = (close?: () => void) => (facets && facets.price.buckets.length > 0 ? (
    <PriceHistogramSlider
      buckets={facets.price.buckets}
      average={facets.price.average}
      minPrice={filters.minPrice}
      maxPrice={filters.maxPrice}
      withApplyButton={Boolean(close)}
      onChange={(min, max) => {
        updatePriceRange(min, max);
        close?.();
      }}
    />
  ) : (
    <p className="text-sm text-slate-500">Chưa có tin nào để lọc theo giá.</p>
  ));

  const renderConditionSection = (close?: () => void) => {
    const counts = facets?.conditionCounts ?? {};
    return (
      <CheckboxList
        ariaLabel="Tình trạng"
        options={CONDITION_OPTIONS}
        value={filters.conditions}
        counts={counts}
        total={Object.values(counts).reduce<number>((sum, count) => sum + (count ?? 0), 0)}
        withApplyButton={Boolean(close)}
        onChange={(value) => {
          updateConditions(value);
          close?.();
        }}
      />
    );
  };

  const renderSpecSection = (field: CategorySpecField, close?: () => void) => {
    const facet = facets?.specs?.[field.key];
    return (
      <CheckboxList
        ariaLabel={getSpecFilterLabel(field)}
        options={getSpecFilterOptions(field).map((option) => ({ value: option, label: formatSpecOption(field, option) }))}
        value={filters.specs[field.key] ?? []}
        counts={facet?.counts ?? {}}
        total={facet?.total ?? 0}
        withApplyButton={Boolean(close)}
        onChange={(values) => {
          updateSpecFilter(field.key, values);
          close?.();
        }}
      />
    );
  };

  const provinceSection = (
    <ProvinceSelect
      value={filters.provinceCode}
      onChange={(value) => updateSingleFilter('provinceCode', value)}
      provinceOptions={provinceOptions}
      loading={provinceOptionsLoading}
      error={provinceOptionsError}
    />
  );

  const visibleSpecFields = specFilterFields.slice(0, 3);
  const hiddenSpecCount = Math.max(0, specFilterFields.length - visibleSpecFields.length);

  return (
    <div className="marketplace-container pb-10 pt-3">
      {/* Tiêu đề danh mục + Bộ chuyển nguồn bán & Sắp xếp */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold leading-tight tracking-tight text-slate-900">
            {selectedCategoryName}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {loading
              ? 'Đang tìm sản phẩm phù hợp...'
              : `${totalElements.toLocaleString('vi-VN')} sản phẩm đang hiển thị`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Loại người bán"
            className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-white p-0.5"
          >
            {SCOPE_TABS.map((tab) => {
              const isActive = filters.listingScope === tab.value;
              return (
                <Button
                  variant="ghost"
                  key={tab.value || 'ALL'}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => updateSingleFilter('listingScope', tab.value)}
                  className={`h-7 rounded-lg px-3 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-slate-900 text-white hover:bg-slate-900 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </Button>
              );
            })}
          </div>

          <SortMenu
            options={SORT_OPTIONS}
            value={filters.sort}
            onChange={(value) => updateSingleFilter('sort', value)}
          />
        </div>
      </div>

      {/* Chip danh mục nhanh */}
      <div className="mt-4">
        <CategoryChipRail activeKey={filters.categorySlug}>
          <CategoryChip
            label="Tất cả"
            active={!filters.categorySlug}
            onClick={() => updateSingleFilter('categorySlug', '')}
          />
          {availableCategories.map((category) => (
            <CategoryChip
              key={category.id}
              label={getCategoryShortName(category.name)}
              title={category.name}
              active={filters.categorySlug === category.slug}
              onClick={() => updateSingleFilter('categorySlug', category.slug)}
            />
          ))}
        </CategoryChipRail>
        {categoriesError && (
          <p className="mt-2 text-xs text-status-danger">Không thể tải danh sách danh mục.</p>
        )}
      </div>

      {/* Thanh bộ lọc gọn 1 hàng, không tràn nhiều dòng */}
      <div className="z-30 mt-3 lg:sticky lg:top-[108px]">
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3 py-2 shadow-xs backdrop-blur">
          <div className="tm-horizontal-scroll flex min-w-0 flex-1 items-center gap-2 overflow-x-auto lg:flex-wrap lg:overflow-visible">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setFilterOpen(true)}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-slate-100 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-200/80"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Bộ lọc</span>
              {activeFilterCount > 0 && (
                <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-slate-900 px-1 text-[11px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </Button>

            {filters.search && (
              <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-slate-900 pl-3 pr-1.5 text-xs font-medium text-white">
                “{filters.search}”
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => clearSingleFilter('search')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="h-5 w-5 rounded-full p-0 text-slate-200 hover:bg-white/20 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </Button>
              </span>
            )}

            <FilterChip
              label="Giá"
              value=""
              active={hasPriceFilter}
              title="Giá"
              wide
              onClear={hasPriceFilter ? () => clearSingleFilter('minPrice') : undefined}
            >
              {(close) => renderPriceSection(close)}
            </FilterChip>
            <FilterChip
              label="Tình trạng"
              value={filters.conditions.length === 1 ? CONDITION_OPTIONS.find((option) => option.value === filters.conditions[0])?.label ?? '' : ''}
              badge={filters.conditions.length > 1 ? filters.conditions.length : undefined}
              title="Tình trạng"
              onClear={filters.conditions.length ? () => updateConditions([]) : undefined}
            >
              {(close) => renderConditionSection(close)}
            </FilterChip>
            <FilterChip
              label="Khu vực"
              value={provinceChipValue}
              title="Khu vực"
              onClear={filters.provinceCode ? () => clearSingleFilter('provinceCode') : undefined}
            >
              {provinceSection}
            </FilterChip>

            {visibleSpecFields.map((field) => {
              const selected = filters.specs[field.key] ?? [];
              return (
                <FilterChip
                  key={field.key}
                  label={getSpecFilterLabel(field)}
                  value={selected.length === 1 ? formatSpecOption(field, selected[0]) : ''}
                  badge={selected.length > 1 ? selected.length : undefined}
                  title={getSpecFilterLabel(field)}
                  onClear={selected.length ? () => updateSpecFilter(field.key, []) : undefined}
                >
                  {(close) => renderSpecSection(field, close)}
                </FilterChip>
              );
            })}

            {hiddenSpecCount > 0 && (
              <button
                type="button"
                onClick={() => setFilterOpen(true)}
                className="h-8 shrink-0 rounded-full border border-dashed border-slate-300 px-3 text-xs font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
              >
                +{hiddenSpecCount} thông số khác
              </button>
            )}

            {(activeFilterCount > 0 || filters.listingScope) && (
              <Button
                variant="ghost"
                type="button"
                onClick={resetAllFilters}
                className="ml-auto h-8 shrink-0 px-2 text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-900 hover:underline"
              >
                Xóa lọc
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Danh sách tin đăng */}
      <div className="mt-5">
        {loading ? (
          <LoadingState label="Đang tải danh sách sản phẩm..." className="rounded-[12px] border border-slate-200 bg-white p-16 shadow-sm" />
        ) : error ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <p className="text-sm font-medium text-slate-700">{error}</p>
            <Button
              type="button"
              onClick={retryListings}
              className="mt-4 rounded-xl text-xs"
            >
              Thử lại
            </Button>
          </div>
        ) : listings.length === 0 ? (
          <EmptyState
            className="rounded-[12px] border border-slate-200 bg-white p-16 shadow-sm"
            icon={<Package className="h-12 w-12" strokeWidth={1.3} />}
            action={(
              <Button variant="secondary" type="button" onClick={resetAllFilters} className="mt-2 rounded-xl text-xs">
                <RotateCcw className="h-3.5 w-3.5" /> Xóa bộ lọc
              </Button>
            )}
          >
            <h3 className="text-base font-semibold text-slate-800">
              Không tìm thấy tin đăng phù hợp
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Hãy thử thay đổi từ khóa tìm kiếm hoặc bỏ bớt điều kiện bộ lọc.
            </p>
          </EmptyState>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {listings.map((item) => {
              const isCompared = compareItems.some((c) => c.id === item.id);
              const isDifferentCategory =
                Boolean(activeCompareGroup) &&
                !isCompared &&
                getCompareGroup(item).key !== activeCompareGroup?.key;
              return (
                <ListingCard
                  key={item.id}
                  item={item}
                  compared={isCompared}
                  compareDisabled={isDifferentCategory}
                  onToggleCompare={handleToggleCompare}
                />
              );
            })}
          </div>
        )}

        <Pagination page={page} totalPages={totalPages} onPageChange={changePage} className="mt-10" />
      </div>

      {/* Cửa sổ chứa toàn bộ bộ lọc */}
      {filterOpen && (
        <Modal
          open
          centered
          width={560}
          onCancel={() => setFilterOpen(false)}
          title={(
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Filter className="h-5 w-5 text-cyan-700" /> Bộ lọc tìm kiếm
            </h2>
          )}
          footer={(
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={resetAllFilters}>
                Đặt lại
              </Button>
              <Button
                variant="default"
                className="flex-[2]"
                onClick={() => setFilterOpen(false)}
              >
                {loading ? 'Đang tải...' : `Xem ${totalElements.toLocaleString('vi-VN')} kết quả`}
              </Button>
            </div>
          )}
          styles={{ body: { maxHeight: '65vh', overflowY: 'auto', paddingRight: 8 } }}
        >
          <div className="space-y-6 py-2">
            <FilterSection title="Giá" first>{renderPriceSection()}</FilterSection>
            <FilterSection title="Tình trạng">{renderConditionSection()}</FilterSection>
            <FilterSection title="Khu vực">{provinceSection}</FilterSection>
            {specFilterFields.map((field) => (
              <FilterSection key={field.key} title={getSpecFilterLabel(field)}>
                {renderSpecSection(field)}
              </FilterSection>
            ))}
          </div>
        </Modal>
      )}

      <ListingCompareBar
        items={compareItems}
        categoryLabel={activeCompareGroup?.label}
        onRemove={(id) => setCompareItems((prev) => prev.filter((item) => item.id !== id))}
        onClear={() => setCompareItems([])}
      />
    </div>
  );
}
