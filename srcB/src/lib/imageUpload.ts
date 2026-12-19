import { photoStore, type CompressedImagePayload } from './photoStore';

export interface CompressedPhotoResult {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes?: number;
}

export async function compressImageFile(
  file: File,
  maxEdge = 1280,
  quality = 0.8,
  maxBytes = 250 * 1024
): Promise<CompressedPhotoResult> {
  const payload: CompressedImagePayload = await photoStore.compressImage(file, {
    maxEdge,
    quality,
    maxBytes,
  });
  return {
    blob: payload.blob,
    dataUrl: payload.dataUrl,
    width: payload.width,
    height: payload.height,
    sizeBytes: payload.sizeBytes,
  };
}

/**
 * Spark-compatible photo upload replacement:
 * Compresses client-side via PhotoStore (<= 250 KB, max 1280px JPEG) and returns
 * a deterministic compressed dataUrl (without Firebase Storage).
 */
export async function uploadResizedPhoto(params: {
  file: File;
  storagePath?: string;
  maxBytes?: number;
  onProgress?: (percent: number) => void;
}): Promise<string> {
  const { file, maxBytes, onProgress } = params;
  onProgress?.(20);
  const compressed = await photoStore.compressImage(file, {
    maxEdge: maxBytes && maxBytes <= 80 * 1024 ? 640 : 1280,
    quality: maxBytes && maxBytes <= 80 * 1024 ? 0.72 : 0.8,
    maxBytes: maxBytes ?? 250 * 1024,
  });
  onProgress?.(100);
  return compressed.dataUrl;
}
