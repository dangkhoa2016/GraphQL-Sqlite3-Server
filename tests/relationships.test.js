const { request, app } = require('./helpers');

describe('Relationship GraphQL API', () => {
  let userId;
  let postId;

  beforeAll(async () => {
    const userRes = await request(app)
      .post('/graphql')
      .send({ query: `mutation { addUser(name: "Rel User", email: "rel@example.com") { id } }` });
    userId = userRes.body.data.addUser.id;

    const postRes = await request(app)
      .post('/graphql')
      .send({ query: `mutation { addPost(title: "Rel Post", summary: "Sum", content: "Content", userId: "${userId}") { id } }` });
    postId = postRes.body.data.addPost.id;

    await request(app)
      .post('/graphql')
      .send({ query: `mutation { addComment(postId: "${postId}", userId: "${userId}", comment: "Test comment") { id } }` });
  });

  test('getUser includes posts and comments', async () => {
    const response = await request(app)
      .post('/graphql')
      .send({ query: `{ getUser(id: "${userId}") { id name posts { id title } comments { id comment } } }` });
    expect(response.statusCode).toBe(200);
    expect(response.body.data.getUser.posts.length).toBe(1);
    expect(response.body.data.getUser.comments.length).toBe(1);
  });

  test('getPost includes user (author) and comments', async () => {
    const response = await request(app)
      .post('/graphql')
      .send({ query: `{ getPost(id: "${postId}") { id title user { id name } comments { id comment } } }` });
    expect(response.statusCode).toBe(200);
    expect(response.body.data.getPost.user.name).toBe('Rel User');
    expect(response.body.data.getPost.comments.length).toBe(1);
  });

  test('getComment includes post and user', async () => {
    const commentRes = await request(app)
      .post('/graphql')
      .send({ query: '{ comments { id } }' });
    const commentId = commentRes.body.data.comments[0].id;

    const response = await request(app)
      .post('/graphql')
      .send({ query: `{ getComment(id: "${commentId}") { id comment post { id title } user { id name } } }` });
    expect(response.statusCode).toBe(200);
    expect(response.body.data.getComment.post.title).toBe('Rel Post');
    expect(response.body.data.getComment.user.name).toBe('Rel User');
  });
});
