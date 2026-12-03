'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // The path of the cover picture, for example /uploads/covers/abc123.png. Empty until one is uploaded.
    await queryInterface.addColumn('question_sets', 'cover_path', {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('question_sets', 'cover_path');
  },
};