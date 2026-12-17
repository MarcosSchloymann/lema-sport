const { v2: cloudinary } = require("cloudinary");

let configured = false;

function isCloudinaryEnabled() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
}

function cloudinaryFolder() {
  return (process.env.CLOUDINARY_FOLDER || "lemasport").replace(/^\/+|\/+$/g, "");
}

function ensureCloudinary() {
  if (!isCloudinaryEnabled() || configured) return;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  configured = true;
}

function publicIdFromFilename(filename) {
  const id = filename.replace(/\.webp$/i, "");
  return `${cloudinaryFolder()}/${id}`;
}

function mediaBaseUrl() {
  if (!isCloudinaryEnabled()) return "";
  const cloud = process.env.CLOUDINARY_CLOUD_NAME.trim();
  return `https://res.cloudinary.com/${cloud}/image/upload/f_auto,q_auto/${cloudinaryFolder()}`;
}

function storedFilename(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  let name = raw.replace(/^\/uploads\//, "");
  if (/^https?:\/\//i.test(raw)) {
    const last = raw.split("/").pop() || "";
    name = last.split("?")[0];
  }
  if (/^img_[a-f0-9]{32}$/i.test(name)) return `${name}.webp`;
  return name;
}

function absoluteMediaUrl(filename, origin = "") {
  if (!filename) return "";
  if (isCloudinaryEnabled() && /^img_[a-f0-9]{32}\.webp$/i.test(filename)) {
    const id = filename.replace(/\.webp$/i, "");
    return `${mediaBaseUrl()}/${id}`;
  }
  const base = String(origin || "").replace(/\/$/, "");
  return base ? `${base}/uploads/${filename}` : `/uploads/${filename}`;
}

function publicFileUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw) && !isCloudinaryEnabled()) return raw;
  const filename = storedFilename(raw);
  if (!filename) return raw.startsWith("/") ? raw : "";
  return absoluteMediaUrl(filename);
}

async function uploadImageBuffer(buffer, filename) {
  ensureCloudinary();
  const publicId = publicIdFromFilename(filename);
  await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: "image",
        format: "webp",
        overwrite: true,
        invalidate: true,
      },
      (error) => {
        if (error) reject(error);
        else resolve();
      }
    );
    stream.end(buffer);
  });
}

async function destroyCloudinaryImage(filename) {
  if (!isCloudinaryEnabled()) return;
  ensureCloudinary();
  try {
    await cloudinary.uploader.destroy(publicIdFromFilename(filename), { resource_type: "image" });
  } catch {
    /* Si ya no existe en Cloudinary, seguimos. */
  }
}

module.exports = {
  isCloudinaryEnabled,
  mediaBaseUrl,
  storedFilename,
  absoluteMediaUrl,
  publicFileUrl,
  uploadImageBuffer,
  destroyCloudinaryImage,
};
