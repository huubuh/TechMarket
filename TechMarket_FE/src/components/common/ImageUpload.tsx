'use client';

import { useState } from 'react';
import { UploadCloud, X, Loader2, Image as ImageIcon } from 'lucide-react';
import { fetchApi } from '@/lib/api';

interface UploadedImage {
  url: string;
  publicId: string;
  isPrimary?: boolean;
}

interface ImageUploadProps {
  images: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
  maxFiles?: number;
}

export default function ImageUpload({ images, onChange, maxFiles = 5 }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (images.length + files.length > maxFiles) {
      setError(`Bạn chỉ được tải lên tối đa ${maxFiles} hình ảnh.`);
      return;
    }

    setUploading(true);
    setError(null);

    const newImages = [...images];

    try {
      for (let i = 0; i < files.length; i++) {
        const formData = new FormData();
        formData.append('file', files[i]);
        formData.append('folder', 'listings');

        const token = localStorage.getItem('accessToken');
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api'}/upload/image`, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: formData,
        });

        const json = await res.json();
        if (json.success && json.data) {
          newImages.push({
            url: json.data.url,
            publicId: json.data.publicId,
            isPrimary: newImages.length === 0, // First image is primary by default
          });
        }
      }
      onChange(newImages);
    } catch (err: unknown) {
      setError('Tải ảnh thất bại. Vui lòng kiểm tra lại kích thước/định dạng ảnh.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async (index: number) => {
    const target = images[index];
    const updated = images.filter((_, i) => i !== index);

    // If we removed the primary image, make the first remaining image primary
    if (target.isPrimary && updated.length > 0) {
      updated[0].isPrimary = true;
    }

    onChange(updated);

    // Optionally delete from Cloudinary in background
    if (target.publicId) {
      try {
        const token = localStorage.getItem('accessToken');
        await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api'}/upload/image/${encodeURIComponent(target.publicId)}`, {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
      } catch {
        // Ignore deletion error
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
            <img src={img.url} alt="Uploaded product" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => handleRemove(index)}
              className="absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-900/80 text-slate-300 hover:text-rose-400 backdrop-blur-sm transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPrimary(index)}
              className={`absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded text-[10px] font-bold ${
                img.isPrimary ? 'bg-cyan-500 text-white' : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {img.isPrimary ? 'Ảnh chính' : 'Đặt làm chính'}
            </button>
          </div>
        ))}

        {images.length < maxFiles && (
          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 hover:border-cyan-500 bg-slate-900/50 hover:bg-slate-800/50 aspect-square cursor-pointer transition p-4 text-center">
            {uploading ? (
              <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
            ) : (
              <>
                <UploadCloud className="w-6 h-6 text-slate-400 mb-1" />
                <span className="text-[11px] font-semibold text-slate-300">Tải ảnh lên</span>
                <span className="text-[9px] text-slate-500">Tối đa {maxFiles} ảnh</span>
              </>
            )}
            <input type="file" accept="image/*" multiple onChange={handleFileChange} disabled={uploading} className="hidden" />
          </label>
        )}
      </div>

      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
