const { Fragment } = require('../../model/fragment');
const { createSuccessResponse } = require('../../response');
const logger = require('../../logger');

module.exports = async (req, res, next) => {
  try {
    // Expand metadata only when ?expand=1 is provided.
    const expand = req.query.expand === '1';

    // Retrieve either fragment IDs or full metadata.
    const fragments = await Fragment.byUser(req.user, expand);

    logger.debug({ count: fragments.length, expand }, 'Retrieved user fragments');

    return res.status(200).json(createSuccessResponse({ fragments }));
  } catch (err) {
    next(err);
  }
};
