import { apiRequest } from '@/services/axiosClient';
import type { UploadResult } from './types';

export const uploadApi = {
  uploadImage: (file: File, folder: string) => {
    const data = new FormData();
    data.append('file', file);
    data.append('folder', folder);
    return apiRequest<UploadResult>({
      url: '/upload/image',
      method: 'POST',
      data,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  deleteImage: (publicId: string) =>
    apiRequest<void>({
      url: `/upload/image/${encodeURIComponent(publicId)}`,
      method: 'DELETE',
    }),
};
