export interface CompressedImageResult {
  blob: Blob;
  width: number;
  height: number;
}

async function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
    img.src = url;
  });
}

async function renderToWebP(
  img: HTMLImageElement,
  maxDimension: number,
  maxBytes: number,
): Promise<CompressedImageResult> {
  const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.85;
  let blob: Blob | null = null;

  while (quality >= 0.35) {
    blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(
        (b) => {
          resolve(b);
        },
        'image/webp',
        quality,
      );
    });
    if (blob && blob.size <= maxBytes) {
      return { blob, width, height };
    }
    quality -= 0.1;
  }

  if (!blob) {
    throw new Error('Image compression failed');
  }
  return { blob, width, height };
}

export async function compressAvatar(file: File): Promise<CompressedImageResult> {
  const img = await loadImageFromFile(file);
  return renderToWebP(img, 512, 80 * 1024);
}

export async function compressEventPhoto(file: File): Promise<{
  full: CompressedImageResult;
  thumbnail: CompressedImageResult;
}> {
  const img = await loadImageFromFile(file);
  const [full, thumbnail] = await Promise.all([
    renderToWebP(img, 1600, 300 * 1024),
    renderToWebP(img, 400, 80 * 1024),
  ]);
  return { full, thumbnail };
}
