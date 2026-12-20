function isApiRequest(req) {
  return req.originalUrl === '/api' || req.originalUrl.startsWith('/api/');
}

const STATUS_TITLES = {
  400: 'Bad Request',
  404: 'Not Found',
  409: 'Conflict',
  500: 'Internal Server Error',
};

const STATUS_CODES = {
  400: 'ValidationError',
  404: 'NotFound',
  409: 'Conflict',
  500: 'InternalServerError',
};

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const status = [400, 404, 409].includes(err.status) ? err.status : 500;

  if (status === 500) {
    console.error(err.stack || err);
  }

  const publicMessage = status === 500
    ? 'An unexpected internal server error occurred. Please try again later.'
    : (err.message || STATUS_TITLES[status]);

  if (isApiRequest(req)) {
    const payload = {
      error: status === 500 ? 'InternalServerError' : (err.code || STATUS_CODES[status]),
      message: publicMessage,
    };
    if (status !== 500 && err.errors) {
      payload.errors = err.errors;
    }
    return res.status(status).json(payload);
  }

  if (res.locals.formContext && (status === 400 || status === 409)) {
    const viewLocals = res.locals.formContext(req, err, status);
    return res.status(status).render(viewLocals.view, viewLocals.locals);
  }

  return res.status(status).render('error', {
    title: `${status} — ${STATUS_TITLES[status]}`,
    status,
    message: publicMessage,
    errors: status === 500 ? null : (err.errors || null),
  });
}

module.exports = errorHandler;
