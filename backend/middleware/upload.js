import multer from "multer";
import sharp from "sharp";

/* *
 * Solo se aceptan formatos de imagen comunes. Cualquier otro tipo
 * de archivo se rechaza antes de procesarlo.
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
 * Multer deja el archivo en memoria (req.file.buffer). Nunca se escribe
 * a disco: el resultado final se guarda en MongoDB (ver models/Art.js).
 *
 * Límite de 4MB: Vercel rechaza cualquier petición de más de ~4.5MB
 * antes de que llegue al servidor, así que un límite mayor no serviría.
 */
export const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 4 * 1024 * 1024 },
});

/* *
 * Comprime y redimensiona la imagen recién subida con sharp, y reemplaza
 * req.file.buffer por el resultado.
 *
 * - rotate(): respeta la orientación EXIF de las fotos de celular (sharp
 *   borra los metadatos al convertir, y sin esto algunas fotos quedarían
 *   giradas).
 * - Ancho máximo de 1600px y conversión a WEBP calidad 80: buen balance
 *   entre peso y calidad.
 *
 * Debe usarse SIEMPRE después de upload.single("image").
 */
export const compressImage = async (req, res, next) => {
  if (!req.file) return next(); // No hay imagen nueva (ej: PUT sin cambiar la imagen)

  try {
    req.file.buffer = await sharp(req.file.buffer)
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    req.file.mimetype = "image/webp";
    next();
  } catch (error) {
    const err = new Error("No se pudo procesar la imagen. Intenta con otro archivo.");
    err.status = 400;
    next(err);
  }
};
