'use strict';

const password = require('../../src/security/password');

module.exports = {
  async up(queryInterface) {
    const hash = await password.hash('Demo1234');
    // Roles are capitals from now on: PLAYER, HOST, ADMIN.
    await queryInterface.sequelize.query('UPDATE users SET role = UPPER(role)');
    // The seeded accounts hold a placeholder, not a real hash. Give them the demo password.
    await queryInterface.bulkUpdate(
      'users',
      { password_hash: hash },
      { password_hash: 'not-a-real-hash' }
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      "UPDATE users SET password_hash = 'not-a-real-hash' WHERE school_id LIKE '2099-%'"
    );
    await queryInterface.sequelize.query(
      "UPDATE users SET role = LOWER(role) WHERE UPPER(role) IN ('PLAYER', 'HOST')"
    );
  },
};