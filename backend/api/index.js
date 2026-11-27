/* global process */
import mongoose from "mongoose";
import { createApp } from "../app.js";

/* *
 * Punto de entrada del backend en Vercel (función serverless).
 *
 * Localmente se sigue usando server.js (npm run dev). En Vercel no hay un
 * proceso que arranque una vez y se quede escuchando: cada petición puede
 * ejecutar este archivo, así que la conexión a MongoDB se abre bajo demanda
 * y se reutiliza mientras la instancia siga "caliente".
 */
const app = createApp();

let connecting = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!connecting) {
    connecting = mongoose.connect(process.env.MONGO_URI).catch((error) => {
      connecting = null; // permite reintentar en la próxima petición
      throw error;
    });
  }
  await connecting;
}

export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (error) {
    console.error("Error al conectar a MongoDB:", error.message);
    return res.status(500).json({ message: "No se pudo conectar a la base de datos" });
  }
  return app(req, res);
}
