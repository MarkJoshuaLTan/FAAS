import type { SketchImageCrop, SketchImageRect } from '../types/faas';

export type ImageCropBounds = SketchImageCrop;

export const SKETCH_VB_W = 960;
export const SKETCH_VB_H = 560;
export const MIN_IMAGE_SIZE = 24;

export const FULL_IMAGE_CROP: SketchImageCrop = { x: 0, y: 0, width: 100, height: 100 };

export function isFullImageCrop(crop?: SketchImageCrop): boolean {
  if (!crop) return true;
  return (
    Math.abs(crop.x) < 0.05 &&
    Math.abs(crop.y) < 0.05 &&
    Math.abs(crop.width - 100) < 0.05 &&
    Math.abs(crop.height - 100) < 0.05
  );
}

export function sanitizeImageCrop(crop: SketchImageCrop): SketchImageCrop {
  const x = Math.max(0, Math.min(99, crop.x));
  const y = Math.max(0, Math.min(99, crop.y));
  const width = Math.max(1, Math.min(100 - x, crop.width));
  const height = Math.max(1, Math.min(100 - y, crop.height));
  return { x, y, width, height };
}

export function fitImageRectToStage(
  naturalWidth: number,
  naturalHeight: number,
  crop: SketchImageCrop = FULL_IMAGE_CROP,
  stageW = SKETCH_VB_W,
  stageH = SKETCH_VB_H
): SketchImageRect {
  const cropW = naturalWidth * (crop.width / 100);
  const cropH = naturalHeight * (crop.height / 100);
  if (!Number.isFinite(cropW) || !Number.isFinite(cropH) || cropW <= 0 || cropH <= 0) {
    return { x: 0, y: 0, width: stageW, height: stageH };
  }
  const ratio = cropW / cropH;
  const stageRatio = stageW / stageH;
  let width = stageW;
  let height = stageH;
  if (ratio > stageRatio) {
    width = stageW;
    height = stageW / ratio;
  } else {
    height = stageH;
    width = stageH * ratio;
  }
  return {
    x: (stageW - width) / 2,
    y: (stageH - height) / 2,
    width,
    height
  };
}

export function clampImageRectToStage(
  rect: SketchImageRect,
  stageW = SKETCH_VB_W,
  stageH = SKETCH_VB_H
): SketchImageRect {
  const width = Math.max(MIN_IMAGE_SIZE, rect.width);
  const height = Math.max(MIN_IMAGE_SIZE, rect.height);
  return {
    x: Math.max(-width + MIN_IMAGE_SIZE, Math.min(stageW - MIN_IMAGE_SIZE, rect.x)),
    y: Math.max(-height + MIN_IMAGE_SIZE, Math.min(stageH - MIN_IMAGE_SIZE, rect.y)),
    width,
    height
  };
}

export function centerImageRectInStage(
  rect: SketchImageRect,
  stageW = SKETCH_VB_W,
  stageH = SKETCH_VB_H
): SketchImageRect {
  return {
    ...rect,
    x: (stageW - rect.width) / 2,
    y: (stageH - rect.height) / 2
  };
}

export function computeFullImageRect(
  visibleRect: SketchImageRect,
  crop: SketchImageCrop = FULL_IMAGE_CROP
): SketchImageRect {
  const safeW = Math.max(1, crop.width);
  const safeH = Math.max(1, crop.height);
  const fullW = visibleRect.width / (safeW / 100);
  const fullH = visibleRect.height / (safeH / 100);
  return {
    x: visibleRect.x - (crop.x / 100) * fullW,
    y: visibleRect.y - (crop.y / 100) * fullH,
    width: fullW,
    height: fullH
  };
}

export function applyCropToImageRect(
  fullRect: SketchImageRect,
  nextCrop: SketchImageCrop,
  stageW = SKETCH_VB_W,
  stageH = SKETCH_VB_H
): SketchImageRect {
  const raw: SketchImageRect = {
    x: fullRect.x + (nextCrop.x / 100) * fullRect.width,
    y: fullRect.y + (nextCrop.y / 100) * fullRect.height,
    width: Math.max(MIN_IMAGE_SIZE, (nextCrop.width / 100) * fullRect.width),
    height: Math.max(MIN_IMAGE_SIZE, (nextCrop.height / 100) * fullRect.height)
  };
  if (raw.width > stageW + 2 || raw.height > stageH + 2) {
    const scale = Math.min(stageW / raw.width, stageH / raw.height);
    const width = raw.width * scale;
    const height = raw.height * scale;
    return {
      x: (stageW - width) / 2,
      y: (stageH - height) / 2,
      width,
      height
    };
  }
  return clampImageRectToStage(raw, stageW, stageH);
}

export function areImageRectsClose(a?: SketchImageRect, b?: SketchImageRect, eps = 0.5): boolean {
  if (!a || !b) return false;
  return (
    Math.abs(a.x - b.x) < eps &&
    Math.abs(a.y - b.y) < eps &&
    Math.abs(a.width - b.width) < eps &&
    Math.abs(a.height - b.height) < eps
  );
}

function readDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('The image could not be read.'));
    reader.readAsDataURL(blob);
  });
}

async function decodeImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  if (!image.naturalWidth || !image.naturalHeight) throw new Error('The image is empty.');
  return image;
}

export async function readSketchImageInfo(file: Blob): Promise<{ src: string; width: number; height: number }> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  const src = await readDataUrl(file);
  const image = await decodeImage(src);
  return { src, width: image.naturalWidth, height: image.naturalHeight };
}

export async function readSketchImage(file: Blob): Promise<string> {
  const { src } = await readSketchImageInfo(file);
  return src;
}

// Crop at the original image resolution, rather than the scaled editor size.
export async function cropSketchImage(src: string, crop: ImageCropBounds): Promise<string> {
  if (![crop.x, crop.y, crop.width, crop.height].every(Number.isFinite) || crop.width <= 0 || crop.height <= 0) {
    throw new Error('Select an area of the image first.');
  }
  const image = await decodeImage(src);
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  const x = Math.max(0, Math.min(width - 1, Math.round(crop.x / 100 * width)));
  const y = Math.max(0, Math.min(height - 1, Math.round(crop.y / 100 * height)));
  const right = Math.max(x + 1, Math.min(width, Math.round((crop.x + crop.width) / 100 * width)));
  const bottom = Math.max(y + 1, Math.min(height, Math.round((crop.y + crop.height) / 100 * height)));
  if (x === 0 && y === 0 && right === width && bottom === height) return src;

  const canvas = document.createElement('canvas');
  canvas.width = right - x;
  canvas.height = bottom - y;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Image cropping is unavailable.');
  context.drawImage(image, x, y, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}
