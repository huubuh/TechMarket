import { useState, type ReactNode } from "react";
import ImageUpload from "@/components/ui/ImageUpload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import ListingSelectField from "@/features/listing/components/ListingSelectField";
import ListingSpecificationsFields from "@/features/listing/components/ListingSpecificationsFields";
import ListingAiAssistant from "@/features/listing/components/ListingAiAssistant";
import ListingPackageFields from "@/features/listing/components/ListingPackageFields";
import {
  NO_WARRANTY,
  TEST_POLICY_OPTIONS,
  WARRANTY_OPTIONS,
  type PackageSizeInput,
  type SpecRow,
  type UploadedImage,
} from "@/features/listing/config/listingFormConfig";
import type {
  CategorySpecField,
  CategoryOption,
  ListingSpecifications,
} from "@/features/listing/types";

interface ListingEditorFormProps {
  /** Danh mục, tình trạng: đầu phần thông tin sản phẩm. */
  details: ReactNode;
  /** Giá, số lượng, địa chỉ. */
  pricing: ReactNode;
  /** Kích thước đóng gói không bị khóa khi chờ duyệt. */
  packageSize: {
    value: PackageSizeInput;
    onChange: (value: PackageSizeInput) => void;
    disabled?: boolean;
  };
  /** Khóa nội dung (trừ giá) khi tin đang chờ duyệt. */
  locked?: boolean;
  ai: {
    categoryId: string;
    categories: CategoryOption[];
    onCategoryChange: (id: string) => void;
    disabled?: boolean;
  };
  variant: "create" | "edit";
  inputClass: string;
  content: {
    title: string;
    description: string;
    onTitleChange: (value: string) => void;
    onDescriptionChange: (value: string) => void;
  };
  specification: {
    categoryName?: string;
    fields: CategorySpecField[];
    values: ListingSpecifications;
    rows: SpecRow[];
    onChange: (key: string, value: string | number | boolean) => void;
    onRowChange: (index: number, field: keyof SpecRow, value: string) => void;
    onAddRow: () => void;
    onRemoveRow: (index: number) => void;
    onMergeRows: (values: Record<string, string>) => void;
  };
  trade: {
    warrantyOption: string;
    onWarrantyOptionChange: (value: string) => void;
    customWarrantyText: string;
    onCustomWarrantyTextChange: (value: string) => void;
    testPolicyOption: string;
    onTestPolicyOptionChange: (value: string) => void;
    customTestDaysText: string;
    onCustomTestDaysTextChange: (value: string) => void;
    distributor: string;
    onDistributorChange: (value: string) => void;
  };
  media: {
    images: UploadedImage[];
    onImagesChange: (images: UploadedImage[]) => void;
    videoUrl: string;
    onVideoUrlChange: (value: string) => void;
    onUploadingChange: (uploading: boolean) => void;
  };
}

const labelClass = "block text-sm font-medium text-slate-700";

