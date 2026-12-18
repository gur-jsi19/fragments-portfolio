const request = require('supertest');
const app = require('../../src/app');

describe('GET /v1/fragments/:id/metadata', () => {
  const email = 'test-user1@fragments-testing.com';
  const password = 'test-password1';

  test('authenticated users can retrieve their fragment metadata', async () => {
    const content = 'Testing fragment metadata';

    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/plain')
      .send(content);

    expect(created.statusCode).toBe(201);

    const fragmentId = created.body.fragment.id;

    const res = await request(app)
      .get(`/v1/fragments/${fragmentId}/metadata`)
      .auth(email, password);

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.fragment.id).toBe(fragmentId);
    expect(res.body.fragment.type).toBe('text/plain');
    expect(res.body.fragment.size).toBe(Buffer.byteLength(content));
    expect(res.body.fragment.ownerId).toBeDefined();
    expect(res.body.fragment.created).toBeDefined();
    expect(res.body.fragment.updated).toBeDefined();
  });

  test('returns 404 when fragment does not exist', async () => {
    const res = await request(app)
      .get('/v1/fragments/nonexistent-id/metadata')
      .auth(email, password);

    expect(res.statusCode).toBe(404);
    expect(res.body.status).toBe('error');
    expect(res.body.error.code).toBe(404);
  });

  test('users cannot access another users fragment metadata', async () => {
    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/plain')
      .send('Private fragment');

    expect(created.statusCode).toBe(201);

    const fragmentId = created.body.fragment.id;

    const res = await request(app)
      .get(`/v1/fragments/${fragmentId}/metadata`)
      .auth('test-user2@fragments-testing.com', 'test-password2');

    expect(res.statusCode).toBe(404);
    expect(res.body.status).toBe('error');
  });
});
