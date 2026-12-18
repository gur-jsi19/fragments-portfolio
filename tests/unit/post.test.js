const request = require('supertest');
const app = require('../../src/app');

describe('POST /v1/fragments', () => {
  test('authenticated users can create a plain text fragment', async () => {
    const res = await request(app)
      .post('/v1/fragments')
      .auth('test-user1@fragments-testing.com', 'test-password1')
      .set('Content-Type', 'text/plain')
      .send('Hello World');

    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe('ok');
    expect(res.body.fragment.type).toBe('text/plain');
    expect(res.body.fragment.size).toBe(11);
    expect(res.body.fragment.id).toBeDefined();
  });
  test('POST response includes a Location header', async () => {
    const res = await request(app)
      .post('/v1/fragments')
      .auth('test-user1@fragments-testing.com', 'test-password1')
      .set('Content-Type', 'text/plain')
      .send('Testing Location header');

    expect(res.statusCode).toBe(201);

    expect(res.headers.location).toMatch(new RegExp(`/v1/fragments/${res.body.fragment.id}$`));

    expect(() => new URL(res.headers.location)).not.toThrow();
  });
  test('unauthenticated users cannot create fragments', async () => {
    const res = await request(app)
      .post('/v1/fragments')
      .set('Content-Type', 'text/plain')
      .send('Hello World');

    expect(res.statusCode).toBe(401);
  });
  test('unsupported content types return 415', async () => {
    const res = await request(app)
      .post('/v1/fragments')
      .auth('test-user1@fragments-testing.com', 'test-password1')
      .set('Content-Type', 'application/pdf')
      .send(Buffer.from('fake pdf content'));

    expect(res.statusCode).toBe(415);
  });
  test('empty fragment data returns 400', async () => {
    const res = await request(app)
      .post('/v1/fragments')
      .auth('test-user1@fragments-testing.com', 'test-password1')
      .set('Content-Type', 'text/plain')
      .send('');

    expect(res.statusCode).toBe(400);
    expect(res.body.status).toBe('error');
    expect(res.body.error.code).toBe(400);
  });
});
