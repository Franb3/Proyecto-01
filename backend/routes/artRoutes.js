import express from "express";
import mongoose from "mongoose";
import Art, { formatArt } from "../models/Art.js";
import { protect, optionalAuth } from "../middleware/auth.js";
import { upload, compressImage } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { createArtSchema, updateArtSchema, listArtQuerySchema } from "../schemas/artSchemas.js";

const router = express.Router();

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
        { $project: { imageData: 0 } }, // sin el binario: pesa y no hace falta en el listado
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
 * GET /api/art/:id/image
 * Devuelve la imagen de una obra (el binario guardado en MongoDB).
 * Es pública. Se cachea por un año en el navegador/CDN porque la URL
 * incluye "?v=<fecha de modificación>", que cambia al reemplazar la imagen.
 */
router.get("/:id/image", async (req, res, next) => {
  try {
    const art = await Art.findById(req.params.id).select("+imageData imageType");
    if (!art || !art.imageData) {
      return res.status(404).json({ message: "Imagen no encontrada" });
    }
    res.set("Content-Type", art.imageType || "image/webp");
    res.set("Cache-Control", "public, max-age=31536000, immutable");
    res.send(art.imageData);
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
 * (upload.single la recibe y compressImage la comprime; se guarda en MongoDB).
 */
router.post("/", protect, upload.single("image"), validate(createArtSchema), compressImage, async (req, res, next) => {
  try {
    const { title } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: "La imagen es requerida" });
    }

    const art = await Art.create({
      title,
      imageData: req.file.buffer,
      imageType: req.file.mimetype,
      owner: req.user._id,
    });

    res.status(201).json(art.toClientJSON(req.user._id));
  } catch (error) {
    next(error);
  }
});

/* *
 * PUT /api/art/:id
 * Edita una obra existente. Solo el dueño puede editarla.
 * La imagen es opcional: si se envía una nueva, reemplaza a la
 * anterior.
 */
router.put("/:id", protect, upload.single("image"), validate(updateArtSchema), compressImage, async (req, res, next) => {
  try {
    const art = await Art.findById(req.params.id);

    if (!art) {
      return res.status(404).json({ message: "Obra no encontrada" });
    }

    if (art.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "No tienes permiso para editar esta obra" });
    }

    const { title } = req.body;
    if (title) art.title = title;

    if (req.file) {
      art.imageData = req.file.buffer;
      art.imageType = req.file.mimetype;
    }

    await art.save();
    res.json(art.toClientJSON(req.user._id));
  } catch (error) {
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
 * Elimina una obra (y con ella su imagen, que vive en el mismo documento).
 * Solo el dueño puede borrarla.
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

    await art.deleteOne();

    res.json({ message: "Obra eliminada correctamente" });
  } catch (error) {
    next(error);
  }
});

export default router;
