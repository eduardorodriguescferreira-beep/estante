// Reduz as fotos no próprio celular antes de enviar (mais rápido e barato).

async function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    // a imagem já foi decodificada; podemos liberar a URL
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/** Redimensiona para caber em maxSide pixels e devolve um data URL JPEG. */
export async function resizeToDataUrl(file: Blob, maxSide: number, quality: number): Promise<string> {
  const img = await loadImage(file);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Seu navegador não conseguiu processar a imagem.");
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", quality);
}

/** Versão para a IA ler (boa resolução para letras pequenas da contracapa). */
export const forReading = (file: Blob) => resizeToDataUrl(file, 1568, 0.85);

/** Miniatura da capa que fica guardada no catálogo. */
export const forThumbnail = (file: Blob) => resizeToDataUrl(file, 360, 0.72);
