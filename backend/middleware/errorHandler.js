import multer from "multer";

/* *
 * Middleware de errores centralizado. Se coloca al final de todas las
 * rutas en server.js. Traduce errores conocidos (Multer, Mongoose)
 * a respuestas JSON claras, en vez de exponer el error crudo o
 * tumbar el servidor.
 */
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  console.error(err);

  // Imagen más grande que el límite de subida
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: "La imagen supera el tamaño máximo de 4MB." });
  }

  // Errores de Multer (archivo muy grande, tipo no permitido, etc.)
  if (err instanceof multer.MulterError || err.message?.includes("Formato no soportado")) {
    return res.status(400).json({ message: err.message });
  }

  // Errores de validación de Mongoose (campos requeridos, formatos, etc.)
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(". ") });
  }

  // Id de Mongo con formato inválido
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Id inválido" });
  }

  res.status(err.status || 500).json({ message: err.message || "Error interno del servidor" });
};

/* *
 * Middleware para rutas que no existen (404).
 */
export const notFound = (req, res) => {
  res.status(404).json({ message: `Ruta no encontrada: ${req.originalUrl}` });
};
