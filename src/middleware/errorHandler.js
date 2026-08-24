function notFound(req, res) {
  return res.status(404).json({
    message: "Route not found.",
    path: req.originalUrl
  });
}

function errorHandler(error, req, res, next) {
  console.error(error);

  return res.status(error.status || 500).json({
    message: error.message || "Internal API error.",
    error: process.env.NODE_ENV === "production" ? undefined : error.message
  });
}

module.exports = { notFound, errorHandler };
