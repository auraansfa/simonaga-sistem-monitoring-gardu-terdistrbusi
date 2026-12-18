class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.isApiError = true; // penanda: ini error yang sengaja dilempar, bukan bug tak terduga
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
