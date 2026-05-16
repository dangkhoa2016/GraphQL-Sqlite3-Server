const request = require('supertest');
const app = require('../app/index');
const db = require('../app/models');

beforeAll(async () => {
  await db.sequelize.sync({ force: true });
});

afterAll(async () => {
  await db.sequelize.close();
});

module.exports = { request, app, db };
