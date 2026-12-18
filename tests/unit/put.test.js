const request = require('supertest');
const app = require('../../src/app');

describe('PUT /v1/fragments/:id', () => {
  const email = 'test-user1@fragments-testing.com';
  const password = 'test-password1';

  test('updates an existing fragment', async () => {
    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/plain')
      .send('Original content');

    expect(created.statusCode).toBe(201);

    const id = created.body.fragment.id;

    const updated = await request(app)
      .put(`/v1/fragments/${id}`)
      .auth(email, password)
      .set('Content-Type', 'text/plain')
      .send('Updated content');

    expect(updated.statusCode).toBe(200);
    expect(updated.body.status).toBe('ok');
    expect(updated.body.fragment.id).toBe(id);
    expect(updated.body.fragment.size).toBe(15);

    const retrieved = await request(app).get(`/v1/fragments/${id}`).auth(email, password);

    expect(retrieved.statusCode).toBe(200);
    expect(retrieved.text).toBe('Updated content');
  });

  test('returns 404 for a nonexistent fragment', async () => {
    const res = await request(app)
      .put('/v1/fragments/nonexistent-id')
      .auth(email, password)
      .set('Content-Type', 'text/plain')
      .send('Updated content');

    expect(res.statusCode).toBe(404);
  });

  test('rejects changing the fragment type', async () => {
    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/plain')
      .send('Original content');

    const id = created.body.fragment.id;

    const res = await request(app)
      .put(`/v1/fragments/${id}`)
      .auth(email, password)
      .set('Content-Type', 'application/json')
      .send('{"message":"Updated"}');

    expect(res.statusCode).toBe(400);
  });

  test('prevents another user from updating a fragment', async () => {
    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/plain')
      .send('Private content');

    const id = created.body.fragment.id;

    const res = await request(app)
      .put(`/v1/fragments/${id}`)
      .auth('test-user2@fragments-testing.com', 'test-password2')
      .set('Content-Type', 'text/plain')
      .send('Unauthorized update');

    expect(res.statusCode).toBe(404);
  });
  test('rejects changing the fragment charset', async () => {
    const email = 'test-user1@fragments-testing.com';
    const password = 'test-password1';

    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/plain; charset=utf-8')
      .send('Original content');

    expect(created.statusCode).toBe(201);

    const id = created.body.fragment.id;

    const updated = await request(app)
      .put(`/v1/fragments/${id}`)
      .auth(email, password)
      .set('Content-Type', 'text/plain; charset=iso-8859-1')
      .send('Updated content');

    expect(updated.statusCode).toBe(400);

    const original = await request(app).get(`/v1/fragments/${id}`).auth(email, password);

    expect(original.statusCode).toBe(200);
    expect(original.text).toBe('Original content');
  });
  test('rejects an unsupported replacement type with 400', async () => {
    const created = await request(app)
      .post('/v1/fragments')
      .auth('test-user1@fragments-testing.com', 'test-password1')
      .set('Content-Type', 'text/plain')
      .send('Original content');

    expect(created.statusCode).toBe(201);

    const id = created.body.fragment.id;

    const updated = await request(app)
      .put(`/v1/fragments/${id}`)
      .auth('test-user1@fragments-testing.com', 'test-password1')
      .set('Content-Type', 'application/xml')
      .send('<data>Updated content</data>');

    expect(updated.statusCode).toBe(400);

    const original = await request(app)
      .get(`/v1/fragments/${id}`)
      .auth('test-user1@fragments-testing.com', 'test-password1');

    expect(original.statusCode).toBe(200);
    expect(original.text).toBe('Original content');
  });
});
