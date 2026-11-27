import { z } from "zod";

export const registerSchema = z.object({
  username: z
    .string({ required_error: "El nombre de usuario es requerido" })
    .trim()
    .min(3, "El nombre de usuario debe tener al menos 3 caracteres")
    .max(40, "El nombre de usuario no puede superar los 40 caracteres"),
  email: z
    .string({ required_error: "El correo electrónico es requerido" })
    .trim()
    .toLowerCase()
    .email("Introduce un correo electrónico válido"),
  password: z
    .string({ required_error: "La contraseña es requerida" })
    .min(6, "La contraseña debe tener al menos 6 caracteres"),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: "El correo electrónico es requerido" })
    .trim()
    .toLowerCase()
    .email("Introduce un correo electrónico válido"),
  password: z.string({ required_error: "La contraseña es requerida" }).min(1, "La contraseña es requerida"),
});
