import express from "express";
import cors from "cors";
import artRoutes from "./routes/artRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

/* *
 * Arma y devuelve la app de Express ya configurada (middlewares,
 * rutas, manejo de errores), pero SIN conectar a MongoDB ni escuchar
 * un puerto. Eso se separó a propósito en dos archivos:
 *
 * - app.js (este archivo): solo la app, para poder importarla en los
 *   tests (tests/*.test.js) y pegarle con supertest sin depender de
 *   un servidor real corriendo.
 * - server.js: el "bootstrap" real, que valida el entorno, conecta a
 *   Mongo y recién ahí hace app.listen().
 */
export function createApp() {
  const app = express();

  // Detrás del proxy de Vercel, la IP real del visitante llega en el header
  // X-Forwarded-For. Sin esto, el rate limiting vería a todos como la misma IP.
  app.set("trust proxy", 1);

  app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
  app.use(express.json()); // Reemplaza a body-parser (ya viene incluido en Express 4.16+)

  app.get("/api/health", (req, res) => res.json({ status: "ok" }));
  app.use("/api/art", artRoutes);
  app.use("/api/users", userRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
