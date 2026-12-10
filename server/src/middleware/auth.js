const jwt = require("jsonwebtoken");
const env = require("../config/env");
const AppError = require("../utils/AppError");

module.exports = (req, res, next) => {
  const [type, token] = (req.headers.authorization || "").split(" ");
  if (type !== "Bearer" || !token) throw new AppError(401, "Please log in");

  try {
    req.userId = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] }).id;
  } catch {
    throw new AppError(401, "Session expired, please log in again");
  }
  next();
};
