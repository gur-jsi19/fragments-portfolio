const { Fragment } = require('../../model/fragment');
const { createSuccessResponse } = require('../../response');
const logger = require('../../logger');

module.exports = async (req, res, next) => {
  try {
    if (!Fragment.isSupportedType(req.headers['content-type'])) {
      logger.warn({ type: req.headers['content-type'] }, 'Unsupported fragment type');

      return res.status(415).json({
        status: 'error',
        error: {
          code: 415,
          message: 'Unsupported Media Type',
        },
      });
    }

    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      logger.warn('Invalid or empty fragment data');
      return res.status(400).json({
        status: 'error',
        error: {
          code: 400,
          message: 'Invalid or empty fragment data',
        },
      });
    }

    const fragment = new Fragment({
      ownerId: req.user,
      type: req.headers['content-type'],
      size: req.body.length,
    });

    await fragment.save();
    await fragment.setData(req.body);

    const apiUrl = process.env.API_URL || `${req.protocol}://${req.headers.host}`;
    const location = `${apiUrl.replace(/\/$/, '')}/v1/fragments/${fragment.id}`;

    logger.info({ fragmentId: fragment.id }, 'Fragment created successfully');

    return res.status(201).location(location).json(createSuccessResponse({ fragment }));
  } catch (err) {
    next(err);
  }
};
