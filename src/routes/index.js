// src/routes/index.js

const express = require('express');
const { hostname } = require('os');

// Version and author from package.json
const { version, author } = require('../../package.json');

// Our authentication middleware
const { authenticate } = require('../auth');

// Response helper
const { createSuccessResponse } = require('../response');

// Create our API router
const router = express.Router();

// Expose all versioned API routes
router.use('/v1', authenticate(), require('./api'));

// Health check route
router.get('/', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');

  res.status(200).json(
    createSuccessResponse({
      description: 'fragments service running',
      author,
      githubUrl: 'https://github.com/gur-jsi19/fragments',
      version,
      timestamp: new Date().toISOString(),
      hostname: hostname(),
    })
  );
});

module.exports = router;
