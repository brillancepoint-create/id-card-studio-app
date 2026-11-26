/**
 * Browser-based image processing utilities for portraits, signatures, and logos.
 */

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Downscales an image cleanly while preserving transparency (PNG) or compact size.
 */
export async function downscaleImageDataUrl(
  src: string,
  maxDim = 800,
  format: 'image/png' | 'image/jpeg' = 'image/png',
  quality = 0.92
): Promise<string> {
  const img = await loadImageElement(src);
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;

  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas.toDataURL(format, quality);
}

/**
 * Removes light/white paper background from an uploaded Principal Signature photo.
 * Dark ink pixels stay opaque; near-white paper becomes transparent with smooth feathering.
 */
export async function removeWhiteBackgroundFromSignature(
  src: string,
  threshold = 210
): Promise<string> {
  const img = await loadImageElement(src);
  const maxWidth = 720;
  const scale = Math.min(1, maxWidth / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const softBand = 35;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a === 0) continue;

    const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
    const minChannel = Math.min(r, g, b);
    const maxChannel = Math.max(r, g, b);
    const saturation = maxChannel - minChannel;

    // Neutral light paper pixels
    if (luminance >= threshold && saturation < 48) {
      data[i + 3] = 0;
    } else if (luminance >= threshold - softBand && saturation < 55) {
      const ratio = (threshold - luminance) / softBand;
      data[i + 3] = Math.round(a * Math.max(0, Math.min(1, ratio)));
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Auto-trim transparent margins so signature fits cleanly above "Principal's Sign"
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let hasInk = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const alpha = data[(y * w + x) * 4 + 3];
      if (alpha > 15) {
        hasInk = true;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!hasInk) {
    return canvas.toDataURL('image/png');
  }

  const pad = 6;
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(w - cropX, maxX - minX + 1 + pad * 2);
  const cropH = Math.min(h - cropY, maxY - minY + 1 + pad * 2);

  const trimmed = document.createElement('canvas');
  trimmed.width = cropW;
  trimmed.height = cropH;
  const tCtx = trimmed.getContext('2d');
  if (!tCtx) return canvas.toDataURL('image/png');
  tCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

  return trimmed.toDataURL('image/png');
}

/**
 * Stack-based Magic Wand flood-fill eraser for manual background removal fallback.
 */
export function applyMagicWandErase(
  imageData: ImageData,
  startX: number,
  startY: number,
  tolerance = 36
): ImageData {
  const { width, height, data } = imageData;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return imageData;

  const startIdx = (sy * width + sx) * 4;
  const targetR = data[startIdx];
  const targetG = data[startIdx + 1];
  const targetB = data[startIdx + 2];
  const targetA = data[startIdx + 3];

  if (targetA === 0) return imageData;

  const visited = new Uint8Array(width * height);
  const stack: number[] = [sx, sy];
  const tolSq = tolerance * tolerance * 3;

  while (stack.length > 0) {
    const y = stack.pop()!;
    const x = stack.pop()!;
    if (x < 0 || y < 0 || x >= width || y >= height) continue;

    const pIdx = y * width + x;
    if (visited[pIdx]) continue;
    visited[pIdx] = 1;

    const i = pIdx * 4;
    if (data[i + 3] === 0) continue;

    const dr = data[i] - targetR;
    const dg = data[i + 1] - targetG;
    const db = data[i + 2] - targetB;
    const distSq = dr * dr + dg * dg + db * db;

    if (distSq <= tolSq) {
      // Soft feather near boundary
      if (distSq > tolSq * 0.65) {
        data[i + 3] = Math.round(data[i + 3] * 0.35);
      } else {
        data[i + 3] = 0;
      }

      stack.push(x + 1, y);
      stack.push(x - 1, y);
      stack.push(x, y + 1);
      stack.push(x, y - 1);
    }
  }

  return imageData;
}

/**
 * Renders the edited portrait canvas + chosen background color + pan/zoom
 * into a crisp 560x560 portrait image ready for the 24mm circular card slot.
 */
export function renderFinalPortraitDataUrl(
  fgCanvas: HTMLCanvasElement,
  bgColor: string,
  zoom: number,
  offsetX: number,
  offsetY: number,
  outputSize = 560
): string {
  const out = document.createElement('canvas');
  out.width = outputSize;
  out.height = outputSize;
  const ctx = out.getContext('2d');
  if (!ctx) return '';

  // Fill studio background color
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, outputSize, outputSize);

  // Base cover-fit math matching the circular preview viewport (280px logical -> outputSize)
  const ratio = outputSize / 280;
  const baseScale = Math.max(
    outputSize / fgCanvas.width,
    outputSize / fgCanvas.height
  );
  const drawW = fgCanvas.width * baseScale * zoom;
  const drawH = fgCanvas.height * baseScale * zoom;
  const drawX = (outputSize - drawW) / 2 + offsetX * ratio;
  const drawY = (outputSize - drawH) / 2 + offsetY * ratio;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(fgCanvas, drawX, drawY, drawW, drawH);

  // Save as JPEG at 0.92 quality when opaque background is filled (fast & light in localStorage)
  return out.toDataURL('image/jpeg', 0.92);
}
