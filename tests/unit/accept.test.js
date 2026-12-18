const request = require('supertest');
const app = require('../../src/app');

const email = 'test-user1@fragments-testing.com';
const password = 'test-password1';

describe('Accept header content negotiation', () => {
  let fragmentId;

  beforeAll(async () => {
    const response = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'text/markdown')
      .send('# Hello World');

    expect(response.statusCode).toBe(201);

    fragmentId = response.body.fragment.id;
  });

  const cases = [
    ['returns original format without Accept', null, 'text/markdown'],
    ['returns original format for wildcard', '*/*', 'text/markdown'],
    ['returns original format for text wildcard', 'text/*', 'text/markdown'],
    ['returns explicitly requested original format', 'text/markdown', 'text/markdown'],
    ['returns HTML when requested', 'text/html', 'text/html'],
    ['returns plain text when requested', 'text/plain', 'text/plain'],
    ['prefers the highest quality value', 'text/html;q=0.9, text/plain;q=0.5', 'text/html'],
    [
      'respects quality regardless of client order',
      'text/html;q=0.4, text/plain;q=0.9',
      'text/plain',
    ],
    ['respects client order for equal quality', 'text/html;q=0.8, text/plain;q=0.8', 'text/html'],
    ['respects reversed client order', 'text/plain;q=0.8, text/html;q=0.8', 'text/plain'],
    ['prefers specific media ranges', 'text/*;q=0.8, text/html;q=0.8', 'text/html'],
    ['ignores formats with zero quality', 'text/html;q=0, text/plain;q=0.8', 'text/plain'],
    ['falls back to a supported format', 'image/png;q=1, text/html;q=0.5', 'text/html'],
    ['matches media types with charset parameters', 'text/plain; charset=utf-8', 'text/plain'],
  ];

  test.each(cases)('%s', async (description, accept, expectedType) => {
    const req = request(app).get(`/v1/fragments/${fragmentId}`).auth(email, password);

    if (accept !== null) {
      req.set('Accept', accept);
    }

    const response = await req;

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain(expectedType);
    expect(response.headers.vary).toMatch(/Accept/i);
  });

  test.each([
    'image/png',
    'application/json',
    'text/html;q=0',
    'text/html;q=0, text/plain;q=0',
    '*/*;q=0',
  ])('returns 406 for unacceptable format: %s', async (accept) => {
    const response = await request(app)
      .get(`/v1/fragments/${fragmentId}`)
      .auth(email, password)
      .set('Accept', accept);

    expect(response.statusCode).toBe(406);
    expect(response.body.status).toBe('error');
    expect(response.body.error.code).toBe(406);
    expect(response.headers.vary).toMatch(/Accept/i);
  });
});
