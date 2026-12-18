const request = require('supertest');
const app = require('../../src/app');
const { Fragment } = require('../../src/model/fragment');

describe('GET /v1/fragments/:id', () => {
  test('authenticated users can retrieve their fragment data', async () => {
    const email = 'test-user1@fragments-testing.com';
    const password = 'test-password1';
    const content = 'Hello from GET by ID test';

    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/plain')
      .send(content);

    expect(created.statusCode).toBe(201);

    const fragmentId = created.body.fragment.id;

    const res = await request(app).get(`/v1/fragments/${fragmentId}`).auth(email, password);

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/plain/);
    expect(res.text).toBe(content);
  });
  test('requesting a nonexistent fragment returns 404', async () => {
    const res = await request(app)
      .get('/v1/fragments/nonexistent-fragment-id')
      .auth('test-user1@fragments-testing.com', 'test-password1');

    expect(res.statusCode).toBe(404);
    expect(res.body.status).toBe('error');
    expect(res.body.error.code).toBe(404);
  });
  test('users cannot access fragments belonging to another user', async () => {
    const created = await request(app)
      .post('/v1/fragments')
      .auth('test-user1@fragments-testing.com', 'test-password1')
      .set('Content-Type', 'text/plain')
      .send('Private fragment data');

    expect(created.statusCode).toBe(201);

    const fragmentId = created.body.fragment.id;

    const res = await request(app)
      .get(`/v1/fragments/${fragmentId}`)
      .auth('test-user2@fragments-testing.com', 'test-password2');

    expect(res.statusCode).toBe(404);
    expect(res.body.status).toBe('error');
  });
  test('returns 404 if fragment metadata exists but data is missing', async () => {
    const hash = require('../../src/hash');
    const ownerId = hash('test-user1@fragments-testing.com');

    const fragment = new Fragment({
      ownerId,
      type: 'text/plain',
    });

    await fragment.save();

    const res = await request(app)
      .get(`/v1/fragments/${fragment.id}`)
      .auth('test-user1@fragments-testing.com', 'test-password1');

    expect(res.statusCode).toBe(404);
    expect(res.body.status).toBe('error');
    expect(res.body.error.code).toBe(404);
  });

  test('returns 500 when retrieving a fragment causes an unexpected error', async () => {
    const { Fragment } = require('../../src/model/fragment');

    const spy = jest
      .spyOn(Fragment, 'byId')
      .mockRejectedValue(new Error('Unexpected database error'));

    try {
      const res = await request(app)
        .get('/v1/fragments/test-error-id')
        .auth('test-user1@fragments-testing.com', 'test-password1');

      expect(res.statusCode).toBe(500);
      expect(res.body.status).toBe('error');
      expect(res.body.error.code).toBe(500);
    } finally {
      spy.mockRestore();
    }
  });

  test('converts Markdown to HTML without changing the original data', async () => {
    const email = 'test-user1@fragments-testing.com';
    const password = 'test-password1';
    const content = '# Hello Markdown\n\n**This is bold.**';

    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/markdown')
      .send(content);

    expect(created.statusCode).toBe(201);

    const fragmentId = created.body.fragment.id;

    // Request the fragment converted to HTML
    const htmlResponse = await request(app)
      .get(`/v1/fragments/${fragmentId}`)
      .auth(email, password)
      .set('Accept', 'text/html');

    expect(htmlResponse.statusCode).toBe(200);
    expect(htmlResponse.headers['content-type']).toMatch(/text\/html/);
    expect(htmlResponse.headers['vary']).toMatch(/Accept/i);
    expect(htmlResponse.text).toContain('<h1>Hello Markdown</h1>');
    expect(htmlResponse.text).toContain('<strong>This is bold.</strong>');

    // The original Markdown should still be stored
    const originalResponse = await request(app)
      .get(`/v1/fragments/${fragmentId}`)
      .auth(email, password)
      .set('Accept', 'text/markdown');

    expect(originalResponse.statusCode).toBe(200);
    expect(originalResponse.headers['content-type']).toMatch(/text\/markdown/);
    expect(originalResponse.text).toBe(content);
  });

  test('returns 406 when the requested format is unsupported', async () => {
    const email = 'test-user1@fragments-testing.com';
    const password = 'test-password1';

    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/plain')
      .send('Plain text fragment');

    expect(created.statusCode).toBe(201);

    const fragmentId = created.body.fragment.id;

    const res = await request(app)
      .get(`/v1/fragments/${fragmentId}`)
      .auth(email, password)
      .set('Accept', 'image/png');

    expect(res.statusCode).toBe(406);
    expect(res.body.status).toBe('error');
    expect(res.body.error.code).toBe(406);
    expect(res.headers['vary']).toMatch(/Accept/i);
  });
});
