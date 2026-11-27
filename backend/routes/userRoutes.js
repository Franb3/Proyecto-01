import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { validate } from "../middleware/validate.js";
import { authRateLimiter } from "../middleware/rateLimiter.js";
import { registerSchema, loginSchema } from "../schemas/userSchemas.js";

const router = express.Router();

/* *
 * Genera un token JWT para un usuario, válido por 7 días.
 * @param {string} userId
 * @returns {string} token firmado
 */
const generateToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

/* *
 * POST /api/users/register
 * Crea un nuevo usuario. La contraseña se hashea automáticamente
 * gracias al hook "pre save" definido en el modelo User.
 *
 * Lleva authRateLimiter para evitar que un script cree cuentas en
 * masa, y validate(registerSchema) para no depender de chequeos
 * manuales de "¿vino el campo?".
 */
router.post("/register", authRateLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Ese correo ya está registrado" });
    }

    const user = await User.create({ username, email, password });

    res.status(201).json({
      message: "Usuario registrado exitosamente",
      token: generateToken(user._id),
      user: { id: user._id, username: user.username, email: user.email },
    });
  } catch (error) {
    next(error); // Lo captura errorHandler.js (por ejemplo, errores de validación)
  }
});

/* *
 * POST /api/users/login
 * Verifica credenciales y devuelve un token JWT si son correctas.
 * Lleva authRateLimiter para dificultar ataques de fuerza bruta.
 */
router.post("/login", authRateLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // select("+password") porque en el modelo el password tiene select:false
    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Correo o contraseña incorrectos" });
    }

    res.json({
      message: "Inicio de sesión exitoso",
      token: generateToken(user._id),
      user: { id: user._id, username: user.username, email: user.email },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
