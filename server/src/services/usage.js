const env = require("../config/env");
const User = require("../models/User");
const AppError = require("../utils/AppError");

const today = () => new Date().toISOString().slice(0, 10);

// Free plan: a daily number of new interviews, so one account cannot use up the AI quota
exports.reserve = async (userId) => {
  const day = today();
  const first = await User.updateOne(
    { _id: userId, usageDay: { $ne: day } },
    { $set: { usageDay: day, usageCount: 1 } },
  );
  if (first.modifiedCount) return;

  const more = await User.updateOne(
    { _id: userId, usageDay: day, usageCount: { $lt: env.FREE_DAILY_SESSIONS } },
    { $inc: { usageCount: 1 } },
  );
  if (more.modifiedCount) return;

  if (!(await User.exists({ _id: userId }))) throw new AppError(401, "Account not found");
  throw new AppError(
    429,
    `Free limit reached: ${env.FREE_DAILY_SESSIONS} new interviews per day. It resets at 5:30 AM IST`,
  );
};

exports.refund = (userId) =>
  User.updateOne({ _id: userId, usageCount: { $gt: 0 } }, { $inc: { usageCount: -1 } });
