const { Fragment } = require('../../model/fragment');
const { convertFragment } = require('../../model/convert');
const { createErrorResponse } = require('../../response');
const logger = require('../../logger');
const accepts = require('accepts');

module.exports = async (req, res, next) => {
  try {
    const { id } = req.params;

    const fragment = await Fragment.byId(req.user, id);
    const data = await fragment.getData();

    if (!data) {
      logger.warn({ fragmentId: id }, 'Fragment data not found');

      return res.status(404).json(createErrorResponse(404, 'Fragment not found'));
    }

    res.vary('Accept');

    // Match media types independently of parameters,
    // while preserving quality values for negotiation.
    const acceptHeader = req.get('Accept');

    const normalizedAccept = acceptHeader?.replace(
      /;\s*([^=;,\s]+)\s*=\s*("(?:\\.|[^"\\])*"|[^;,]*)/g,
      (parameter, name, value) => (name.toLowerCase() === 'q' ? `;q=${value.trim()}` : '')
    );

    const acceptedType = accepts({
      headers: { accept: normalizedAccept },
    }).types(fragment.formats);

    if (!acceptedType) {
      return res.status(406).json(createErrorResponse(406, 'Requested format is not supported'));
    }

    // Return original data if no conversion is required.
    if (acceptedType === fragment.mimeType) {
      logger.debug({ fragmentId: id }, 'Fragment retrieved successfully');

      return res.status(200).set('Content-Type', fragment.type).send(data);
    }

    // Convert data without changing the stored fragment.
    const convertedData = await convertFragment(fragment, data, acceptedType);

    logger.info(
      {
        fragmentId: id,
        sourceType: fragment.mimeType,
        targetType: acceptedType,
      },
      'Fragment converted successfully'
    );

    return res.status(200).type(acceptedType).send(convertedData);
  } catch (err) {
    if (err.message === 'Fragment not found') {
      return res.status(404).json(createErrorResponse(404, 'Fragment not found'));
    }

    next(err);
  }
};
