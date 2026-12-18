const request = require('supertest');
const app = require('../../src/app');

describe('DELETE /v1/fragments/:id', () => {
  const email = 'test-user1@fragments-testing.com';
  const password = 'test-password1';

  test('deletes an existing fragment successfully', async () => {
    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/plain')
      .send('Fragment to delete');

    expect(created.statusCode).toBe(201);

    const id = created.body.fragment.id;

    const deleted = await request(app).delete(`/v1/fragments/${id}`).auth(email, password);

    expect(deleted.statusCode).toBe(204);
    expect(deleted.text).toBe('');

    // Confirm the fragment data is gone
    const retrieved = await request(app).get(`/v1/fragments/${id}`).auth(email, password);

    expect(retrieved.statusCode).toBe(404);

    // Confirm its metadata is also gone
    const metadata = await request(app).get(`/v1/fragments/${id}/metadata`).auth(email, password);

    expect(metadata.statusCode).toBe(404);
  });

  test('returns 404 for a nonexistent fragment', async () => {
    const res = await request(app).delete('/v1/fragments/nonexistent-id').auth(email, password);

    expect(res.statusCode).toBe(404);
    expect(res.body.status).toBe('error');
    expect(res.body.error.code).toBe(404);
  });

  test('prevents users from deleting another user fragment', async () => {
    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/plain')
      .send('Private fragment');

    expect(created.statusCode).toBe(201);

    const id = created.body.fragment.id;

    const res = await request(app)
      .delete(`/v1/fragments/${id}`)
      .auth('test-user2@fragments-testing.com', 'test-password2');

    expect(res.statusCode).toBe(404);

    // Original owner should still have access
    const retrieved = await request(app).get(`/v1/fragments/${id}`).auth(email, password);

    expect(retrieved.statusCode).toBe(200);
    expect(retrieved.text).toBe('Private fragment');
  });

  test('rejects unauthenticated DELETE requests', async () => {
    const res = await request(app).delete('/v1/fragments/some-fragment-id');

    expect(res.statusCode).toBe(401);
  });
});
