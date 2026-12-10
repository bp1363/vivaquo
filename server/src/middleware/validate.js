const AppError = require("../utils/AppError");

// Replaces req.body with the parsed (trimmed, whitelisted) data
module.exports = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) throw new AppError(400, result.error.issues[0].message);
  req.body = result.data;
  next();
};
