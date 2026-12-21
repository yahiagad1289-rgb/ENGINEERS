// An error that carries an HTTP status code. Thrown by services/controllers and
// turned into a JSON response by the central error handler.
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.statusCode = status;
  }
}

// Validates a numeric id coming from the URL or body. Returns it as a string
// (safe for BIGINT columns) or throws a 400.
function parseId(value, label = 'id') {
  const text = String(value);
  if (!/^[1-9]\d{0,17}$/.test(text)) {
    throw new HttpError(400, `${label} must be a positive integer`);
  }
  return text;
}

module.exports = { HttpError, parseId };
