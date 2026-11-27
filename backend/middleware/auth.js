import jwt from "jsonwebtoken";
import User from "../models/User.js";

/* *
 * Middleware que exige un usuario logueado.
 *
 * Lee el token JWT del header "Authorization: Bearer <token>",
 * lo verifica y, si es válido, agrega el usuario encontrado en
 * "req.user" para que las rutas siguientes puedan usarlo
 * (por ejemplo, para saber quién es el dueño de una obra).
 *
 * Si el token falta, expiró o es inválido, corta la petición con 401.
 */
export const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No autorizado: falta el token" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ message: "No autorizado: el usuario ya no existe" });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: "No autorizado: token inválido o expirado" });
  }
};

/* *
 * Middleware para rutas públicas que igual quieren saber "quién pregunta"
 * cuando hay sesión, por ejemplo para calcular "likedByMe" en la galería.
 *
 * A diferencia de "protect", nunca corta la petición: si no hay token,
 * o es inválido, simplemente sigue con "req.user" en null.
 */
export const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    req.user = null;
    return next();
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.userId);
  } catch (error) {
    req.user = null;
  }

  next();
};
