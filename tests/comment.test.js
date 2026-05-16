const { request, app } = require('./helpers');

describe('Comment GraphQL API', () => {
  describe('Queries', () => {
    test('comments returns empty list initially', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: '{ comments { id comment } }' });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.comments).toEqual([]);
    });

    test('getComment returns error for non-existent ID', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: '{ getComment(id: "999") { id } }' });
      expect(response.statusCode).toBe(200);
      expect(response.body.errors[0].message).toBe('Comment not found.');
    });
  });

  describe('Mutations', () => {
    let userId;
    let postId;
    let commentId;

    beforeAll(async () => {
      const userRes = await request(app)
        .post('/graphql')
        .send({ query: `mutation { addUser(name: "Comment Author", email: "commenter@example.com") { id } }` });
      userId = userRes.body.data.addUser.id;

      const postRes = await request(app)
        .post('/graphql')
        .send({ query: `mutation { addPost(title: "Post", summary: "Sum", content: "Content", userId: "${userId}") { id } }` });
      postId = postRes.body.data.addPost.id;
    });

    test('addComment creates a new comment', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `
          mutation {
            addComment(
              postId: "${postId}"
              userId: "${userId}"
              comment: "Great post!"
              status: "approved"
            ) {
              id comment status
            }
          }
        ` });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.addComment.comment).toBe('Great post!');
      expect(response.body.data.addComment.status).toBe('approved');
      commentId = response.body.data.addComment.id;
    });

    test('updateComment modifies existing comment', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `
          mutation {
            updateComment(
              id: "${commentId}"
              postId: "${postId}"
              userId: "${userId}"
              comment: "Updated comment"
              status: "edited"
            ) {
              id comment status
            }
          }
        ` });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.updateComment.comment).toBe('Updated comment');
      expect(response.body.data.updateComment.status).toBe('edited');
    });

    test('getComment returns updated comment', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `{ getComment(id: "${commentId}") { id comment } }` });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.getComment.comment).toBe('Updated comment');
    });

    test('deleteComment removes comment and returns it', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: `mutation { deleteComment(id: "${commentId}") { id comment } }` });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.deleteComment.comment).toBe('Updated comment');

      const checkResponse = await request(app)
        .post('/graphql')
        .send({ query: `{ getComment(id: "${commentId}") { id } }` });
      expect(checkResponse.body.errors[0].message).toBe('Comment not found.');
    });

    test('deleteComment with non-existent ID returns null', async () => {
      const response = await request(app)
        .post('/graphql')
        .send({ query: 'mutation { deleteComment(id: "999") { id } }' });
      expect(response.statusCode).toBe(200);
      expect(response.body.data.deleteComment).toBeNull();
    });
  });
});
