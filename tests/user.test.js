const { request, app } = require('./helpers');

describe('User GraphQL API', () => {
  describe('Queries', () => {
    test('users returns empty list initially', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: '{ users { id name email } }' });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.users).toEqual([]);
    });

    test('getUser returns error for non-existent ID', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: '{ getUser(id: "999") { id } }' });
      expect(response.statusCode).toBe(200);
      expect(response.body.errors[0].message).toBe('User not found.');
    });
  });

  describe('Mutations', () => {
    let userId;

    test('addUser creates a new user', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `
          mutation {
            addUser(name: "John Doe", email: "john@example.com", phone: "123456789", points: 100) {
              id name email phone points status
            }
          }
        ` });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.addUser.name).toBe('John Doe');
      expect(response.body.data.addUser.email).toBe('john@example.com');
      expect(response.body.data.addUser.phone).toBe('123456789');
      expect(response.body.data.addUser.points).toBe(100);
      expect(response.body.data.addUser.status).toBe('active');
      userId = response.body.data.addUser.id;
    });

    test('addUser with default points', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `
          mutation {
            addUser(name: "Jane Doe", email: "jane@example.com") {
              id name email points
            }
          }
        ` });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.addUser.points).toBe(0);
    });

    test('updateUser modifies existing user', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `
          mutation {
            updateUser(id: "${userId}", name: "John Updated", email: "john@updated.com", points: 200) {
              id name email points
            }
          }
        ` });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.updateUser.name).toBe('John Updated');
      expect(response.body.data.updateUser.email).toBe('john@updated.com');
      expect(response.body.data.updateUser.points).toBe(200);
    });

    test('getUser returns updated user', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `{ getUser(id: "${userId}") { id name email } }` });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.getUser.name).toBe('John Updated');
    });

    test('deleteUser removes user and returns it', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `
          mutation {
            deleteUser(id: "${userId}") {
              id name
            }
          }
        ` });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.deleteUser.name).toBe('John Updated');

      const checkResponse = await request(app)
        .post('/graphql')
        .send({ query: `{ getUser(id: "${userId}") { id } }` });
      expect(checkResponse.body.errors[0].message).toBe('User not found.');
    });

    test('deleteUser with non-existent ID returns null', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: 'mutation { deleteUser(id: "999") { id } }' });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.deleteUser).toBeNull();
    });
  });
});
