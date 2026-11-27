import mongoose from "mongoose";

/* *
 * Esquema de una obra de arte subida a la galería.
 *
 * - "imageData" guarda la imagen en sí (binario ya comprimido a WEBP)
 *   directamente en MongoDB. Se hace así porque en Vercel no existe un
 *   disco permanente donde guardar archivos. Como cada imagen se
 *   redimensiona (máx. 1600px) y se comprime antes de guardarse, pesa
 *   unos pocos cientos de KB, y caben muchas en los 512MB del plan
 *   gratuito de Atlas (M0).
 *   Tiene select:false: las consultas normales NO la traen (si no, el
 *   listado de la galería arrastraría todas las imágenes en el JSON).
 *   Solo se lee a propósito en GET /api/art/:id/image.
 * - "owner" referencia al usuario que subió la obra, para poder
 *   restringir quién puede editarla o borrarla.
 * - "likedBy" guarda el id de cada usuario que le dio "me gusta".
 *   Se usa un array de referencias (no un simple contador) para que
 *   cualquier usuario solo pueda dar like una vez, y para poder saber
 *   si el usuario actual ya le dio like o no.
 */
const ArtSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "El título es requerido"],
      trim: true,
      maxlength: [100, "El título no puede superar los 100 caracteres"],
    },
    imageData: {
      type: Buffer,
      required: [true, "La imagen es requerida"],
      select: false,
    },
    imageType: {
      type: String,
      default: "image/webp",
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    likedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
  }
);

/* *
 * URL pública de la imagen de una obra. El parámetro "v" (fecha de la
 * última modificación) sirve para que el navegador no use una copia en
 * caché vieja cuando se reemplaza la imagen al editar la obra.
 */
const buildImageUrl = (id, updatedAt) =>
  `/api/art/${id}/image?v=${new Date(updatedAt).getTime()}`;

/* *
 * Convierte el documento a JSON agregando:
 * - "imageUrl": la ruta desde la que el frontend carga la imagen.
 * - "likesCount": cantidad total de "me gusta".
 * - "likedByMe": si el usuario que hace la consulta ya le dio like
 *   (solo se puede calcular si se le pasa un userId; en rutas
 *   públicas sin sesión queda en false).
 *
 * @param {string} [currentUserId] - id del usuario logueado, si lo hay
 */
ArtSchema.methods.toClientJSON = function toClientJSON(currentUserId) {
  const obj = this.toObject();
  obj.imageUrl = buildImageUrl(this._id, this.updatedAt);
  obj.likesCount = this.likedBy.length;
  obj.likedByMe = currentUserId
    ? this.likedBy.some((id) => id.toString() === currentUserId.toString())
    : false;
  delete obj.likedBy; // No hace falta exponer la lista completa de ids al cliente
  delete obj.imageData; // Nunca se manda el binario dentro del JSON
  return obj;
};

const Art = mongoose.model("Art", ArtSchema);

/* *
 * Igual que el método de instancia toClientJSON, pero para objetos
 * planos (por ejemplo, los que devuelve Art.aggregate(), que no son
 * documentos de Mongoose y por lo tanto no tienen ese método).
 * Se usa en la ruta de listado paginado, que necesita aggregate()
 * para poder ordenar por cantidad de likes.
 *
 * @param {object} plainArt - objeto plano con los campos de Art
 * @param {string} [currentUserId]
 */
export const formatArt = (plainArt, currentUserId) => {
  const likedBy = plainArt.likedBy || [];
  return {
    ...plainArt,
    imageUrl: buildImageUrl(plainArt._id, plainArt.updatedAt),
    likesCount: likedBy.length,
    likedByMe: currentUserId
      ? likedBy.some((id) => id.toString() === currentUserId.toString())
      : false,
    likedBy: undefined,
    imageData: undefined,
  };
};

export default Art;
