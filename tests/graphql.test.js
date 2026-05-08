const request = require('supertest');
const app = require('../app/index');
const db = require('../app/models');

beforeAll(async () => {
  await db.sequelize.sync({ force: true });
});

afterAll(async () => {
  await db.sequelize.close();
});

describe('GraphQL API', () => {
  test('It should welcome to GraphQL Server at root', async () => {
    const response = await request(app).get('/');
    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe('Welcome to GraphQL Server.');
  });

  test('It should return users (initially empty)', async () => {
    const query = {
      query: '{ users { id name email } }'
    };
    const response = await request(app)
      .post('/graphql')
      .send(query);

    expect(response.statusCode).toBe(200);
    expect(response.body.data.users).toEqual([]);
  });

  test('It should add a new user via mutation', async () => {
    const mutation = {
      query: `
        mutation {
          addUser(name: "John Doe", email: "john@example.com") {
            id
            name
            email
          }
        }
      `
    };
    const response = await request(app)
      .post('/graphql')
      .send(mutation);

    expect(response.statusCode).toBe(200);
    expect(response.body.data.addUser.name).toBe("John Doe");
    expect(response.body.data.addUser.email).toBe("john@example.com");
    expect(response.body.data.addUser.id).toBeDefined();
  });

  test('It should return unauthorized for backup without API key', async () => {
    const response = await request(app).get('/backup');
    expect(response.statusCode).toBe(403);
  });
});
