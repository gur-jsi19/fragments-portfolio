const { Fragment } = require('../../model/fragment');
const { createSuccessResponse, createErrorResponse } = require('../../response');
const logger = require('../../logger');

module.exports = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Retrieve the fragment metadata for the authenticated user
    const fragment = await Fragment.byId(req.user, id);

    logger.debug({ fragmentId: id }, 'Fragment metadata retrieved');

    return res.status(200).json(createSuccessResponse({ fragment }));
  } catch (err) {
    if (err.message === 'Fragment not found') {
      return res.status(404).json(createErrorResponse(404, 'Fragment not found'));
    }

    next(err);
  }
};
