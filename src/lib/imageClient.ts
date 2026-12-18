"use client";

/**
 * Browser-side image preparation: HEIC to JPEG, then shrink so uploads are fast on a phone connection.
 * Pictures are scaled to at most 1800 pixels on the long side and saved as JPEG under about 1.6 MB.
 */

const MAX_SIDE = 1800;
const MAX_BYTES = 1_600_000;

function isHeic(file: File) {
  return /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
}

async function decode(blob: Blob): Promise<{ draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; width: number; height: number }> {
  try {
    const bmp = await createImageBitmap(blob);
    return { width: bmp.width, height: bmp.height, draw: (ctx, w, h) => ctx.drawImage(bmp, 0, 0, w, h) };
  } catch {
    const url = URL.createObjectURL(blob);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("decode"));
      i.src = url;
    });
    return { width: img.naturalWidth, height: img.naturalHeight, draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h) };
  }
}

export async function prepareImage(file: File): Promise<Blob> {
  let blob: Blob = file;
  if (isHeic(file)) {
    const heic2any = (await import("heic2any")).default;
    const out = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.9 });
    blob = Array.isArray(out) ? out[0] : out;
  }
  const src = await decode(blob);
  const scale = Math.min(1, MAX_SIDE / Math.max(src.width, src.height));
  const w = Math.round(src.width * scale);
  const h = Math.round(src.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  src.draw(ctx, w, h);

  let quality = 0.85;
  for (;;) {
    const out: Blob = await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", quality));
    if (out.size <= MAX_BYTES || quality <= 0.5) return out;
    quality -= 0.1;
  }
}
