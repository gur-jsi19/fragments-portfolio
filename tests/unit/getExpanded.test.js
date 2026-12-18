const request = require('supertest');
const app = require('../../src/app');

describe('GET /v1/fragments?expand=1', () => {
  const email = 'test-user1@fragments-testing.com';
  const password = 'test-password1';

  test('returns complete fragment metadata when expand=1', async () => {
    const content = '# Testing expanded metadata';

    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/markdown')
      .send(content);

    expect(created.statusCode).toBe(201);

    const fragmentId = created.body.fragment.id;

    const res = await request(app).get('/v1/fragments?expand=1').auth(email, password);

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(Array.isArray(res.body.fragments)).toBe(true);

    const fragment = res.body.fragments.find((item) => item.id === fragmentId);

    expect(fragment).toBeDefined();
    expect(fragment.type).toBe('text/markdown');
    expect(fragment.size).toBe(Buffer.byteLength(content));
    expect(fragment.ownerId).toBeDefined();
    expect(fragment.created).toBeDefined();
    expect(fragment.updated).toBeDefined();
  });

  test('returns fragment IDs without expand=1', async () => {
    const res = await request(app).get('/v1/fragments').auth(email, password);

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(Array.isArray(res.body.fragments)).toBe(true);

    res.body.fragments.forEach((id) => {
      expect(typeof id).toBe('string');
    });
  });
});
