import {
  ArrowUpDown,
  Check,
  Filter,
  Grid,
  MapPin,
  Package,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import SearchableSelect from '@/components/ui/SearchableSelect';
import { Drawer } from '@/components/ui/antd';
import ListingCard from '@/features/listing/components/ListingCard';
import CategoryIcon from '@/features/listing/components/CategoryIcon';
import ListingSelectField from '@/features/listing/components/ListingSelectField';
import { CONDITIONS, PRICE_PRESETS, SORT_OPTIONS } from '../config/listingSearchConfig';
import { useListingsPage } from '../hooks/useListingsPage';
import { getCategoryIcon } from '../utils/listingSearchUtils';

export default function ListingsPage() {
  const {
    provinceOptions,
    provinceOptionsLoading,
    provinceOptionsError,
    filters,
    searchInput,
    setSearchInput,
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
    activePricePresetId,
    handleSearchSubmit,
    clearSingleFilter,
    resetAllFilters,
    activeFilterBadges,
    changePage,
    selectedCategoryName,
  } = useListingsPage();

  return (
    <div className="marketplace-container py-6">
      {/* Header Search & Category Pills Bar */}
      <div className="rounded-3xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/60 p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Chợ mua bán linh kiện & PC
            </h1>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Tìm kiếm linh kiện máy tính, VGA, CPU, Laptop giá tốt từ các shop uy tín.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="relative w-full md:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm theo tên sản phẩm, mã linh kiện, VGA..."
              className="h-11 w-full rounded-full border border-slate-200 bg-white pl-10 pr-24 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/10"
            />
            <Button variant="ghost"
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-cyan-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-cyan-700"
            >
              Tìm kiếm
            </Button>
          </form>
        </div>

        {/* Horizontal Category Scroll Bar */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-200">
            <Button variant="ghost"
              type="button"
              onClick={() => updateSingleFilter('categorySlug', '')}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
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
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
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

      {/* Main Grid: Sidebar Filters (Desktop) + Products List */}
      <div className="mt-6 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8 lg:items-start">
        {/* Desktop Sidebar Filter Panel */}
        <aside className="hidden space-y-6 rounded-2xl border border-slate-200 bg-white p-5 lg:block lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <SlidersHorizontal className="h-4 w-4 text-cyan-600" /> Bộ lọc sản phẩm
            </h2>
            {activeFilterBadges.length > 0 && (
              <Button variant="ghost"
                type="button"
                onClick={resetAllFilters}
                className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-cyan-700"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Đặt lại
              </Button>
            )}
          </div>

          {/* Filter Group: Mức giá (Presets & Custom) */}
          <div>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Khoảng giá
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {PRICE_PRESETS.map((preset) => (
                <Button variant="ghost"
                  key={preset.id}
                  type="button"
                  onClick={() => handlePricePreset(preset.min, preset.max)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    activePricePresetId === preset.id
                      ? 'bg-cyan-600 text-white font-semibold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {preset.label}
                </Button>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Input
                type="number"
                min="0"
                value={filters.minPrice}
                onChange={(e) => updateSingleFilter('minPrice', e.target.value)}
                placeholder="Giá từ (₫)"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs outline-none focus:border-cyan-400 focus:bg-white"
              />
              <Input
                type="number"
                min="0"
                value={filters.maxPrice}
                onChange={(e) => updateSingleFilter('maxPrice', e.target.value)}
                placeholder="Đến (₫)"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs outline-none focus:border-cyan-400 focus:bg-white"
              />
            </div>
          </div>

          {/* Filter Group: Tình trạng */}
          <div className="border-t border-slate-100 pt-5">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Tình trạng
            </h3>
            <div className="space-y-1">
              {CONDITIONS.map((cond) => (
                <Button variant="ghost"
                  key={cond.value}
                  type="button"
                  onClick={() => updateSingleFilter('itemCondition', cond.value)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition ${
                    filters.itemCondition === cond.value
                      ? 'bg-cyan-50 text-cyan-800 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{cond.label}</span>
                  {filters.itemCondition === cond.value && <Check className="h-3.5 w-3.5 text-cyan-600" />}
                </Button>
              ))}
            </div>
          </div>

          {/* Filter Group: Khu vực (Province/City Dropdown) */}
          <div className="border-t border-slate-100 pt-5">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Khu vực
            </h3>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <SearchableSelect
                ariaLabel="Khu vực, tỉnh thành"
                disabled={provinceOptionsLoading || provinceOptionsError}
                value={filters.provinceCode}
                onChange={(value) => updateSingleFilter('provinceCode', value)}
                placeholder="Tất cả tỉnh thành"
                searchPlaceholder="Tìm tỉnh/thành phố..."
                options={[
                  { value: '', label: 'Tất cả tỉnh thành' },
                  ...provinceOptions.map((province) => ({ value: province.code, label: province.name })),
                ]}
                inputClassName="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-8 text-xs font-medium text-slate-800 outline-none transition focus:border-cyan-400 focus:bg-white"
              />
              {provinceOptionsError && (
                <p className="mt-1 text-xs text-status-danger">Không tải được danh sách tỉnh/thành. Hãy tải lại trang.</p>
              )}
            </div>
          </div>
        </aside>

        {/* Right Product Grid Area */}
        <main className="min-w-0">
          {/* Top Control Bar: Active Filter Badges & Sort Dropdown & Mobile Filter Toggle */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
            <div className="flex items-center justify-between gap-3 sm:justify-start">
              <Button variant="ghost"
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4 text-cyan-600" />
                <span>Bộ lọc</span>
                {activeFilterBadges.length > 0 && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-600 text-xs font-bold text-white">
                    {activeFilterBadges.length}
                  </span>
                )}
              </Button>

              <div className="text-sm font-semibold text-slate-900">
                {selectedCategoryName}
                {!loading && !error && (
                  <span className="ml-2 text-xs font-normal text-slate-500">
                    ({totalElements.toLocaleString('vi-VN')} kết quả)
                  </span>
                )}
              </div>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <ArrowUpDown className="h-4 w-4 text-slate-400" />
              <span className="text-xs text-slate-500 hidden sm:inline">Sắp xếp:</span>
              <ListingSelectField
                value={filters.sort}
                onValueChange={(value) => updateSingleFilter('sort', value)}
                ariaLabel="Sắp xếp"
                options={SORT_OPTIONS}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none hover:border-slate-300 focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Active Filter Tags Bar */}
          {activeFilterBadges.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                <Tag className="h-3 w-3" /> Đang lọc:
              </span>
              {activeFilterBadges.map((badge) => (
                <span
                  key={badge.key}
                  className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-3 py-1 text-xs font-medium text-cyan-800 border border-cyan-200/60"
                >
                  {badge.label}
                  <Button variant="ghost"
                    type="button"
                    onClick={() => clearSingleFilter(badge.key)}
                    aria-label={`Xóa bộ lọc ${badge.label}`}
                    className="rounded-full p-0.5 text-cyan-600 hover:bg-cyan-200 hover:text-cyan-900"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </span>
              ))}

              <Button variant="ghost"
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-status-danger hover:underline ml-1"
              >
                Xóa tất cả
              </Button>
            </div>
          )}

          {/* Products Grid / Status */}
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
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {listings.map((item) => (
                  <ListingCard key={item.id} item={item} />
                ))}
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <nav aria-label="Phân trang" className="mt-10 flex items-center justify-center gap-3">
                <Button variant="ghost"
                  type="button"
                  disabled={page === 0}
                  onClick={() => changePage(page - 1)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Trang trước
                </Button>
                <span className="text-xs font-medium text-slate-500">
                  Trang <strong className="text-slate-800">{page + 1}</strong> / {totalPages}
                </span>
                <Button variant="ghost"
                  type="button"
                  disabled={page + 1 >= totalPages}
                  onClick={() => changePage(page + 1)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Trang sau
                </Button>
              </nav>
            )}
          </div>
        </main>
      </div>

      {/* Mobile Drawer Filter Modal */}
      {mobileFilterOpen && (
        <Drawer
          open
          placement="right"
          rootClassName="lg:hidden"
          width={320}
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
                Xem kết quả
              </Button>
            </div>
          )}
          styles={{ body: { padding: 20 } }}
        >
            <div className="space-y-6">
              {/* Mức giá */}
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Khoảng giá
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {PRICE_PRESETS.map((preset) => (
                    <Button
                      key={preset.id}
                      size="sm"
                      variant={activePricePresetId === preset.id ? 'default' : 'outline'}
                      onClick={() => handlePricePreset(preset.min, preset.max)}
                      className="h-auto px-2.5 py-1.5 text-xs font-medium"
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    min="0"
                    value={filters.minPrice}
                    onChange={(e) => updateSingleFilter('minPrice', e.target.value)}
                    placeholder="Giá từ (₫)"
                    className="!h-9"
                  />
                  <Input
                    type="number"
                    min="0"
                    value={filters.maxPrice}
                    onChange={(e) => updateSingleFilter('maxPrice', e.target.value)}
                    placeholder="Đến (₫)"
                    className="!h-9"
                  />
                </div>
              </div>

              {/* Tình trạng */}
              <div className="border-t border-slate-100 pt-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Tình trạng
                </h3>
                <div className="space-y-1">
                  {CONDITIONS.map((cond) => (
                    <Button
                      key={cond.value}
                      variant="ghost"
                      onClick={() => updateSingleFilter('itemCondition', cond.value)}
                      className={`h-auto w-full justify-between rounded-lg px-3 py-2 text-xs font-medium ${
                        filters.itemCondition === cond.value
                          ? 'bg-cyan-50 text-cyan-800 font-semibold'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span>{cond.label}</span>
                      {filters.itemCondition === cond.value && <Check className="h-4 w-4 text-cyan-600" />}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Khu vực (Dropdown) */}
              <div className="border-t border-slate-100 pt-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Khu vực
                </h3>
                <SearchableSelect
                  ariaLabel="Khu vực, tỉnh thành"
                  disabled={provinceOptionsLoading || provinceOptionsError}
                  value={filters.provinceCode}
                  onChange={(value) => updateSingleFilter('provinceCode', value)}
                  placeholder="Tất cả tỉnh thành"
                  searchPlaceholder="Tìm tỉnh/thành phố..."
                  options={[
                    { value: '', label: 'Tất cả tỉnh thành' },
                    ...provinceOptions.map((province) => ({ value: province.code, label: province.name })),
                  ]}
                  inputClassName="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 pr-8 text-xs outline-none"
                />
                {provinceOptionsError && (
                  <p className="mt-1 text-xs text-status-danger">Không tải được danh sách tỉnh/thành. Hãy tải lại trang.</p>
                )}
              </div>
          </div>
        </Drawer>
      )}
    </div>
  );
}
