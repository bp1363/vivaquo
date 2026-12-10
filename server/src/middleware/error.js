const AppError = require("../utils/AppError");

exports.notFound = (req, res, next) => next(new AppError(404, "Route not found"));

// Express recognises an error handler by its four arguments
// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;

  if (err.type === "entity.parse.failed") message = "Invalid JSON body";
  if (err.type === "entity.too.large") message = "Request body is too large";
  if (err.name === "MulterError") {
    status = 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "PDF must be 2 MB or smaller" : "Invalid upload";
  }
  if (err.code === 11000) [status, message] = [409, "Email already registered"];

  if (status === 500) {
    console.error(err);
    message = "Something went wrong";
  }
  res.status(status).json(typeof err.code === "string" && status < 500 ? { message, code: err.code } : { message });
};
