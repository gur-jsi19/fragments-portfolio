const request = require('supertest');
const app = require('../../src/app');

describe('POST /v1/fragments - JSON support', () => {
  const email = 'test-user1@fragments-testing.com';
  const password = 'test-password1';

  test('creates a JSON fragment with a valid Location header', async () => {
    const data = JSON.stringify({
      message: 'Hello from Assignment 2',
      completed: true,
    });

    const res = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'application/json')
      .send(data);

    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe('ok');

    const fragment = res.body.fragment;

    expect(fragment.id).toBeDefined();
    expect(fragment.type).toBe('application/json');
    expect(fragment.size).toBe(Buffer.byteLength(data));

    // The Location header should contain the new fragment URL.
    expect(res.headers.location).toBeDefined();

    const location = new URL(res.headers.location);

    expect(['http:', 'https:']).toContain(location.protocol);
    expect(location.pathname).toBe(`/v1/fragments/${fragment.id}`);

    // Confirm the JSON data can also be retrieved.
    const retrieved = await request(app)
      .get(`/v1/fragments/${fragment.id}`)
      .auth(email, password)
      .set('Accept', 'application/json');

    expect(retrieved.statusCode).toBe(200);
    expect(retrieved.headers['content-type']).toMatch(/application\/json/);
    expect(retrieved.body).toEqual(JSON.parse(data));
  });
});
