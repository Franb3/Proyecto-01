import mongoose from "mongoose";

/* *
 * Esquema de una obra de arte subida a la galería.
 *
 * - "image" guarda solo el NOMBRE del archivo (no la imagen en sí).
 *   El archivo real vive en /backend/uploads y se sirve como estático
 *   desde Express. Esto evita guardar binarios pesados en Mongo,
 *   algo importante porque el tier gratuito (M0) tiene solo 512MB.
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
    image: {
      type: String,
      required: [true, "La imagen es requerida"],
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
 * Convierte el documento a JSON agregando:
 * - "imageUrl": la ruta pública completa desde la que el frontend
 *   puede cargar la imagen.
 * - "likesCount": cantidad total de "me gusta".
 * - "likedByMe": si el usuario que hace la consulta ya le dio like
 *   (solo se puede calcular si se le pasa un userId; en rutas
 *   públicas sin sesión queda en false).
 *
 * @param {string} [currentUserId] - id del usuario logueado, si lo hay
 */
ArtSchema.methods.toClientJSON = function toClientJSON(currentUserId) {
  const obj = this.toObject();
  obj.imageUrl = `/uploads/${this.image}`;
  obj.likesCount = this.likedBy.length;
  obj.likedByMe = currentUserId
    ? this.likedBy.some((id) => id.toString() === currentUserId.toString())
    : false;
  delete obj.likedBy; // No hace falta exponer la lista completa de ids al cliente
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
    imageUrl: `/uploads/${plainArt.image}`,
    likesCount: likedBy.length,
    likedByMe: currentUserId
      ? likedBy.some((id) => id.toString() === currentUserId.toString())
      : false,
    likedBy: undefined,
  };
};

export default Art;
