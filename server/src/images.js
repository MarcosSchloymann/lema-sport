const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");
const { uploadsDir, MAX_IMAGE_BYTES } = require("./constants");
const { assertImageFilename, assertStoredFilename } = require("./sanitize");
const {
  destroyCloudinaryImage,
  isCloudinaryEnabled,
  storedFilename,
  uploadImageBuffer,
} = require("./media");

const LIMITS = {
  product: 1400,
  hero: 1920,
  banner: 1600,
  logo: 800,
  icon: 256,
  club: 400,
};

function detectImage(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpeg";
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return "png";
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "webp";
  const gif = buffer.toString("ascii", 0, 6);
  if (gif === "GIF87a" || gif === "GIF89a") return "gif";
  return null;
}

async function persistImage(filename, output) {
  if (isCloudinaryEnabled()) {
    await uploadImageBuffer(output, filename);
    return;
  }
  await fs.promises.mkdir(uploadsDir, { recursive: true });
  await fs.promises.writeFile(path.join(uploadsDir, filename), output);
}

async function saveOptimizedImage(buffer, kind) {
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw Object.assign(new Error("La imagen supera los 5 MB"), { status: 400 });
  }
  if (!detectImage(buffer)) {
    throw Object.assign(new Error("Formato no permitido. Usá JPG, PNG, WEBP o GIF"), { status: 400 });
  }

  const width = LIMITS[kind] || LIMITS.product;
  let quality = 80;
  let output;
  try {
    output = await sharp(buffer)
      .rotate()
      .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();

    while (output.length > 300 * 1024 && quality > 52) {
      quality -= 8;
      output = await sharp(buffer)
        .rotate()
        .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
        .webp({ quality })
        .toBuffer();
    }
  } catch {
    throw Object.assign(new Error("No se pudo procesar la imagen"), { status: 400 });
  }

  const filename = `img_${crypto.randomBytes(16).toString("hex")}.webp`;
  await persistImage(filename, output);
  return filename;
}

async function saveDownloadFile(buffer, originalName) {
  const ext = path.extname(originalName || "").toLowerCase().replace(".", "");
  const allowed = ["pdf", "xlsx", "xls", "csv", "docx", "zip", "png", "jpg", "jpeg", "webp"];
  const safe = allowed.includes(ext) ? ext : "bin";
  const filename = `file_${crypto.randomBytes(16).toString("hex")}.${safe}`;
  await fs.promises.mkdir(uploadsDir, { recursive: true });
  await fs.promises.writeFile(path.join(uploadsDir, filename), buffer);
  return filename;
}

async function removeUpload(value) {
  const filename = storedFilename(value);
  if (!filename) return;
  try {
    assertStoredFilename(filename);
  } catch {
    return;
  }
  if (isCloudinaryEnabled() && /^img_/.test(filename)) {
    await destroyCloudinaryImage(filename);
    return;
  }
  const target = path.join(uploadsDir, filename);
  await fs.promises.unlink(target).catch(() => undefined);
}

module.exports = {
  detectImage,
  saveOptimizedImage,
  saveDownloadFile,
  removeUpload,
  assertImageFilename,
};
