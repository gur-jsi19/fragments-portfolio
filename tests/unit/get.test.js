const request = require('supertest');

const app = require('../../src/app');

describe('GET /v1/fragments', () => {
  // Unauthenticated requests should be denied
  test('unauthenticated requests are denied', () => request(app).get('/v1/fragments').expect(401));

  // Incorrect credentials should be denied
  test('incorrect credentials are denied', () =>
    request(app).get('/v1/fragments').auth('invalid@email.com', 'incorrect_password').expect(401));

  // Authenticated users receive a fragments array
  test('authenticated users get a fragments array', async () => {
    const res = await request(app)
      .get('/v1/fragments')
      .auth('test-user1@fragments-testing.com', 'test-password1');

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(Array.isArray(res.body.fragments)).toBe(true);
  });

  // Default GET returns saved fragment IDs
  test('authenticated users can retrieve their saved fragment IDs', async () => {
    const email = 'test-user1@fragments-testing.com';
    const password = 'test-password1';

    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/plain')
      .send('Hello from GET test');

    expect(created.statusCode).toBe(201);

    const fragmentId = created.body.fragment.id;

    const res = await request(app).get('/v1/fragments').auth(email, password);

    expect(res.statusCode).toBe(200);
    expect(res.body.fragments).toContain(fragmentId);
  });

  // Assignment 2: expand=1 returns full metadata
  test('GET ?expand=1 returns expanded fragment metadata', async () => {
    const email = 'test-user1@fragments-testing.com';
    const password = 'test-password1';
    const content = 'Testing expanded fragment metadata';

    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/plain')
      .send(content);

    expect(created.statusCode).toBe(201);

    const fragmentId = created.body.fragment.id;

    const res = await request(app).get('/v1/fragments?expand=1').auth(email, password);

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(Array.isArray(res.body.fragments)).toBe(true);

    const fragment = res.body.fragments.find((item) => item.id === fragmentId);

    expect(fragment).toBeDefined();
    expect(fragment).toEqual(
      expect.objectContaining({
        id: fragmentId,
        type: 'text/plain',
        size: Buffer.byteLength(content),
      })
    );

    expect(fragment.ownerId).toBeDefined();
    expect(fragment.created).toBeDefined();
    expect(fragment.updated).toBeDefined();
  });

  // expand=0 should still return IDs, not metadata
  test('GET ?expand=0 returns fragment IDs', async () => {
    const email = 'test-user1@fragments-testing.com';
    const password = 'test-password1';

    const res = await request(app).get('/v1/fragments?expand=0').auth(email, password);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.fragments)).toBe(true);

    res.body.fragments.forEach((fragment) => {
      expect(typeof fragment).toBe('string');
    });
  });
});
