const { matchedData } = require('express-validator');
const userService = require('../services/user.service');

async function list(req, res) {
  const query = matchedData(req, { locations: ['query'] });
  const result = await userService.list(query);
  res.status(200).json(result);
}

async function changeRole(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const { role } = matchedData(req, { locations: ['body'] });
  const user = await userService.changeRole(id, role, req.user);
  res.status(200).json(user);
}

module.exports = { list, changeRole };