const request = require('supertest');
const app = require('../index');
const { sequelize } = require('../models');

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('GraphQL API', () => {
  let userId;

  test('addUser mutation should create a new user', async () => {
    const query = `
      mutation {
        addUser(name: "John Doe", email: "john@example.com", phone: "123456789") {
          id
          name
          email
        }
      }
    `;

    const response = await request(app)
      .post('/graphql')
      .send({ query });

    expect(response.status).toBe(200);
    expect(response.body.data.addUser).toHaveProperty('id');
    expect(response.body.data.addUser.name).toBe('John Doe');
    expect(response.body.data.addUser.email).toBe('john@example.com');
    userId = response.body.data.addUser.id;
  });

  test('getUser query should return the user', async () => {
    const query = `
      query {
        getUser(id: "${userId}") {
          id
          name
          email
        }
      }
    `;

    const response = await request(app)
      .post('/graphql')
      .send({ query });

    expect(response.status).toBe(200);
    expect(response.body.data.getUser.id).toBe(userId);
    expect(response.body.data.getUser.name).toBe('John Doe');
  });

  test('addUser mutation should fail with invalid email', async () => {
    const query = `
      mutation {
        addUser(name: "Jane Doe", email: "invalid-email", phone: "987654321") {
          id
          name
        }
      }
    `;

    const response = await request(app)
      .post('/graphql')
      .send({ query });

    expect(response.body.errors).toBeDefined();
    expect(response.body.errors[0].message).toContain('Validation isEmail on email failed');
  });
});
