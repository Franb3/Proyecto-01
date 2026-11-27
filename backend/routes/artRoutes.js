import express from "express";
import mongoose from "mongoose";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import Art, { formatArt } from "../models/Art.js";
import { protect, optionalAuth } from "../middleware/auth.js";
import { upload, compressImage } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { createArtSchema, updateArtSchema, listArtQuerySchema } from "../schemas/artSchemas.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, "..", "uploads");

const router = express.Router();

/* *
 * Borra un archivo de imagen del disco de forma segura.
 * No lanza error si el archivo ya no existe (por ejemplo, si se
 * borró manualmente), solo lo registra en consola.
 * @param {string} filename - nombre del archivo dentro de /uploads
 */
const deleteImageFile = (filename) => {
  if (!filename) return;
  const filePath = path.join(uploadsDir, filename);
  fs.unlink(filePath, (err) => {
    if (err && err.code !== "ENOENT") {
      console.error(`No se pudo borrar la imagen ${filename}:`, err.message);
    }
  });
};

/* *
 * GET /api/art
 * Lista las obras con paginación, búsqueda por título, orden y
 * filtro opcional por dueño (para la vista "Mis obras"). Es pública:
 * cualquier visitante puede ver la galería sin haber iniciado sesión.
 *
 * Query params (todos opcionales):
 *   page    - número de página, empieza en 1 (default 1)
 *   limit   - obras por página, máx 48 (default 12)
 *   search  - texto a buscar en el título (case-insensitive)
 *   sort    - "recent" (default) o "likes"
 *   owner   - id de usuario, para traer solo sus obras
 */
router.get("/", optionalAuth, validate(listArtQuerySchema, "query"), async (req, res, next) => {
  try {
    const { page, limit, search, sort, owner } = req.query;

    const filter = {};
    if (search) {
      // Escapa caracteres especiales de regex para que una búsqueda
      // como "c++" no rompa la consulta.
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.title = { $regex: escaped, $options: "i" };
    }
    if (owner) {
      filter.owner = new mongoose.Types.ObjectId(owner);
    }

    // "likes" ordena por cantidad de likedBy usando un campo calculado,
    // ya que no se guarda un contador aparte (la fuente de verdad es
    // el array likedBy, así se evita que se desincronicen).
    const sortStage =
      sort === "likes"
        ? [{ $addFields: { likesCount: { $size: "$likedBy" } } }, { $sort: { likesCount: -1, createdAt: -1 } }]
        : [{ $sort: { createdAt: -1 } }];

    const [items, total] = await Promise.all([
      Art.aggregate([
        { $match: filter },
        ...sortStage,
        { $skip: (page - 1) * limit },
        { $limit: limit },
      ]).then((docs) => Art.populate(docs, { path: "owner", select: "username" })),
      Art.countDocuments(filter),
    ]);

    res.json({
      items: items.map((doc) => formatArt(doc, req.user?._id)),
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    next(error);
  }
});

/* *
 * GET /api/art/:id
 * Obtiene una sola obra por id.
 */
router.get("/:id", optionalAuth, async (req, res, next) => {
  try {
    const art = await Art.findById(req.params.id).populate("owner", "username");
    if (!art) {
      return res.status(404).json({ message: "Obra no encontrada" });
    }
    res.json(art.toClientJSON(req.user?._id));
  } catch (error) {
    next(error);
  }
});

/* *
 * POST /api/art
 * Crea una obra nueva. Requiere estar logueado (protect) y enviar
 * la imagen como multipart/form-data en el campo "image"
 * (upload.single se encarga de guardarla en /uploads).
 */
router.post("/", protect, upload.single("image"), validate(createArtSchema), compressImage, async (req, res, next) => {
  try {
    const { title } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: "La imagen es requerida" });
    }

    const art = await Art.create({
      title,
      image: req.file.filename,
      owner: req.user._id,
    });

    res.status(201).json(art.toClientJSON(req.user._id));
  } catch (error) {
    if (req.file) deleteImageFile(req.file.filename);
    next(error);
  }
});

/* *
 * PUT /api/art/:id
 * Edita una obra existente. Solo el dueño puede editarla.
 * La imagen es opcional: si se envía una nueva, reemplaza a la
 * anterior (y se borra el archivo viejo del disco).
 */
router.put("/:id", protect, upload.single("image"), validate(updateArtSchema), compressImage, async (req, res, next) => {
  try {
    const art = await Art.findById(req.params.id);

    if (!art) {
      if (req.file) deleteImageFile(req.file.filename);
      return res.status(404).json({ message: "Obra no encontrada" });
    }

    if (art.owner.toString() !== req.user._id.toString()) {
      if (req.file) deleteImageFile(req.file.filename);
      return res.status(403).json({ message: "No tienes permiso para editar esta obra" });
    }

    const { title } = req.body;
    if (title) art.title = title;

    if (req.file) {
      const oldImage = art.image;
      art.image = req.file.filename;
      deleteImageFile(oldImage);
    }

    await art.save();
    res.json(art.toClientJSON(req.user._id));
  } catch (error) {
    if (req.file) deleteImageFile(req.file.filename);
    next(error);
  }
});

/* *
 * PUT /api/art/:id/like
 * Alterna (toggle) el "me gusta" del usuario logueado sobre una obra:
 * si ya le había dado like, se lo quita; si no, se lo agrega.
 * Cualquier usuario logueado puede dar like a obras de otros usuarios
 * (incluida la propia, no hay restricción de dueño aquí).
 */
router.put("/:id/like", protect, async (req, res, next) => {
  try {
    const art = await Art.findById(req.params.id);

    if (!art) {
      return res.status(404).json({ message: "Obra no encontrada" });
    }

    const userId = req.user._id.toString();
    const alreadyLiked = art.likedBy.some((id) => id.toString() === userId);

    if (alreadyLiked) {
      art.likedBy = art.likedBy.filter((id) => id.toString() !== userId);
    } else {
      art.likedBy.push(req.user._id);
    }

    await art.save();
    res.json(art.toClientJSON(req.user._id));
  } catch (error) {
    next(error);
  }
});

/* *
 * DELETE /api/art/:id
 * Elimina una obra. Solo el dueño puede borrarla. También borra
 * la imagen asociada del disco para no dejar archivos huérfanos.
 */
router.delete("/:id", protect, async (req, res, next) => {
  try {
    const art = await Art.findById(req.params.id);

    if (!art) {
      return res.status(404).json({ message: "Obra no encontrada" });
    }

    if (art.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "No tienes permiso para eliminar esta obra" });
    }

    deleteImageFile(art.image);
    await art.deleteOne();

    res.json({ message: "Obra eliminada correctamente" });
  } catch (error) {
    next(error);
  }
});

export default router;
