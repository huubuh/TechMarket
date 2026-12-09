import { useRef, useState } from 'react';
import { UploadCloud, X, Loader2 } from 'lucide-react';
import { uploadApi } from '@/features/upload/services/uploadApi';
import type { UploadedImage } from '@/features/upload/types';

const MAX_VIDEO_MB = 50;

interface ImageUploadProps {
  images: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
  maxFiles?: number;
  onUploadingChange?: (uploading: boolean) => void;
  /** Cho phép thêm 1 video cùng ô tải ảnh. */
  video?: { url: string; onChange: (url: string) => void };
}

export default function ImageUpload({ images, onChange, maxFiles = 5, onUploadingChange, video }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Chỉ xóa file vừa tải lên.
  const uploadedIds = useRef(new Set<string>());
  const uploadedVideos = useRef(new Map<string, string>());

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (selected.length === 0) return;
    const videos = selected.filter((file) => file.type.startsWith('video/'));
    const files = selected.filter((file) => !file.type.startsWith('video/'));

    if (videos.length && (!video || video.url || videos.length > 1)) {
      setError('Chỉ được tải lên 1 video.');
      return;
    }
    if (videos.some((file) => file.size > MAX_VIDEO_MB * 1024 * 1024)) {
      setError(`Video tối đa ${MAX_VIDEO_MB}MB.`);
      return;
    }
    if (images.length + files.length > maxFiles) {
      setError(`Bạn chỉ được tải lên tối đa ${maxFiles} hình ảnh.`);
      return;
    }

    setUploading(true);
    onUploadingChange?.(true);
    setError(null);

    const newImages = [...images];

    try {
      for (let i = 0; i < files.length; i++) {
        const response = await uploadApi.uploadImage(files[i], 'listings');
        if (response.success && response.data) {
          uploadedIds.current.add(response.data.publicId);
          newImages.push({
            url: response.data.url,
            publicId: response.data.publicId,
            isPrimary: newImages.length === 0, // First image is primary by default
          });
        }
      }
      onChange(newImages);
      if (videos[0] && video) {
        const response = await uploadApi.uploadVideo(videos[0]);
        if (response.data?.url) {
          uploadedVideos.current.set(response.data.url, response.data.publicId);
          video.onChange(response.data.url);
        }
      }
    } catch (uploadError) {
      // Giữ các ảnh đã tải xong trước khi gặp lỗi.
      onChange(newImages);
      setError(uploadError instanceof Error && uploadError.message
        ? uploadError.message
        : 'Tải lên thất bại. Vui lòng kiểm tra lại kích thước/định dạng file.');
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  };

  const removeVideo = () => {
    if (!video) return;
    const publicId = uploadedVideos.current.get(video.url);
    video.onChange('');
    if (publicId) void uploadApi.deleteVideo(publicId).catch(() => undefined);
  };

  const handleRemove = async (index: number) => {
    const target = images[index];
    const updated = images.filter((_, i) => i !== index);

    // If we removed the primary image, make the first remaining image primary
    if (target.isPrimary && updated.length > 0) {
      updated[0].isPrimary = true;
    }

    onChange(updated);

    if (uploadedIds.current.delete(target.publicId)) {
      try {
        await uploadApi.deleteImage(target.publicId);
      } catch {
        // Bỏ qua lỗi xóa.
      }
    }
  };

  const setPrimary = (index: number) => {
    const updated = images.map((img, i) => ({
      ...img,
      isPrimary: i === index,
    }));
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {images.map((img, index) => (
          <div key={img.publicId || index} className="relative group rounded-xl overflow-hidden border border-slate-700 bg-slate-800 aspect-square">
            {/* eslint-disable-next-html-element-suppression */}
            <img src={img.url} alt="Uploaded product" className="w-full h-full object-contain" />
            <button
              type="button"
              onClick={() => handleRemove(index)}
              disabled={uploading}
              aria-label={`Xóa ảnh ${index + 1}`}
              className="absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-900 text-slate-300 hover:text-status-danger transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPrimary(index)}
              disabled={uploading}
              className={`absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded text-xs font-bold ${
                img.isPrimary ? 'bg-cyan-500 text-white' : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {img.isPrimary ? 'Ảnh chính' : 'Đặt làm chính'}
            </button>
          </div>
        ))}

        {video?.url && (
          <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-900 aspect-square">
            <video src={video.url} controls className="w-full h-full object-contain" />
            <button
              type="button"
              onClick={removeVideo}
              disabled={uploading}
              aria-label="Xóa video"
              className="absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-900 text-slate-300 hover:text-status-danger transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {(images.length < maxFiles || (video && !video.url)) && (
          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 hover:border-cyan-500 bg-slate-900/50 hover:bg-slate-800/50 aspect-square cursor-pointer transition p-4 text-center">
            {uploading ? (
              <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
            ) : (
              <>
                <UploadCloud className="w-6 h-6 text-slate-400 mb-1" />
                <span className="text-xs font-semibold text-slate-300">{video ? 'Tải ảnh/video' : 'Tải ảnh lên'}</span>
                <span className="text-xs text-slate-500">
                  {video ? `Tối đa ${maxFiles} ảnh và 1 video` : `Tối đa ${maxFiles} ảnh`}
                </span>
              </>
            )}
            <input type="file" accept={video ? 'image/*,video/*' : 'image/*'} multiple onChange={handleFileChange} disabled={uploading} className="hidden" />
          </label>
        )}
      </div>

      {error && <p className="text-xs text-status-danger">{error}</p>}
    </div>
  );
}
