const path = require("path");

const serverRoot = path.resolve(__dirname, "..");
const uploadsDir = path.join(serverRoot, "uploads");
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

module.exports = { serverRoot, uploadsDir, MAX_IMAGE_BYTES };
