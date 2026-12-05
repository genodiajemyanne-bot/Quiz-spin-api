// UNIT tests of the game rules in session.service. The three repositories are
// replaced by fakes with jest.mock, so no database is used.
jest.mock('../../src/repositories/session.repository', () => ({
  findByCode: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
}));
jest.mock('../../src/repositories/question-set.repository', () => ({ findById: jest.fn() }));
jest.mock('../../src/repositories/question.repository', () => ({ countBySet: jest.fn() }));

const sessionRepository = require('../../src/repositories/session.repository');
const questionSetRepository = require('../../src/repositories/question-set.repository');
const questionRepository = require('../../src/repositories/question.repository');
const sessionService = require('../../src/services/session.service');

const host = { user_id: 1, role: 'HOST' };

beforeEach(() => {
  jest.resetAllMocks();
  questionSetRepository.findById.mockResolvedValue({ question_set_id: 5, host_id: 1 });
  sessionRepository.update.mockImplementation(async (session, changes) => ({ ...session, ...changes }));
});

describe('isOwner', () => {
  test('the host who owns the set, and an admin, may; another host may not', () => {
    const set = { host_id: 1 };
    expect(sessionService.isOwner(set, { user_id: 1, role: 'HOST' })).toBe(true);
    expect(sessionService.isOwner(set, { user_id: 9, role: 'ADMIN' })).toBe(true);
    expect(sessionService.isOwner(set, { user_id: 2, role: 'HOST' })).toBe(false);
  });
});

describe('findOrFail', () => {
  test('an unknown code is refused', async () => {
    sessionRepository.findByCode.mockResolvedValue(null);
    await expect(sessionService.findOrFail('123456')).rejects.toThrow(/No game has the code/);
  });
});

describe('changeStatus', () => {
  test('a game with no questions cannot start', async () => {
    sessionRepository.findByCode.mockResolvedValue({ status: 'waiting', question_set_id: 5 });
    questionRepository.countBySet.mockResolvedValue(0);
    await expect(sessionService.changeStatus('123456', 'active', host)).rejects.toThrow(/at least one question/);
    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  test('a game with questions starts on question 1', async () => {
    sessionRepository.findByCode.mockResolvedValue({ status: 'waiting', question_set_id: 5 });
    questionRepository.countBySet.mockResolvedValue(2);
    await sessionService.changeStatus('123456', 'active', host);
    expect(sessionRepository.update).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ status: 'active', current_position: 1 })
    );
  });

  test('a completed game cannot become active again', async () => {
    sessionRepository.findByCode.mockResolvedValue({ status: 'completed', question_set_id: 5 });
    await expect(sessionService.changeStatus('123456', 'active', host)).rejects.toThrow(/cannot become/);
  });

  test('another host cannot change the game', async () => {
    sessionRepository.findByCode.mockResolvedValue({ status: 'waiting', question_set_id: 5 });
    await expect(sessionService.changeStatus('123456', 'active', { user_id: 2, role: 'HOST' })).rejects.toThrow();
  });
});

describe('nextQuestion', () => {
  const active = { status: 'active', question_set_id: 5, current_position: 1 };

  test('the host may move to the next question', async () => {
    sessionRepository.findByCode.mockResolvedValue(active);
    questionRepository.countBySet.mockResolvedValue(2);
    await sessionService.nextQuestion('123456', 2, host);
    expect(sessionRepository.update).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ current_position: 2 })
    );
  });

  test('a question cannot be skipped', async () => {
    sessionRepository.findByCode.mockResolvedValue(active);
    questionRepository.countBySet.mockResolvedValue(5);
    await expect(sessionService.nextQuestion('123456', 3, host)).rejects.toThrow(/next question is number 2/);
  });

  test('the host cannot go past the last question', async () => {
    sessionRepository.findByCode.mockResolvedValue({ ...active, current_position: 2 });
    questionRepository.countBySet.mockResolvedValue(2);
    await expect(sessionService.nextQuestion('123456', 3, host)).rejects.toThrow(/only 2 question/);
  });

  test('questions cannot change while the game is not active', async () => {
    sessionRepository.findByCode.mockResolvedValue({ ...active, status: 'waiting' });
    await expect(sessionService.nextQuestion('123456', 2, host)).rejects.toThrow(/only be changed while the game is active/);
  });
});