// Model = the JavaScript view of the questions table.
// The four choices are columns, and correct_choice says which letter is right.
module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Question',
    {
      question_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      question_set_id: { type: DataTypes.INTEGER, allowNull: false },
      question_text: { type: DataTypes.TEXT, allowNull: false },
      choice_a: { type: DataTypes.STRING(255), allowNull: false },
      choice_b: { type: DataTypes.STRING(255), allowNull: false },
      choice_c: { type: DataTypes.STRING(255) },
      choice_d: { type: DataTypes.STRING(255) },
      correct_choice: { type: DataTypes.STRING(1), allowNull: false },
      points: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 10 },
    },
    { tableName: 'questions', timestamps: true }
  );