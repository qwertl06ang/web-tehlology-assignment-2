function isApiRequest(req) {
  return req.originalUrl === '/api' || req.originalUrl.startsWith('/api/');
}

function notFound(req, res) {
  if (isApiRequest(req)) {
    return res.status(404).json({
      error: 'NotFound',
      message: `Route ${req.method} ${req.originalUrl} was not found.`,
    });
  }

  return res.status(404).render('error', {
    title: 'Page Not Found',
    status: 404,
    message: `The requested page "${req.originalUrl}" could not be found.`,
    errors: null,
  });
}

module.exports = notFound;