export default function ListingEditorForm({
  details,
  pricing,
  packageSize,
  locked = false,
  variant,
  inputClass,
  content,
  specification,
  trade,
  media,
  ai,
}: ListingEditorFormProps) {
  const isCreate = variant === "create";
  const [uploadingImages, setUploadingImages] = useState(false);

  return (
    <>
      <fieldset disabled={locked} inert={locked} className="space-y-5">
      <section className="rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">Hình ảnh / video</h2>
        <div className="mt-4">
          <ImageUpload images={media.images} onChange={media.onImagesChange} maxFiles={6}
            video={{ url: media.videoUrl, onChange: media.onVideoUrlChange }}
            onUploadingChange={(uploading) => {
              setUploadingImages(uploading);
              media.onUploadingChange(uploading);
            }} />
        </div>
        <ListingAiAssistant images={media.images} uploading={uploadingImages}
          disabled={ai.disabled} categories={ai.categories} categoryId={ai.categoryId}
          onCategoryChange={ai.onCategoryChange}
          onTitleChange={content.onTitleChange} onDescriptionChange={content.onDescriptionChange}
          onSpecificationChange={specification.onChange} onExtraSpecifications={specification.onMergeRows} />
      </section>
      <section className="rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Thông tin sản phẩm
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">{details}</div>
        <div className="mt-4 space-y-4">
          <div className={labelClass}>
            <Label htmlFor="listing-title">
              Tiêu đề <span className="text-status-danger">*</span>
            </Label>
            <Input
              id="listing-title"
              required
              minLength={5}
              maxLength={255}
              value={content.title}
              onChange={(event) => content.onTitleChange(event.target.value)}
              placeholder="Ví dụ: VGA RTX 3060 12GB - Mới 99% còn bảo hành 12 tháng"
              className={inputClass}
            />
          </div>
          <div className={labelClass}>
            <Label htmlFor="listing-description">
              Mô tả sản phẩm <span className="text-status-danger">*</span>
            </Label>
            <Textarea
              id="listing-description"
              required
              minLength={10}
              rows={8}
              value={content.description}
              onChange={(event) =>
                content.onDescriptionChange(event.target.value)
              }
              placeholder="Mô tả chi tiết tình trạng sản phẩm, phụ kiện kèm theo..."
              className={
                isCreate
                  ? "mt-1.5 min-h-48 bg-slate-50 focus:bg-white"
                  : "mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:bg-white"
              }
            />
          </div>
        </div>

        <ListingSpecificationsFields
          categoryName={specification.categoryName}
          fields={specification.fields}
          specifications={specification.values}
          rows={specification.rows}
          onSpecificationChange={specification.onChange}
          onRowChange={specification.onRowChange}
          onAddRow={specification.onAddRow}
          onRemoveRow={specification.onRemoveRow}
        />
      </section>

      </fieldset>

      <section className="rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">Giá bán & địa chỉ</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">{pricing}</div>
      </section>

      <section className="rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">Thông tin kiện hàng</h2>
        <div className="mt-3">
          <ListingPackageFields {...packageSize} inputClass={inputClass} />
        </div>
      </section>

      <fieldset disabled={locked} inert={locked} className="space-y-5">
      <section className="rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">Bảo hành</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Thông tin bảo hành
            {isCreate ? (
              <Select
                value={trade.warrantyOption}
                onValueChange={trade.onWarrantyOptionChange}
              >
                <SelectTrigger id="warranty-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {WARRANTY_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option === "OTHER" ? "Khác" : option.replace(/\s*\([^)]*\)/g, "")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <ListingSelectField
                id="warranty-select"
                value={trade.warrantyOption}
                onValueChange={trade.onWarrantyOptionChange}
                ariaLabel="Thông tin bảo hành"
                options={WARRANTY_OPTIONS.map((option) => ({
                  value: option,
                  label:
                    option === "OTHER" ? "Khác" : option.replace(/\s*\([^)]*\)/g, ""),
                }))}
                className={inputClass}
              />
            )}
            {trade.warrantyOption === "OTHER" && (
              <Input
                type="text"
                required
                value={trade.customWarrantyText}
                onChange={(event) =>
                  trade.onCustomWarrantyTextChange(event.target.value)
                }
                placeholder="Nhập thông tin bảo hành (VD: Còn BH 33 tháng)"
                className="mt-2 h-10 w-full rounded-lg border border-cyan-300 bg-white px-3 text-sm outline-none focus:border-cyan-500"
              />
            )}
          </label>

          <label className={labelClass}>
            Chính sách bao test
            {isCreate ? (
              <Select
                value={trade.testPolicyOption}
                onValueChange={trade.onTestPolicyOptionChange}
              >
                <SelectTrigger id="test-policy-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TEST_POLICY_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option === "OTHER" ? "Khác" : option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <ListingSelectField
                id="test-policy-select"
                value={trade.testPolicyOption}
                onValueChange={trade.onTestPolicyOptionChange}
                ariaLabel="Chính sách bao test"
                options={TEST_POLICY_OPTIONS.map((option) => ({
                  value: option,
                  label:
                    option === "OTHER" ? "Khác" : option,
                }))}
                className={inputClass}
              />
            )}
            {trade.testPolicyOption === "OTHER" && (
              <Input
                type="text"
                required
                value={trade.customTestDaysText}
                onChange={(event) =>
                  trade.onCustomTestDaysTextChange(event.target.value)
                }
                placeholder="Nhập thời gian bao test (VD: Bao test 45 ngày)"
                className="mt-2 h-10 w-full rounded-lg border border-cyan-300 bg-white px-3 text-sm outline-none focus:border-cyan-500"
              />
            )}
          </label>

          {trade.warrantyOption !== NO_WARRANTY && (
            <label className={labelClass}>
              Nhà phân phối bảo hành (Tùy chọn)
              <Input
                value={trade.distributor}
                onChange={(event) =>
                  trade.onDistributorChange(event.target.value)
                }
                placeholder="VD: Mai Hoàng, Viễn Sơn, SPC..."
                className={inputClass}
              />
            </label>
          )}
        </div>
      </section>

      </fieldset>
    </>
  );
}
