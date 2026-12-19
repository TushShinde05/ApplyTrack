const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Runs after express-validator chains. If any check failed, responds 400
 * with the first message (as `message`) and the full list (as `errors`).
 */
const validate = (req, _res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  throw new ApiError(400, errors[0].message, errors);
};

module.exports = validate;
