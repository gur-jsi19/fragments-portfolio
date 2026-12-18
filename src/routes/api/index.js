// src/routes/api/index.js

/**
 * The main entry-point for the v1 version of the fragments API.
 */
const express = require('express');

// Create a router on which to mount our API endpoints
const router = express.Router();

// Define our first route, which will be: GET /v1/fragments
router.get('/fragments', require('./get'));

router.get('/fragments/:id/metadata', require('./getMetadata'));
router.get('/fragments/:id/info', require('./getMetadata'));

router.get('/fragments/:id', require('./getById'));
// Other routes (POST, DELETE, etc.) will go here later on...

router.post(
  '/fragments',
  express.raw({
    inflate: true,
    limit: '5mb',
    type: (req) => {
      try {
        const { type } = require('content-type').parse(req);
        return require('../../model/fragment').Fragment.isSupportedType(type);
      } catch {
        return false;
      }
    },
  }),
  require('./post')
);

// Update an existing fragment
router.put(
  '/fragments/:id',
  express.raw({
    inflate: true,
    limit: '5mb',
    type: () => true,
  }),
  require('./put')
);

// Delete an existing fragment
router.delete('/fragments/:id', require('./delete'));

module.exports = router;
