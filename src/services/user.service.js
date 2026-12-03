const userRepository = require('../repositories/user.repository');
const { toOffset, envelope } = require('../utils/paginate');
const { notFound, conflict } = require('../errors/app-error');

async function list({ page = 1, limit = 10, sort = 'user_id', order = 'asc' }) {
  const { rows, count } = await userRepository.findPage({ ...toOffset({ page, limit }), sort, order });
  return envelope(rows.map((user) => user.get({ plain: true })), count, { page, limit });
}

// Rule: an admin cannot change their own role, so the last admin cannot lock everyone out.
async function changeRole(targetId, role, actingUser) {
  if (Number(targetId) === Number(actingUser.user_id)) {
    throw conflict('CANNOT_CHANGE_OWN_ROLE', 'You cannot change your own role.');
  }
  const target = await userRepository.findById(targetId);
  if (!target) throw notFound('USER_NOT_FOUND', `No account has the id ${targetId}.`);
  const updated = await userRepository.update(target, { role });
  return updated.get({ plain: true });
}

module.exports = { list, changeRole };