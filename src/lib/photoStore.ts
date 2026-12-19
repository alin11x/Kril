import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import type { ListingPhotoRecord } from '../types';

export const MAX_LISTING_PHOTOS = 5;
export const MAX_FULL_PHOTO_BYTES = 250 * 1024; // 250 KB
export const MAX_THUMB_BYTES = 40 * 1024; // 40 KB
export const MAX_SELFIE_BYTES = 60 * 1024; // 60 KB

export interface CompressedImagePayload {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
}

export interface UploadListingPhotoResult {
  photoId: string;
  dataUrl: string;
  coverThumbDataUrl?: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export interface PhotoStore {
  compressImage(
    file: File,
    options: { maxEdge: number; quality: number; maxBytes: number }
  ): Promise<CompressedImagePayload>;
  compressForFullPhoto(file: File): Promise<CompressedImagePayload>;
  compressForThumbnail(file: File): Promise<CompressedImagePayload>;
  compressForSelfie(file: File): Promise<CompressedImagePayload>;
  uploadListingPhoto(params: {
    equipmentId: string;
    file: File;
    order: number;
    ownerUid: string;
    onProgress?: (percent: number) => void;
  }): Promise<UploadListingPhotoResult>;
  loadListingPhotos(equipmentId: string): Promise<ListingPhotoRecord[]>;
  deleteListingPhoto(equipmentId: string, photoId: string): Promise<void>;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('IMAGE_READ_FAILED'));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('IMAGE_DECODE_FAILED'));
    img.src = src;
  });
}

function renderToDataUrl(
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
  quality: number
): Promise<{ blob: Blob; dataUrl: string; mimeType: string }> {
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('CANVAS_CONTEXT_UNAVAILABLE');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const mimeType = 'image/jpeg';
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('IMAGE_COMPRESS_FAILED'));
          return;
        }
        const dataUrl = canvas.toDataURL(mimeType, quality);
        resolve({ blob, dataUrl, mimeType });
      },
      mimeType,
      quality
    );
  });
}

export class FirestorePhotoStore implements PhotoStore {
  async compressImage(
    file: File,
    options: { maxEdge: number; quality: number; maxBytes: number }
  ): Promise<CompressedImagePayload> {
    if (typeof document === 'undefined' || typeof URL === 'undefined') {
      const dataUrl = await readFileAsDataUrl(file);
      return {
        blob: file,
        dataUrl,
        width: 1280,
        height: 960,
        sizeBytes: file.size,
        mimeType: file.type || 'image/jpeg',
      };
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadHtmlImage(objectUrl);
      const origW = img.naturalWidth || img.width || 1280;
      const origH = img.naturalHeight || img.height || 960;
      const longest = Math.max(origW, origH);

      let edgeCap = options.maxEdge;
      let quality = options.quality;
      let lastResult: {
        blob: Blob;
        dataUrl: string;
        mimeType: string;
        width: number;
        height: number;
        sizeBytes: number;
      } | null = null;

      for (let attempt = 0; attempt < 5; attempt++) {
        const scale = longest > edgeCap ? edgeCap / longest : 1;
        const targetW = Math.max(1, Math.round(origW * scale));
        const targetH = Math.max(1, Math.round(origH * scale));
        const rendered = await renderToDataUrl(img, targetW, targetH, quality);
        const sizeBytes = Math.max(
          rendered.blob.size,
          estimateDataUrlBytes(rendered.dataUrl)
        );
        lastResult = {
          ...rendered,
          width: targetW,
          height: targetH,
          sizeBytes,
        };
        if (sizeBytes <= options.maxBytes) {
          return lastResult;
        }
        quality = Math.max(0.45, quality - 0.12);
        edgeCap = Math.max(320, Math.round(edgeCap * 0.8));
      }

      if (lastResult) {
        return lastResult;
      }
      throw new Error('IMAGE_COMPRESS_FAILED');
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  compressForFullPhoto(file: File): Promise<CompressedImagePayload> {
    return this.compressImage(file, {
      maxEdge: 1280,
      quality: 0.8,
      maxBytes: MAX_FULL_PHOTO_BYTES,
    });
  }

  compressForThumbnail(file: File): Promise<CompressedImagePayload> {
    return this.compressImage(file, {
      maxEdge: 480,
      quality: 0.72,
      maxBytes: MAX_THUMB_BYTES,
    });
  }

  compressForSelfie(file: File): Promise<CompressedImagePayload> {
    return this.compressImage(file, {
      maxEdge: 640,
      quality: 0.72,
      maxBytes: MAX_SELFIE_BYTES,
    });
  }

  async uploadListingPhoto(params: {
    equipmentId: string;
    file: File;
    order: number;
    ownerUid: string;
    onProgress?: (percent: number) => void;
  }): Promise<UploadListingPhotoResult> {
    const safeOrder = Math.max(
      0,
      Math.min(MAX_LISTING_PHOTOS - 1, Math.round(params.order))
    );
    params.onProgress?.(15);

    const full = await this.compressForFullPhoto(params.file);
    params.onProgress?.(55);

    let coverThumbDataUrl: string | undefined;
    if (safeOrder === 0) {
      const thumb = await this.compressForThumbnail(params.file);
      coverThumbDataUrl = thumb.dataUrl;
    }
    params.onProgress?.(75);

    const photoId = `photo_${safeOrder}_${Date.now()}`;
    if (db && isFirebaseConfigured && params.equipmentId && !params.equipmentId.startsWith('local-')) {
      const photoRef = doc(db, 'equipment', params.equipmentId, 'photos', photoId);
      await setDoc(photoRef, {
        equipmentId: params.equipmentId,
        dataUrl: full.dataUrl,
        width: full.width,
        height: full.height,
        sizeBytes: full.sizeBytes,
        order: safeOrder,
        createdBy: params.ownerUid,
        createdAt: serverTimestamp(),
      });
    }

    params.onProgress?.(100);
    return {
      photoId,
      dataUrl: full.dataUrl,
      coverThumbDataUrl,
      width: full.width,
      height: full.height,
      sizeBytes: full.sizeBytes,
    };
  }

  async loadListingPhotos(equipmentId: string): Promise<ListingPhotoRecord[]> {
    if (!db || !isFirebaseConfigured || !equipmentId) {
      return [];
    }
    const q = query(
      collection(db, 'equipment', equipmentId, 'photos'),
      orderBy('order', 'asc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        equipmentId: String(data.equipmentId ?? equipmentId),
        dataUrl: String(data.dataUrl ?? ''),
        width: Number(data.width ?? 0),
        height: Number(data.height ?? 0),
        sizeBytes: Number(data.sizeBytes ?? 0),
        order: Number(data.order ?? 0),
        createdBy: String(data.createdBy ?? ''),
        createdAt:
          typeof data.createdAt === 'string'
            ? data.createdAt
            : new Date().toISOString(),
      };
    });
  }

  async deleteListingPhoto(equipmentId: string, photoId: string): Promise<void> {
    if (!db || !isFirebaseConfigured || !equipmentId || !photoId) return;
    await deleteDoc(doc(db, 'equipment', equipmentId, 'photos', photoId));
  }
}

export const photoStore: PhotoStore = new FirestorePhotoStore();
