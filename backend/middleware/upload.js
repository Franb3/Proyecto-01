import multer from "multer";
import sharp from "sharp";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Carpeta donde se guardan físicamente las imágenes subidas.
const uploadsDir = path.join(__dirname, "..", "uploads");

// Por si la carpeta no existe (por ejemplo, en un despliegue nuevo),
// la creamos para que no falle al intentar escribir en ella.
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

/* *
 * Solo se aceptan formatos de imagen comunes. Cualquier otro tipo
 * de archivo se rechaza antes de llegar a tocar el disco.
 */
const allowedMimeTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];

const fileFilter = (req, file, cb) => {
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Formato no soportado. Usa JPG, PNG, GIF o WEBP."));
  }
};

/* *
 * Multer guarda el archivo en memoria (no en disco todavía) para que
 * el middleware "compressImage" de abajo pueda procesarlo con sharp
 * antes de escribirlo. El límite es más alto que el peso final que
 * va a ocupar en disco, porque la compresión reduce bastante el
 * tamaño (sobre todo en fotos de cámara/celular sin optimizar).
 */
export const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB de entrada como máximo
});

/* *
 * Comprime y redimensiona la imagen recién subida con sharp, y recién
 * ahí la escribe en /uploads. Importante para un plan gratuito: menos
 * peso en disco (Render free tier) y cargas más rápidas en el sitio.
 *
 * - Redimensiona a un ancho máximo de 1600px (no hace falta más para
 *   mostrarla en la galería o el lightbox).
 * - Convierte todo a WEBP con calidad 80: buen balance tamaño/calidad
 *   y es el formato más liviano soportado por todos los navegadores
 *   modernos.
 *
 * Debe usarse SIEMPRE después de upload.single("image"):
 *   router.post("/", protect, upload.single("image"), compressImage, handler)
 */
export const compressImage = async (req, res, next) => {
  if (!req.file) return next(); // No hay imagen nueva (ej: PUT sin cambiar la imagen)

  try {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const filename = `${uniqueSuffix}.webp`;
    const outputPath = path.join(uploadsDir, filename);

    await sharp(req.file.buffer)
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(outputPath);
    req.file.filename = filename;
    next();
  } catch (error) {
    const err = new Error("No se pudo procesar la imagen. Intenta con otro archivo.");
    err.status = 400;
    next(err);
  }
};
