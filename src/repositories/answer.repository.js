// The only file that queries the answers table. No decisions here.
const { Answer } = require('../models');

function create(data, options = {}) {
  return Answer.create(data, options);
}

module.exports = { create };