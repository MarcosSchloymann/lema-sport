const FILENAME = /^img_[a-f0-9]{32}\.webp$/;
const FILE_NAME = /^file_[a-f0-9]{32}\.[a-z0-9]{1,8}$/;

function assertImageFilename(name) {
  if (!FILENAME.test(name)) {
    throw Object.assign(new Error("Nombre de archivo inválido"), { status: 400 });
  }
  return name;
}

function assertStoredFilename(name) {
  if (!FILENAME.test(name) && !FILE_NAME.test(name)) {
    throw Object.assign(new Error("Nombre de archivo inválido"), { status: 400 });
  }
  return name;
}

module.exports = { assertImageFilename, assertStoredFilename };
