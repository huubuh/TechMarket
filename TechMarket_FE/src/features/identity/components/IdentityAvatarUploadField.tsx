import { Loader2, UploadCloud, X } from 'lucide-react';

export default function IdentityAvatarUploadField({
  label,
  imageUrl,
  onFileChange,
  onRemove,
  canRemove = false,
  uploading = false,
  disabled = false,
  error,
}: {
  label: string;
  imageUrl?: string | null;
  onFileChange: (file: File) => void;
  onRemove?: () => void;
  canRemove?: boolean;
  uploading?: boolean;
  disabled?: boolean;
  error?: string | null;
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-semibold text-slate-700">{label}</label>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="relative aspect-square">
          <label className={`flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-700 bg-slate-900/50 p-4 text-center transition focus-within:ring-2 focus-within:ring-cyan-600 focus-within:ring-offset-2 ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-cyan-500 hover:bg-slate-800/50'}`}>
            {uploading ? (
              <Loader2 className="h-6 w-6 animate-spin text-cyan-400" aria-hidden="true" />
            ) : imageUrl ? (
              <img src={imageUrl} alt={label} className="h-full w-full rounded-lg object-cover" />
            ) : (
              <>
                <UploadCloud className="mb-1 h-6 w-6 text-slate-400" aria-hidden="true" />
                <span className="text-xs font-semibold text-slate-300">Tải ảnh lên</span>
                <span className="text-xs text-slate-500">Tối đa 1 ảnh</span>
              </>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label={`Chọn ${label.toLocaleLowerCase()}`}
              className="sr-only"
              disabled={uploading || disabled}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (file) onFileChange(file);
              }}
            />
          </label>
          {canRemove && onRemove && (
            <button
              type="button"
              aria-label={`Xóa ${label.toLocaleLowerCase()}`}
              onClick={onRemove}
              disabled={uploading || disabled}
              className="absolute right-1.5 top-1.5 rounded-full bg-slate-900 p-1 text-slate-200 transition hover:text-status-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      {error && <p className="text-xs text-status-danger" role="alert">{error}</p>}
    </div>
  );
}
