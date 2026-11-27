import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

/* *
 * Los tests corren contra un MongoDB en memoria (mongodb-memory-server),
 * no contra tu cluster de Atlas. Así:
 * - No hace falta tener MONGO_URI configurado para poder testear.
 * - Los tests nunca pueden borrar o corromper tus datos reales.
 * - Corren rápido y funcionan igual sin conexión a internet, salvo la
 *   primera vez (mongodb-memory-server descarga un binario de mongod
 *   la primera vez que se usa).
 */
let mongoServer;

export async function startTestDB() {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  // JWT_SECRET no viene de un .env en los tests: se define acá mismo
  // para que las rutas que firman/verifican tokens funcionen igual.
  process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-solo-para-tests";
}

export async function stopTestDB() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
}

/* * Limpia todas las colecciones entre tests, sin tener que recrear la conexión. */
export async function clearTestDB() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}
