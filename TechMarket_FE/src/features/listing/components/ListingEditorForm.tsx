import type { ChangeEvent } from "react";
import {
  FileText,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Video,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  TEST_POLICY_OPTIONS,
  WARRANTY_OPTIONS,
  type PdfDocument,
  type SpecRow,
  type UploadedImage,
} from "@/features/listing/config/listingFormConfig";
import type {
  CategorySpecField,
  ListingSpecifications,
} from "@/features/listing/types";
import { buttonVariants } from "@/components/ui/buttonVariants";

interface ListingEditorFormProps {
  variant: "create" | "edit";
  inputClass: string;
  content: {
    title: string;
    description: string;
    onTitleChange: (value: string) => void;
    onDescriptionChange: (value: string) => void;
    onGenerateTitle: () => void;
    onGenerateDescription: () => void;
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
    contactPhone: string;
    onContactPhoneChange: (value: string) => void;
    allowInPersonTest: boolean;
    onAllowInPersonTestChange: (checked: boolean) => void;
    allowCodShipping: boolean;
    onAllowCodShippingChange: (checked: boolean) => void;
  };
  media: {
    images: UploadedImage[];
    onImagesChange: (images: UploadedImage[]) => void;
    videoUrl: string;
    onVideoUrlChange: (value: string) => void;
    pdfFiles: PdfDocument[];
    uploadingPdf: boolean;
    onPdfFileUpload: (event: ChangeEvent<HTMLInputElement>) => void;
    manualPdfUrl: string;
    onManualPdfUrlChange: (value: string) => void;
    onAddManualPdfUrl: () => void;
    onRemovePdfFile: (index: number) => void;
  };
}

const labelClass = "block text-sm font-medium text-slate-700";

