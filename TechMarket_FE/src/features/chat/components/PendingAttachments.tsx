import { FileText, Video, X } from "lucide-react";
import type { ChatAttachmentUpload } from "@/features/chat/types";

interface PendingAttachmentsProps {
  uploads: ChatAttachmentUpload[];
  onRemove: (token: string) => void;
}

export default function PendingAttachments({
  uploads,
  onRemove,
}: PendingAttachmentsProps) {
  if (uploads.length === 0) return null;

  return (
    <div className="flex gap-2 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2.5">
      {uploads.map((file) => {
        const isImage = file.mimeType.startsWith("image/");
        const isVideo = file.mimeType.startsWith("video/");
        return (
          <div key={file.token} className="relative h-16 w-16 shrink-0">
            <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              {isImage ? (
                <img
                  src={file.url}
                  alt={file.originalName}
                  className="h-full w-full object-cover"
                />
              ) : isVideo ? (
                <div className="relative h-full w-full">
                  <video
                    src={file.url}
                    aria-label={file.originalName}
                    className="h-full w-full object-cover"
                    muted
                    playsInline
                    preload="metadata"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-slate-950/20 text-white">
                    <Video className="h-6 w-6 drop-shadow" />
                  </span>
                </div>
              ) : (
                <div className="flex min-w-0 flex-col items-center px-1 text-slate-500">
                  <FileText className="h-6 w-6" />
                  <span
                    className="mt-1 w-14 truncate text-center text-xs"
                    title={file.originalName}
                  >
                    {file.originalName}
                  </span>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onRemove(file.token)}
              aria-label={`Bỏ ${file.originalName}`}
              className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-white shadow hover:bg-status-danger"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
