export function notFound(req, res) {
  res.status(404).json({ message: "Ruta no encontrada" });
}

export function errorHandler(error, req, res, next) {
  console.error(error);
  const status = error.status || 500;
  res.status(status).json({
    message: error.publicMessage || "Error interno del servidor",
    detail: process.env.NODE_ENV === "production" ? undefined : error.message
  });
}
