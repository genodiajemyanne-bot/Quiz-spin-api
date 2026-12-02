const userRepository = require('../repositories/user.repository');
const password = require('../security/password');
const tokens = require('../security/token');
const { unauthorized, notFound } = require('../errors/app-error');

// Never send the password hash out of the service.
function publicUser(user) {
  const { password_hash: _hash, ...rest } = user.get({ plain: true });
  return rest;
}

// Rule: anyone who registers is a PLAYER. The role in the request is ignored.
// A host or admin is made later by an admin, never by the person themselves.
async function register(data) {
  const passwordHash = await password.hash(data.password);
  const user = await userRepository.create({
    school_id: data.school_id,
    full_name: data.full_name,
    email: data.email,
    password_hash: passwordHash,
    role: 'PLAYER',
  });
  // A taken school_id or email is rejected by the UNIQUE rules in the database.
  // The error handler turns that into a 409 through constraint-map.js.
  return publicUser(user);
}

// Rule: a wrong password and an unknown school ID give the SAME answer,
// so nobody can find out which school IDs have accounts.
async function login(schoolId, plainPassword) {
  const user = await userRepository.findForLogin(schoolId);
  const ok = await password.matches(plainPassword, user && user.password_hash);
  if (!user || !ok) {
    throw unauthorized('School ID or password is wrong.', 'INVALID_CREDENTIALS');
  }

  const token = tokens.issue(user);
  const payload = tokens.verify(token);
  return {
    token,
    expires_in: payload.exp - payload.iat, // seconds
    user: publicUser(user),
  };
}

async function me(userId) {
  const user = await userRepository.findById(userId);
  if (!user) throw notFound('USER_NOT_FOUND', `No account has the id ${userId}.`);
  return publicUser(user);
}

module.exports = { register, login, me };