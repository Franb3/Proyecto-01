import mongoose from "mongoose";
import bcrypt from "bcryptjs";

/* *
 * Esquema de Usuario.
 *
 * Guarda el nombre de usuario, el correo y la contraseña ya hasheada
 * (nunca en texto plano). El campo "username" es el que se usa para
 * mostrar el nombre del autor de cada obra en la galería.
 */
const UserSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "El nombre de usuario es requerido"],
      trim: true,
      minlength: [3, "El nombre de usuario debe tener al menos 3 caracteres"],
    },
    email: {
      type: String,
      required: [true, "El correo electrónico es requerido"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^([a-zA-Z0-9._-]+)@([a-zA-Z0-9._-]+)\.([a-zA-Z]{2,5})$/,
        "Por favor, introduce un correo electrónico válido",
      ],
    },
    password: {
      type: String,
      required: [true, "La contraseña es requerida"],
      minlength: [6, "La contraseña debe tener al menos 6 caracteres"],
      select: false, // Nunca se devuelve por defecto en las consultas
    },
  },
  {
    timestamps: true,
  }
);

/* *
 * Hook que se ejecuta antes de guardar un usuario.
 * Si la contraseña fue modificada (o es nueva), la hashea con bcrypt
 * antes de persistirla en la base de datos.
 */
UserSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

/* *
 * Compara una contraseña en texto plano con el hash guardado.
 * @param {string} enteredPassword - Contraseña escrita por el usuario al iniciar sesión.
 * @returns {Promise<boolean>} true si coinciden.
 */
UserSchema.methods.matchPassword = async function matchPassword(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", UserSchema);

export default User;
