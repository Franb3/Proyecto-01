import mongoose from "mongoose";

/* *
 * Conecta la aplicación a MongoDB usando la URI definida en las variables de entorno (MONGO_URI).
 * Si la conexión falla, se detiene el proceso: no tiene sentido dejar el servidor de Express corriendo sin base de datos, ya que todas
 * las rutas de la API dependen de ella.
 * @returns {Promise<void>}
 */
export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB conectado: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error al conectar a MongoDB: ${error.message}`);
    process.exit(1);
  }
};
