import { z } from "zod";

/* *
 * Body de POST /api/art. La imagen (req.file) la valida Multer aparte;
 * acá solo se valida el título, que llega como texto dentro del
 * multipart/form-data.
 */
export const createArtSchema = z.object({
  title: z
    .string({ required_error: "El título es requerido" })
    .trim()
    .min(1, "El título es requerido")
    .max(100, "El título no puede superar los 100 caracteres"),
});

/* *
 * Body de PUT /api/art/:id. El título es opcional (se puede editar
 * solo la imagen), pero si viene, se valida igual que al crear.
 */
export const updateArtSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "El título no puede quedar vacío")
    .max(100, "El título no puede superar los 100 caracteres")
    .optional(),
});

/* *
 * Query string de GET /api/art: paginación, búsqueda y orden.
 * Todo opcional, con valores por defecto razonables.
 */
export const listArtQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
  search: z.string().trim().max(100).optional().default(""),
  sort: z.enum(["recent", "likes"]).default("recent"),
  owner: z
    .string()
    .trim()
    .regex(/^[0-9a-fA-F]{24}$/, "Id de usuario inválido")
    .optional(),
});
