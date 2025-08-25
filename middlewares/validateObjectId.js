const mongoose = require('mongoose');

module.exports = function (req, res, next) {
  const id = req.params.id;
  if (id && !mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'invalid id format' });
  }
  next();
};
