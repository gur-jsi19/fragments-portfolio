const { Fragment } = require('../../model/fragment');
const { createSuccessResponse, createErrorResponse } = require('../../response');
const contentType = require('content-type');

module.exports = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Find the fragment belonging to this user
    let fragment;

    try {
      fragment = await Fragment.byId(req.user, id);
    } catch (err) {
      if (err.message === 'Fragment not found') {
        return res.status(404).json(createErrorResponse(404, 'Fragment not found'));
      }

      throw err;
    }

    // Check that the request uses a supported type
    const type = req.headers['content-type'];

    if (!Fragment.isSupportedType(type)) {
      return res.status(400).json(createErrorResponse(400, 'Fragment type cannot be changed'));
    }

    // Compare the full Content-Type, including parameters
    const requestedType = contentType.format(contentType.parse(type));
    const originalType = contentType.format(contentType.parse(fragment.type));

    // A fragment's original type cannot be changed
    if (requestedType !== originalType) {
      return res.status(400).json(createErrorResponse(400, 'Fragment type cannot be changed'));
    }

    // Make sure the request contains binary data
    if (!Buffer.isBuffer(req.body)) {
      return res.status(400).json(createErrorResponse(400, 'Invalid fragment data'));
    }

    // Replace the existing data and update metadata
    await fragment.setData(req.body);

    return res.status(200).json(createSuccessResponse({ fragment }));
  } catch (err) {
    next(err);
  }
};
