const { request, app } = require('./helpers');

describe('REST Endpoints', () => {
  test('GET / returns welcome message', async () => {
    const response = await request(app).get('/');
    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe('Welcome to GraphQL Server.');
  });

  test('GET /backup without API key returns 403', async () => {
    const response = await request(app).get('/backup');
    expect(response.statusCode).toBe(403);
    expect(response.body.message).toBe('Unauthorized access to backup.');
  });

  test('GET /backup with wrong API key returns 403', async () => {
    const response = await request(app).get('/backup?api_key=wrong_key');
    expect(response.statusCode).toBe(403);
  });

  test('GET unknown route still returns welcome (root middleware catches all)', async () => {
    const response = await request(app).get('/unknown');
    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe('Welcome to GraphQL Server.');
  });
});
