const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const passport = require('passport');

const logger = require('./logger');
const pino = require('pino-http')({
  // Use our default logger instance, which is already configured
  logger,
});

const authenticate = require('./auth');
const { createErrorResponse } = require('./response');

// Create an express app instance
const app = express();

// Use pino logging middleware
app.use(pino);

// Use helmet security middleware
app.use(helmet());

// Use CORS middleware and expose response headers
app.use(
  cors({
    exposedHeaders: ['Vary', 'Location'],
  })
);

// Set up our passport authentication middleware
passport.use(authenticate.strategy());
app.use(passport.initialize());

// Define our routes
app.use('/', require('./routes'));

// Handle requests for resources that can't be found
app.use((req, res) => {
  res.status(404).json(createErrorResponse(404, 'not found'));
});

// Error-handling middleware
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || 500;
  const message = err.message || 'unable to process request';

  if (status > 499) {
    logger.error({ err }, `Error processing request`);
  }

  res.status(status).json(createErrorResponse(status, message));
});

// Export our app for server.js
module.exports = app;
