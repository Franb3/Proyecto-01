/* *
 * Middleware genérico de validación con zod.
 *
 * Uso: router.post("/", validate(mySchema), handler)
 * Valida req.body contra el esquema y, si falla, corta la petición
 * con 400 y un mensaje legible (en vez de dejar que el error llegue
 * crudo a Mongoose). Si pasa, reemplaza req.body por el resultado
 * "parseado" (ya con tipos correctos y valores por defecto aplicados).
 *
 * @param {import("zod").ZodSchema} schema
 * @param {"body"|"query"} [source="body"]
 */
export const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const messages = result.error.issues.map((issue) => issue.message);
      return res.status(400).json({ message: messages.join(". ") });
    }

    req[source] = result.data;
    next();
  };