export default function ListingEditorForm({
  variant,
  inputClass,
  content,
  specification,
  trade,
  media,
}: ListingEditorFormProps) {
  const isCreate = variant === "create";

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Nội dung tin đăng
        </h2>
        <div className="mt-5 space-y-4">
          <div className={labelClass}>
            <span className="flex items-center justify-between gap-3">
              <Label htmlFor="listing-title">
                Tiêu đề <span className="text-status-danger">*</span>
              </Label>
              <Button
                type="button"
                variant="ghost"
                size={isCreate ? "sm" : undefined}
                onClick={content.onGenerateTitle}
                className={
                  isCreate
                    ? "h-auto px-1 py-1 text-xs text-cyan-700 hover:text-cyan-800"
                    : "inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
                }
              >
                <Sparkles className="h-3.5 w-3.5" /> Gợi ý tiêu đề chuẩn
              </Button>
            </span>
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
            <span className="flex items-center justify-between gap-3">
              <Label htmlFor="listing-description">
                Mô tả sản phẩm <span className="text-status-danger">*</span>
              </Label>
              <Button
                type="button"
                variant="ghost"
                size={isCreate ? "sm" : undefined}
                onClick={content.onGenerateDescription}
                className={
                  isCreate
                    ? "h-auto px-1 py-1 text-xs text-cyan-700 hover:text-cyan-800"
                    : "inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
                }
              >
                <Sparkles className="h-3.5 w-3.5" /> Tạo mẫu mô tả nhanh
              </Button>
            </span>
            <Textarea
              id="listing-description"
              required
              minLength={10}
              rows={isCreate ? 5 : 6}
              value={content.description}
              onChange={(event) =>
                content.onDescriptionChange(event.target.value)
              }
              placeholder="Mô tả chi tiết tình trạng sản phẩm, phụ kiện kèm theo..."
              className={
                isCreate
                  ? "mt-1.5 min-h-32 bg-slate-50 focus:bg-white"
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

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-cyan-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Bảo hành & Giao dịch
          </h2>
        </div>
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
                      {option === "OTHER" ? "Khác (Nhập tùy chỉnh)" : option}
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
                    option === "OTHER" ? "Khác (Nhập tùy chỉnh)" : option,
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
                      {option === "OTHER" ? "Khác (Nhập tùy chỉnh)" : option}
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
                    option === "OTHER" ? "Khác (Nhập tùy chỉnh)" : option,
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

          <label className={labelClass}>
            Hãng / Nhà phân phối (Tùy chọn)
            <Input
              value={trade.distributor}
              onChange={(event) =>
                trade.onDistributorChange(event.target.value)
              }
              placeholder="VD: Mai Hoàng, Viễn Sơn, SPC..."
              className={inputClass}
            />
          </label>

          <label className={labelClass}>
            Số điện thoại / Zalo liên hệ
            <Input
              type="tel"
              value={trade.contactPhone}
              onChange={(event) =>
                trade.onContactPhoneChange(event.target.value)
              }
              placeholder="Nhập số điện thoại liên hệ"
              className={inputClass}
            />
          </label>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:gap-6">
          <Label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <Checkbox
              className={
                isCreate ? undefined : "h-4 w-4 rounded accent-cyan-600"
              }
              checked={trade.allowInPersonTest}
              onCheckedChange={(checked) =>
                trade.onAllowInPersonTestChange(checked === true)
              }
            />
            Cho kiểm tra / cắm test trực tiếp
          </Label>
          <Label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <Checkbox
              className={
                isCreate ? undefined : "h-4 w-4 rounded accent-cyan-600"
              }
              checked={trade.allowCodShipping}
              onCheckedChange={(checked) =>
                trade.onAllowCodShippingChange(checked === true)
              }
            />
            Hỗ trợ giao hàng COD
          </Label>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Hình ảnh sản phẩm
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Tối đa 6 ảnh. Ảnh đầu tiên sẽ làm ảnh đại diện cho tin đăng.
        </p>
        <div className="mt-4">
          <ImageUpload
            images={media.images}
            onChange={media.onImagesChange}
            maxFiles={6}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Video className="h-5 w-5 text-cyan-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Video & Tài liệu đính kèm (Tùy chọn)
          </h2>
        </div>

        <div className="mt-4 space-y-4">
          <Label className={labelClass}>
            Link Video giới thiệu (YouTube / MP4)
            <Input
              type="url"
              value={media.videoUrl}
              onChange={(event) =>
                media.onVideoUrlChange(event.target.value)
              }
              placeholder="https://youtube.com/watch?v=..."
              className={inputClass}
            />
          </Label>

          <div className="border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                  <FileText className="h-4 w-4 text-cyan-600" /> Tài liệu & Datasheet PDF
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tải lên một hoặc nhiều file PDF (Datasheet, sách HDSD, phiếu bảo hành...)
                </p>
              </div>
              <label
                className={
                  isCreate
                    ? buttonVariants({
                        variant: "secondary",
                        size: "sm",
                        className: media.uploadingPdf
                          ? "cursor-not-allowed opacity-50"
                          : "cursor-pointer",
                      })
                    : "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-cyan-200 bg-cyan-50 px-3.5 py-2 text-xs font-semibold text-cyan-700 transition hover:bg-cyan-100"
                }
              >
                {media.uploadingPdf ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tải file PDF...
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5" /> Tải file PDF từ máy
                  </>
                )}
                {isCreate ? (
                  <input
                    type="file"
                    multiple
                    accept=".pdf,application/pdf"
                    disabled={media.uploadingPdf}
                    onChange={media.onPdfFileUpload}
                    className="hidden"
                  />
                ) : (
                  <Input
                    type="file"
                    multiple
                    accept=".pdf,application/pdf"
                    disabled={media.uploadingPdf}
                    onChange={media.onPdfFileUpload}
                    className="hidden"
                  />
                )}
              </label>
            </div>

            <div className="mt-3 flex gap-2">
              <Input
                type="url"
                value={media.manualPdfUrl}
                onChange={(event) =>
                  media.onManualPdfUrlChange(event.target.value)
                }
                placeholder="Hoặc dán đường dẫn link PDF (https://.../datasheet.pdf)"
                className={
                  isCreate
                    ? "h-10 min-w-0 flex-1 bg-slate-50 text-xs"
                    : "h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-cyan-400"
                }
              />
              <Button
                type="button"
                variant={isCreate ? "outline" : "ghost"}
                size={isCreate ? "sm" : undefined}
                onClick={media.onAddManualPdfUrl}
                className={
                  isCreate
                    ? undefined
                    : "rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                }
              >
                Thêm link
              </Button>
            </div>

            {media.pdfFiles.length > 0 && (
              <ul className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                {media.pdfFiles.map((doc, index) => (
                  <li
                    key={`${doc.url}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-2.5 text-xs font-medium text-slate-700 shadow-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-status-danger" />
                      <span className="truncate font-semibold text-slate-800">
                        {doc.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 font-semibold text-cyan-700 hover:underline"
                      >
                        Mở file PDF
                      </a>
                      <Button
                        type="button"
                        variant="ghost"
                        size={isCreate ? "icon" : undefined}
                        onClick={() => media.onRemovePdfFile(index)}
                        className={
                          isCreate
                            ? "h-8 w-8 text-status-danger hover:bg-status-danger-soft"
                            : "rounded p-1 text-status-danger hover:bg-status-danger-soft-strong"
                        }
                        aria-label="Xóa file PDF"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
