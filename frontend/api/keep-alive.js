/* global process */
import { MongoClient } from "mongodb";

/* *
 * Función serverless de Vercel que mantiene activo el cluster gratuito
 * de MongoDB Atlas.
 *
 * Vercel la ejecuta sola según el cron definido en frontend/vercel.json
 * (1 vez por semana). Hace un ping y una lectura real; no modifica datos.
 * Así Atlas registra actividad y no pausa el cluster por inactividad.
 *
 * Variables de entorno necesarias (en el panel de Vercel, NO en el código):
 *   MONGO_URI    cadena de conexión de Atlas
 *   CRON_SECRET  cadena aleatoria; Vercel la envía como "Bearer <secreto>"
 *                en cada ejecución del cron, y así nadie más puede llamar
 *                esta ruta desde fuera.
 */
export default async function handler(req, res) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || req.headers.authorization !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ status: "unauthorized" });
  }

  if (!process.env.MONGO_URI) {
    return res.status(500).json({ status: "error", message: "Falta MONGO_URI" });
  }

  const client = new MongoClient(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });

  try {
    await client.connect();
    const db = client.db(); // usa la base indicada en la URI (o "test" si no tiene)
    await db.command({ ping: 1 });
    const arts = await db.collection("arts").countDocuments();

    return res.status(200).json({
      status: "ok",
      arts,
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(500).json({ status: "error", message: error.message });
  } finally {
    await client.close();
  }
}
