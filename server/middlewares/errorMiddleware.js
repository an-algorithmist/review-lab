const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode);
  res.status(statusCode);
  
  // Build error response
  const errorResponse = {
    success: false,
    message: err.message || 'Server Error',
  };
  
  // Only include stack trace in development mode
  if (process.env.NODE_ENV !== 'production') {
    errorResponse.stack = err.stack;
  }
  
  res.json(errorResponse);
};

module.exports = { errorHandler };
