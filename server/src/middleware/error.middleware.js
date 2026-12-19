// runs when no route matched the request
function notFound(req, res, next) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// runs when any error is thrown or passed to next(error)
// Express knows it is an error handler because it has 4 parameters
function errorHandler(err, req, res, next) {
  // broken JSON in the request body, like { "email": 
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON in request body" });
  }

  console.error(err); // full details stay in the server terminal

  const status = err.status || 500;
  res.status(status).json({
    message: status === 500 ? "Something went wrong" : err.message,
  });
}

module.exports = { notFound, errorHandler };