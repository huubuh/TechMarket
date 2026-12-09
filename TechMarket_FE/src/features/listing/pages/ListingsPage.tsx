import { useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  Grid,
  MapPin,
  Package,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import SearchableSelect from '@/components/ui/SearchableSelect';
import { Drawer } from '@/components/ui/antd';
import type { ProvinceOption } from '@/features/address';
import ListingCard from '@/features/listing/components/ListingCard';
import CategoryIcon from '@/features/listing/components/CategoryIcon';
import { CONDITION_LABELS, CONDITIONS, PRICE_PRESETS, SCOPE_TABS, SORT_OPTIONS } from '../config/listingSearchConfig';
import { useListingsPage } from '../hooks/useListingsPage';
import { formatPriceInput, formatPriceShort, getCategoryIcon, getPageItems } from '../utils/listingSearchUtils';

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
    mobileFilterOpen,
    setMobileFilterOpen,
    page,
    availableCategories,
    updateSingleFilter,
    handlePricePreset,
    priceDraft,
    setPriceDraft,
    applyPriceDraft,
    priceDraftChanged,
    activePricePresetId,
    clearSingleFilter,
    resetAllFilters,
    activeFilterCount,
    changePage,
    selectedCategoryName,
  } = useListingsPage();

  const hasPriceFilter = Boolean(filters.minPrice || filters.maxPrice);
  const priceChipValue = hasPriceFilter
    ? `${filters.minPrice ? formatPriceShort(filters.minPrice) : '0'} - ${filters.maxPrice ? formatPriceShort(filters.maxPrice) : '∞'}`
    : '';
  const provinceChipValue = provinceOptions.find((province) => province.code === filters.provinceCode)?.name ?? '';

  const priceSection = (
    <>
      <div className="flex flex-wrap gap-1.5">
        {PRICE_PRESETS.map((preset) => (
          <Button
            key={preset.id}
            size="sm"
            variant={activePricePresetId === preset.id ? 'default' : 'outline'}
            onClick={() => handlePricePreset(preset.min, preset.max)}
            className="h-auto px-2.5 py-1.5 text-sm font-medium"
          >
            {preset.label}
          </Button>
        ))}
      </div>
      <PriceRangeForm
        draft={priceDraft}
        onChange={setPriceDraft}
        onApply={applyPriceDraft}
        changed={priceDraftChanged}
      />
    </>
  );

  const conditionSection = (
    <div className="space-y-1">
      {CONDITIONS.map((cond) => {
        const isActive = filters.itemCondition === cond.value;
        return (
          <Button
            key={cond.value}
            variant="ghost"
            onClick={() => updateSingleFilter('itemCondition', cond.value)}
            className={`h-auto w-full items-start justify-between whitespace-normal rounded-lg px-3 py-2 text-left text-sm font-medium ${
              isActive ? 'bg-cyan-50 font-semibold text-cyan-800' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span className="min-w-0">
              <span className="block">{cond.label}</span>
              {cond.description && (
                <span className="mt-0.5 block text-xs font-normal text-slate-400">{cond.description}</span>
              )}
            </span>
            {isActive && <Check className="h-4 w-4 shrink-0 text-cyan-600" />}
          </Button>
        );
      })}
    </div>
  );

  const provinceSection = (
    <ProvinceSelect
      value={filters.provinceCode}
      onChange={(value) => updateSingleFilter('provinceCode', value)}
      provinceOptions={provinceOptions}
      loading={provinceOptionsLoading}
      error={provinceOptionsError}
    />
  );

  return (
    <div className="marketplace-container py-6">
      {/* Tiêu đề theo danh mục và chip danh mục */}
      <div>
        <h1 className="flex flex-wrap items-baseline gap-x-2 text-xl font-bold text-slate-900 sm:text-2xl">
          {selectedCategoryName}
          {!loading && !error && (
            <span className="text-sm font-normal text-slate-500">
              · {totalElements.toLocaleString('vi-VN')} tin đăng
            </span>
          )}
        </h1>

        <div className="mt-4">
          <div className="tm-horizontal-scroll flex items-center gap-2 overflow-x-auto">
            <Button variant="ghost"
              type="button"
              onClick={() => updateSingleFilter('categorySlug', '')}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                !filters.categorySlug
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Grid className="h-4 w-4" />
              <span>Tất cả</span>
            </Button>

            {availableCategories.map((category) => {
              const Icon = getCategoryIcon(category.slug);
              const isActive = filters.categorySlug === category.slug;
              return (
                <Button variant="ghost"
                  key={category.id}
                  type="button"
                  onClick={() => updateSingleFilter('categorySlug', category.slug)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <CategoryIcon
                    iconUrl={category.iconUrl}
                    fallbackIcon={Icon}
                    className="h-4 w-4 object-contain"
                  />
                  <span>{category.name}</span>
                </Button>
              );
            })}
          </div>
          {categoriesError && (
            <p className="mt-2 text-xs text-status-danger">Không thể tải danh sách danh mục.</p>
          )}
        </div>
      </div>

      {/* Thanh bộ lọc ngang, dính trên đầu khi cuộn ở màn hình lớn */}
      <div className="z-30 mt-5 border-b border-slate-200 bg-[var(--tm-page)] py-3 lg:sticky lg:top-24">
        <div className="flex items-start gap-3">
          <div className="tm-horizontal-scroll flex min-w-0 items-center gap-2 overflow-x-auto lg:flex-wrap lg:overflow-visible">
            <Button variant="ghost"
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <SlidersHorizontal className="h-4 w-4 text-cyan-600" />
              <span>Bộ lọc</span>
              {activeFilterCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-600 text-xs font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </Button>

            {filters.search && (
              <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-cyan-600 bg-cyan-50 pl-3.5 pr-1.5 text-sm font-medium text-cyan-800">
                Từ khóa: “{filters.search}”
                <Button variant="ghost"
                  type="button"
                  onClick={() => clearSingleFilter('search')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="h-6 w-6 rounded-full p-0 text-cyan-700 hover:bg-cyan-100"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </span>
            )}

            <FilterChip
              label="Giá"
              value={priceChipValue}
              title="Khoảng giá"
              onClear={hasPriceFilter ? () => clearSingleFilter('minPrice') : undefined}
            >
              {priceSection}
            </FilterChip>
            <FilterChip
              label="Tình trạng"
              value={filters.itemCondition ? CONDITION_LABELS[filters.itemCondition] ?? filters.itemCondition : ''}
              title="Tình trạng"
              onClear={filters.itemCondition ? () => clearSingleFilter('itemCondition') : undefined}
            >
              {conditionSection}
            </FilterChip>
            <FilterChip
              label="Khu vực"
              value={provinceChipValue}
              title="Khu vực"
              onClear={filters.provinceCode ? () => clearSingleFilter('provinceCode') : undefined}
            >
              {provinceSection}
            </FilterChip>

            <span aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-slate-200" />

            <div role="tablist" aria-label="Loại người bán" className="inline-flex shrink-0 rounded-full bg-slate-100 p-1">
              {SCOPE_TABS.map((tab) => {
                const isActive = filters.listingScope === tab.value;
                return (
                  <Button variant="ghost"
                    key={tab.value || 'ALL'}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => updateSingleFilter('listingScope', tab.value)}
                    className={`h-7 rounded-full px-3.5 text-sm font-semibold transition ${
                      isActive ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.label}
                  </Button>
                );
              })}
            </div>

            {(activeFilterCount > 0 || filters.listingScope) && (
              <Button variant="ghost"
                type="button"
                onClick={resetAllFilters}
                className="h-9 shrink-0 px-2 text-sm font-semibold text-slate-500 underline-offset-2 hover:text-slate-900 hover:underline"
              >
                Xóa lọc
              </Button>
            )}
          </div>

          <div className="ml-auto shrink-0">
            <SortMenu value={filters.sort} onChange={(value) => updateSingleFilter('sort', value)} />
          </div>
        </div>
      </div>

      {/* Danh sách tin đăng */}
      <div className="mt-5">
        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-16 text-center text-sm text-slate-500 shadow-sm">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-cyan-600" />
            <p className="mt-3 font-medium">Đang tải danh sách sản phẩm...</p>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <p className="text-sm font-medium text-slate-700">{error}</p>
            <Button variant="ghost"
              type="button"
              onClick={retryListings}
              className="mt-4 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-700"
            >
              Thử lại
            </Button>
          </div>
        ) : listings.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-16 text-center shadow-sm">
            <Package className="mx-auto h-12 w-12 text-slate-300" strokeWidth={1.3} />
            <h3 className="mt-3 text-base font-semibold text-slate-800">
              Không tìm thấy tin đăng phù hợp
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Hãy thử thay đổi từ khóa tìm kiếm hoặc bỏ bớt điều kiện bộ lọc.
            </p>
            <Button variant="ghost"
              type="button"
              onClick={resetAllFilters}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-2 text-xs font-semibold text-cyan-700 hover:bg-cyan-100"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Xóa bộ lọc
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {listings.map((item) => (
              <ListingCard key={item.id} item={item} />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <nav aria-label="Phân trang" className="mt-10 flex items-center justify-center gap-3">
            <Button variant="ghost"
              type="button"
              disabled={page === 0}
              onClick={() => changePage(page - 1)}
              aria-label="Trang trước"
              className="h-9 w-9 rounded-xl border border-slate-200 bg-white p-0 text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {getPageItems(page, totalPages).map((item, index) => (
              item === null ? (
                <span key={`gap-${index}`} className="px-1 text-xs text-slate-400">…</span>
              ) : (
                <Button variant="ghost"
                  key={item}
                  type="button"
                  onClick={() => changePage(item)}
                  aria-current={item === page ? 'page' : undefined}
                  className={`h-9 min-w-9 rounded-xl border px-3 text-sm font-semibold transition ${
                    item === page
                      ? 'border-cyan-600 bg-cyan-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item + 1}
                </Button>
              )
            ))}
            <Button variant="ghost"
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => changePage(page + 1)}
              aria-label="Trang sau"
              className="h-9 w-9 rounded-xl border border-slate-200 bg-white p-0 text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </nav>
        )}
      </div>

      {/* Ngăn kéo chứa toàn bộ bộ lọc */}
      {mobileFilterOpen && (
        <Drawer
          open
          placement="right"
          width={360}
          onClose={() => setMobileFilterOpen(false)}
          title={(
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Filter className="h-5 w-5 text-cyan-700" /> Bộ lọc tìm kiếm
            </h2>
          )}
          footer={(
            <div className="flex gap-2">
              <Button variant="outline" className="w-full" onClick={resetAllFilters}>
                Đặt lại
              </Button>
              <Button
                variant="default"
                className="w-full"
                onClick={() => setMobileFilterOpen(false)}
              >
                {loading ? 'Đang tải...' : `Xem ${totalElements.toLocaleString('vi-VN')} kết quả`}
              </Button>
            </div>
          )}
          styles={{ body: { padding: 20 } }}
        >
          <div className="space-y-6">
            <DrawerSection title="Khoảng giá" first>{priceSection}</DrawerSection>
            <DrawerSection title="Tình trạng">{conditionSection}</DrawerSection>
            <DrawerSection title="Khu vực">{provinceSection}</DrawerSection>
          </div>
        </Drawer>
      )}
    </div>
  );
}

// Nút sắp xếp gọn, bấm vào chọn kiểu sắp xếp.
function SortMenu({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const current = SORT_OPTIONS.find((option) => option.value === value) ?? SORT_OPTIONS[0];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost"
          type="button"
          aria-label={`Sắp xếp: ${current.label}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:border-slate-300"
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
          <span>{current.label}</span>
          <ChevronDown className="h-3.5 w-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-48 rounded-xl p-1.5">
        <div role="radiogroup" aria-label="Sắp xếp">
          {SORT_OPTIONS.map((option) => {
            const isActive = option.value === current.value;
            return (
              <Button variant="ghost"
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={`h-auto w-full justify-between rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-cyan-50 font-semibold text-cyan-800' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {option.label}
                {isActive && <Check className="h-4 w-4 text-cyan-600" />}
              </Button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

interface FilterChipProps {
  label: string;
  value: string;
  title: string;
  onClear?: () => void;
  children: ReactNode;
}

// Nút lọc trên thanh ngang, bấm vào mở bảng chọn.
function FilterChip({ label, value, title, onClear, children }: FilterChipProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost"
          type="button"
          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition ${
            value
              ? 'border-cyan-600 bg-cyan-50 text-cyan-800'
              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
          }`}
        >
          <span>{value ? `${label}: ${value}` : label}</span>
          <ChevronDown className="h-3.5 w-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 rounded-xl p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</h3>
          {onClear && (
            <Button variant="ghost"
              type="button"
              onClick={onClear}
              className="h-auto p-0 text-xs font-semibold text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline"
            >
              Xóa
            </Button>
          )}
        </div>
        {children}
      </PopoverContent>
    </Popover>
  );
}

function DrawerSection({ title, first, children }: { title: string; first?: boolean; children: ReactNode }) {
  return (
    <div className={first ? '' : 'border-t border-slate-100 pt-4'}>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</h3>
      {children}
    </div>
  );
}

interface ProvinceSelectProps {
  value: string;
  onChange: (value: string) => void;
  provinceOptions: ProvinceOption[];
  loading: boolean;
  error: boolean;
}

function ProvinceSelect({ value, onChange, provinceOptions, loading, error }: ProvinceSelectProps) {
  return (
    <div className="relative">
      <MapPin className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      <SearchableSelect
        ariaLabel="Khu vực, tỉnh thành"
        disabled={loading || error}
        value={value}
        onChange={onChange}
        placeholder="Tất cả tỉnh thành"
        searchPlaceholder="Tìm tỉnh/thành phố..."
        options={[
          { value: '', label: 'Tất cả tỉnh thành' },
          ...provinceOptions.map((province) => ({ value: province.code, label: province.name })),
        ]}
        inputClassName="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-8 text-sm font-medium text-slate-800 outline-none transition focus:border-cyan-400 focus:bg-white"
      />
      {error && (
        <p className="mt-1 text-xs text-status-danger">Không tải được danh sách tỉnh/thành. Hãy tải lại trang.</p>
      )}
    </div>
  );
}

interface PriceRangeFormProps {
  draft: { min: string; max: string };
  onChange: (draft: { min: string; max: string }) => void;
  onApply: (event: FormEvent<HTMLFormElement>) => void;
  changed: boolean;
}

// Ô nhập khoảng giá kèm nút Áp dụng.
function PriceRangeForm({ draft, onChange, onApply, changed }: PriceRangeFormProps) {
  return (
    <form onSubmit={onApply} className="mt-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Input
          inputMode="numeric"
          value={formatPriceInput(draft.min)}
          onChange={(e) => onChange({ ...draft, min: e.target.value.replace(/\D/g, '') })}
          placeholder="Giá từ (₫)"
          aria-label="Giá từ"
          className="!h-9 text-sm"
        />
        <Input
          inputMode="numeric"
          value={formatPriceInput(draft.max)}
          onChange={(e) => onChange({ ...draft, max: e.target.value.replace(/\D/g, '') })}
          placeholder="Đến (₫)"
          aria-label="Giá đến"
          className="!h-9 text-sm"
        />
      </div>
      <Button type="submit" variant="outline" size="sm" disabled={!changed} className="h-8 w-full text-sm font-semibold">
        Áp dụng
      </Button>
    </form>
  );
}
