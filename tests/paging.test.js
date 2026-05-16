const { request, app } = require('./helpers');

describe('Paging GraphQL API', () => {
  let userId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/graphql')
      .send({ query: `mutation { addUser(name: "Paging User", email: "paging@example.com") { id } }` });
    userId = res.body.data.addUser.id;

    for (let i = 0; i < 5; i++) {
      await request(app)
        .post('/graphql')
        .send({ query: `mutation { addPost(title: "Post ${i}", summary: "Sum", content: "Content", userId: "${userId}") { id } }` });
    }
  });

  test('users_paging_info returns paginated results', async () => {
    const response = await request(app)
      .post('/graphql')
      .send({ query: '{ users_paging_info(page_index: 1, page_size: 2) { current_page last_page total data { id name } } }' });
    expect(response.statusCode).toBe(200);
    const paging = response.body.data.users_paging_info;
    expect(paging.current_page).toBe(1);
    expect(paging.data.length).toBeLessThanOrEqual(2);
    expect(paging.total).toBeGreaterThan(0);
  });

  test('posts_paging_info returns paginated results', async () => {
    const response = await request(app)
      .post('/graphql')
      .send({ query: '{ posts_paging_info(page_index: 1, page_size: 3) { current_page last_page total data { id title } } }' });
    expect(response.statusCode).toBe(200);
    const paging = response.body.data.posts_paging_info;
    expect(paging.current_page).toBe(1);
    expect(paging.data.length).toBeLessThanOrEqual(3);
  });

  test('comments_paging_info returns paginated results', async () => {
    const response = await request(app)
      .post('/graphql')
      .send({ query: '{ comments_paging_info(page_index: 1, page_size: 5) { current_page last_page total data { id comment } } }' });
    expect(response.statusCode).toBe(200);
    const paging = response.body.data.comments_paging_info;
    expect(paging.current_page).toBe(1);
  });
});
