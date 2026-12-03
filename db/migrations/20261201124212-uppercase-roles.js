'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query('ALTER TABLE users DROP CONSTRAINT ck_users_role');
    await queryInterface.sequelize.query(
      "ALTER TABLE users ADD CONSTRAINT ck_users_role CHECK (UPPER(role) IN ('PLAYER', 'HOST', 'ADMIN'))"
    );
    await queryInterface.sequelize.query("ALTER TABLE users ALTER COLUMN role SET DEFAULT 'PLAYER'");
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      "UPDATE users SET role = LOWER(role) WHERE UPPER(role) IN ('PLAYER', 'HOST')"
    );
    await queryInterface.sequelize.query('ALTER TABLE users DROP CONSTRAINT ck_users_role');
    await queryInterface.sequelize.query(
      "ALTER TABLE users ADD CONSTRAINT ck_users_role CHECK (role IN ('host', 'player'))"
    );
    await queryInterface.sequelize.query("ALTER TABLE users ALTER COLUMN role SET DEFAULT 'player'");
  },
};