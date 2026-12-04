// The rules for question sets: who may do what. Never touches req or res.
const fs = require('fs');
const path = require('path');
const questionSetRepository = require('../repositories/question-set.repository');
const { toOffset } = require('../utils/paginate');
const { notFound, forbidden } = require('../errors/app-error');

const COVER_DIR = '/uploads/covers/';

async function findOrFail(id, options) {
  const questionSet = await questionSetRepository.findById(id, options);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${id}.`);
  }
  return questionSet;
}

function isOwner(questionSet, user) {
  return questionSet.host_id === user.user_id;
}

// Deletes a cover file from the uploads folder. Only files inside /uploads/covers/ are touched.
async function removeFile(publicPath) {
  if (!publicPath || !publicPath.startsWith(COVER_DIR)) return;
  await fs.promises.unlink(path.join(__dirname, '..', '..', publicPath)).catch(() => {});
}

// Rule: a host sees only their own question sets, one page at a time.
async function list(user, { page = 1, limit = 10, sort = 'question_set_id', order = 'asc', q } = {}) {
  const { rows, count } = await questionSetRepository.findPageByHost(user.user_id, {
    ...toOffset({ page, limit }),
    sort,
    order,
    q,
  });
  return { rows, count };
}

// Rule: a question set can be read only by the host who made it.
async function get(id, user, { include } = {}) {
  const questionSet = await findOrFail(id, { withQuestions: include === 'questions' });
  if (!isOwner(questionSet, user)) throw forbidden('This question set belongs to another host.');
  return questionSet;
}

// Rule: the owner is the caller. A client can never choose host_id.
function create(data, user) {
  return questionSetRepository.create({ ...data, host_id: user.user_id });
}

// Rule: only the owner may change a question set.
async function update(id, changes, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) throw forbidden('This question set belongs to another host.');
  return questionSetRepository.update(questionSet, changes);
}

// Rule: only the owner may delete a question set. Its cover picture goes with it.
async function remove(id, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) throw forbidden('This question set belongs to another host.');
  await questionSetRepository.remove(questionSet);
  await removeFile(questionSet.cover_path);
}

// Rule: only the owner may set the cover. The picture is already on disk when this runs,
// so a refused upload must delete it again, and a new cover replaces the old file.
async function setCover(id, file, user) {
  const newPath = `${COVER_DIR}${file.filename}`;
  try {
    const questionSet = await findOrFail(id);
    if (!isOwner(questionSet, user)) throw forbidden('This question set belongs to another host.');
    const previous = questionSet.cover_path;
    const updated = await questionSetRepository.update(questionSet, { cover_path: newPath });
    await removeFile(previous);
    return updated;
  } catch (error) {
    await removeFile(newPath);
    throw error;
  }
}

module.exports = { list, get, create, update, remove, setCover };