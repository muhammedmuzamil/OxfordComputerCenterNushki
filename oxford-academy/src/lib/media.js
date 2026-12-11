const MAX_SOURCE_BYTES = 12 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 180 * 1024;
const MAX_EDGE = 640;
const MAX_PIXELS = 40_000_000;
const SAFE_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

async function hasMatchingRasterSignature(file) {
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const type = String(file.type || "").toLowerCase();
  if (type === "image/jpeg") return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  if (type === "image/png") return [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => header[index] === byte);
  if (type === "image/webp") {
    return String.fromCharCode(...header.slice(0, 4)) === "RIFF"
      && String.fromCharCode(...header.slice(8, 12)) === "WEBP";
  }
  return false;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("The selected image could not be read."));
    reader.readAsDataURL(file);
  });
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("This image format could not be opened. Choose a JPG, PNG, or WebP image."));
    image.src = source;
  });
}

function canvasBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("The image could not be compressed in this browser."));
    }, "image/jpeg", quality);
  });
}

function blobAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("The compressed image could not be saved."));
    reader.readAsDataURL(blob);
  });
}

export async function compressProfileImage(file) {
  if (!file) return "";
  if (!SAFE_IMAGE_TYPES.has(String(file.type || "").toLowerCase())) {
    throw new Error("Choose a JPG, PNG, or WebP image.");
  }
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > MAX_SOURCE_BYTES) {
    throw new Error("Choose an image smaller than 12 MB. It will be resized automatically for the portal.");
  }
  if (!await hasMatchingRasterSignature(file)) {
    throw new Error("The selected file does not match a supported JPG, PNG, or WebP image.");
  }

  const image = await loadImage(await readFileAsDataUrl(file));
  if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > MAX_PIXELS) {
    throw new Error("Choose an image with dimensions below 40 megapixels.");
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("This browser cannot resize the selected image.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  let compressed = await canvasBlob(canvas, 0.72);
  if (compressed.size > MAX_OUTPUT_BYTES) compressed = await canvasBlob(canvas, 0.54);
  if (compressed.size > MAX_OUTPUT_BYTES) {
    throw new Error("This image is still too large after compression. Choose a smaller photo.");
  }
  return blobAsDataUrl(compressed);
}
