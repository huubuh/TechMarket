export interface UploadResult {
  url: string;
  publicId: string;
}

export interface UploadedImage extends UploadResult {
  isPrimary?: boolean;
}
