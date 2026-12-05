'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Which question the game is on: empty while waiting, 1, 2, 3... while active.
    await queryInterface.addColumn('game_sessions', 'current_position', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    // When the current question was shown. The SERVER measures every answer against this.
    await queryInterface.addColumn('game_sessions', 'question_started_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.sequelize.query(
      'ALTER TABLE game_sessions ADD CONSTRAINT ck_game_sessions_position CHECK (current_position IS NULL OR current_position >= 1)'
    );
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('game_sessions', 'question_started_at');
    await queryInterface.removeColumn('game_sessions', 'current_position');
  },
};