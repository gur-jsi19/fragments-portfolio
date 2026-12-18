const { Fragment } = require('../../model/fragment');
const { createErrorResponse } = require('../../response');

module.exports = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check that the fragment belongs to this user
    try {
      await Fragment.byId(req.user, id);
    } catch (err) {
      if (err.message === 'Fragment not found') {
        return res.status(404).json(createErrorResponse(404, 'Fragment not found'));
      }

      throw err;
    }

    // Delete the fragment's data and metadata
    await Fragment.delete(req.user, id);

    // Successful deletion returns 204 with no response body
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};
