import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";

dotenv.config();

// La app no debería arrancar si faltan las variables de entorno
// críticas: es mejor fallar rápido y con un mensaje claro.
const requiredEnvVars = ["MONGO_URI", "JWT_SECRET"];
const missingEnvVars = requiredEnvVars.filter((key) => !process.env[key]);
if (missingEnvVars.length > 0) {
  console.error(`Faltan variables de entorno: ${missingEnvVars.join(", ")}`);
  console.error("Copia backend/.env.example a backend/.env y complétalo.");
  process.exit(1);
}

await connectDB();

const app = createApp();
const PORT = process.env.PORT || 5001;

app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`));
