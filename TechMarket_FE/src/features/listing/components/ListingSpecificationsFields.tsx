import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CategorySpecField, ListingSpecifications } from "@/features/listing/types";
import type { SpecRow } from "@/features/listing/config/listingFormConfig";

interface ListingSpecificationsFieldsProps {
  categoryName?: string;
  fields: CategorySpecField[];
  specifications: ListingSpecifications;
  rows: SpecRow[];
  onSpecificationChange: (key: string, value: string | number | boolean) => void;
  onRowChange: (index: number, field: keyof SpecRow, value: string) => void;
  onAddRow: () => void;
  onRemoveRow: (index: number) => void;
}

export default function ListingSpecificationsFields({
  categoryName,
  fields,
  specifications,
  rows,
  onSpecificationChange,
  onRowChange,
  onAddRow,
  onRemoveRow,
}: ListingSpecificationsFieldsProps) {
  if (!categoryName) return null;

  return (
    <>
      {fields.length > 0 && (
        <div className="mt-6 border-t border-slate-100 pt-5">
          <h3 className="text-sm font-semibold text-slate-800">
            Thông số kĩ thuật ({categoryName})
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {fields.map((field) => {
              const value = specifications[field.key];
              if (field.type === "boolean") {
                return (
                  <Label
                    key={field.key}
                    className="block text-sm font-medium text-slate-700"
                  >
                    {field.label}
                    <Select value={typeof value === "boolean" ? String(value) : "__unknown__"}
                      onValueChange={next => onSpecificationChange(field.key, next === "__unknown__" ? "" : next === "true")}>
                      <SelectTrigger aria-label={field.label}><SelectValue placeholder="Chưa xác định" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__unknown__">Chưa xác định</SelectItem>
                        <SelectItem value="true">Có</SelectItem>
                        <SelectItem value="false">Không</SelectItem>
                      </SelectContent>
                    </Select>
                  </Label>
                );
              }

              if (field.type === "select") {
                return (
                  <Label key={field.key} className="block text-sm font-medium text-slate-700">
                    {field.label}
                    <Select
                      value={String(value ?? "") || "__none__"}
                      onValueChange={(nextValue) =>
                        onSpecificationChange(field.key, nextValue === "__none__" ? "" : nextValue)
                      }
                    >
                      <SelectTrigger aria-label={field.label}>
                        <SelectValue placeholder="Chọn thông tin" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Chọn thông tin</SelectItem>
                        {field.options?.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Label>
                );
              }

              return (
                <Label key={field.key} className="block text-sm font-medium text-slate-700">
                  {field.label}
                  <Input
                    type={field.type}
                    value={String(value ?? "")}
                    onChange={(event) =>
                      onSpecificationChange(
                        field.key,
                        field.type === "number" && event.target.value
                          ? Number(event.target.value)
                          : event.target.value,
                      )
                    }
                    placeholder={field.placeholder}
                    className="mt-1.5 h-11 w-full bg-slate-50 focus:bg-white"
                  />
                </Label>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-6 border-t border-slate-100 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Thông số bổ sung</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Thêm các thông số kỹ thuật tùy chỉnh khác (nếu cần).
            </p>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={onAddRow}>
            <Plus className="h-3.5 w-3.5" /> Thêm dòng
          </Button>
        </div>
        <div className="mt-3 space-y-2">
          {rows.map((row, index) => (
            <div key={`${index}-${row.key}`} className="flex gap-2">
              <Input
                value={row.key}
                onChange={(event) => onRowChange(index, "key", event.target.value)}
                placeholder="Tên thông số (VD: LED RGB)"
                className="min-w-0 flex-1 bg-slate-50"
              />
              <Input
                value={row.value}
                onChange={(event) => onRowChange(index, "value", event.target.value)}
                placeholder="Giá trị (VD: Có)"
                className="min-w-0 flex-1 bg-slate-50"
              />
              <Button
                type="button"
                variant="destructive"
                size="icon"
                onClick={() => onRemoveRow(index)}
                aria-label="Xóa thông số"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
