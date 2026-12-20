const path = require('node:path');
const express = require('express');

const logger = require('./middlewares/logger');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const pagesRoutes = require('./routes/pages.routes');
const doctorsRoutes = require('./routes/doctors.routes');
const calculatorRoutes = require('./routes/calculator.routes');
const apiRoutes = require('./routes/api.routes');

const { STUDENT_INFO } = require('./lib/schemas');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.locals.student = STUDENT_INFO;

// 1. Parsers and static assets
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 2. Request logger
app.use(logger);

// 3. Application routes mounted with prefixes
app.use('/', pagesRoutes);
app.use('/doctors', doctorsRoutes);
app.use('/calculator', calculatorRoutes);
app.use('/api', apiRoutes);

// 4. 404 Not Found handler
app.use(notFound);

// 5. Central error handler (4 parameters)
app.use(errorHandler);

module.exports = app;
