const { request, app } = require('./helpers');

describe('Post GraphQL API', () => {
  describe('Queries', () => {
    test('posts returns empty list initially', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: '{ posts { id title } }' });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.posts).toEqual([]);
    });

    test('getPost returns error for non-existent ID', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: '{ getPost(id: "999") { id } }' });
      expect(response.statusCode).toBe(200);
      expect(response.body.errors[0].message).toBe('Post not found.');
    });
  });

  describe('Mutations', () => {
    let userId;
    let postId;

    beforeAll(async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `
          mutation {
            addUser(name: "Post Author", email: "author@example.com") {
              id
            }
          }
        ` });
      userId = response.body.data.addUser.id;
    });

    test('addPost creates a new post', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `
          mutation {
            addPost(
              title: "My First Post"
              summary: "A summary"
              content: "Full content here"
              photo: "photo.jpg"
              userId: "${userId}"
            ) {
              id title summary content photo status
            }
          }
        ` });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.addPost.title).toBe('My First Post');
      expect(response.body.data.addPost.status).toBe('active');
      expect(response.body.data.addPost.photo).toBe('photo.jpg');
      postId = response.body.data.addPost.id;
    });

    test('updatePost modifies existing post', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `
          mutation {
            updatePost(
              id: "${postId}"
              title: "Updated Title"
              summary: "Updated summary"
              content: "Updated content"
              status: "draft"
              userId: "${userId}"
            ) {
              id title summary content status
            }
          }
        ` });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.updatePost.title).toBe('Updated Title');
      expect(response.body.data.updatePost.status).toBe('draft');
    });

    test('getPost returns updated post', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `{ getPost(id: "${postId}") { id title status } }` });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.getPost.title).toBe('Updated Title');
    });

    test('deletePost removes post and returns it', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `mutation { deletePost(id: "${postId}") { id title } }` });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.deletePost.title).toBe('Updated Title');

      const checkResponse = await request(app)
        .post('/graphql')
        .send({ query: `{ getPost(id: "${postId}") { id } }` });
      expect(checkResponse.body.errors[0].message).toBe('Post not found.');
    });

    test('deletePost with non-existent ID returns null', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: 'mutation { deletePost(id: "999") { id } }' });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.deletePost).toBeNull();
    });
  });
});
