import rateLimit from "express-rate-limit";

/* *
 * Limita los intentos de login/registro para dificultar ataques de
 * fuerza bruta o de creación masiva de cuentas. Es una protección
 * básica pero estándar, y no cuesta nada (no depende de ningún
 * servicio externo de pago).
 *
 * 20 intentos cada 15 minutos por IP es generoso para uso normal
 * (incluye errores de tipeo) pero corta un ataque automatizado.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true, // Headers RateLimit-* en la respuesta
  legacyHeaders: false,
  message: { message: "Demasiados intentos. Espera unos minutos y vuelve a intentar." },
});
