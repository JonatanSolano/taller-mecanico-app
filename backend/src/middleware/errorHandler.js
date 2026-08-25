export function notFound(req, res) {
  res.status(404).json({ message: "Ruta no encontrada" });
}

export function errorHandler(error, req, res, next) {
  console.error(error);

  if (error.code === "23505") {
    return res.status(409).json({
      message: "El registro ya existe. Revisa identificacion, placa, correo o numero unico antes de guardar.",
      detail: process.env.NODE_ENV === "production" ? undefined : error.detail
    });
  }

  if (error.name === "ZodError") {
    return res.status(400).json({
      message: "Datos incompletos o con formato incorrecto.",
      detail: error.issues?.map(issue => issue.message).join(", ")
    });
  }

  const status = error.status || 500;
  res.status(status).json({
    message: error.publicMessage || "Error interno del servidor",
    detail: process.env.NODE_ENV === "production" ? undefined : error.message
  });
}
