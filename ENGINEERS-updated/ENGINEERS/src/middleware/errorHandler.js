// Unknown route -> 404 JSON
function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Central error handler. Every error response has the shape { error }.
// (Express 5 forwards rejected promises from async handlers here automatically.)
const PG_ERRORS = {
  '23505': [409, 'Resource already exists'],
  '23503': [400, 'Referenced resource does not exist'],
  '23514': [400, 'Value violates a database rule'],
  '22P02': [400, 'Invalid input value'],
  '22003': [400, 'Numeric value out of range'],
};

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.statusCode || err.status;
  let message = err.message;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON';
  } else if (!status && PG_ERRORS[err.code]) {
    [status, message] = PG_ERRORS[err.code];
  }

  if (!status || status < 400 || status > 599) {
    status = 500;
  }
  if (status >= 500) {
    console.error(err);
    message = 'Internal server error';
  }
  res.status(status).json({ error: message });
}

module.exports = { notFound, errorHandler };
