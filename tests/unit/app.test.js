// tests/unit/app.test.js

const request = require('supertest');
const app = require('../../src/app');

describe('404 handler', () => {
  test('returns HTTP 404 for an unknown route', async () => {
    const res = await request(app).get('/this-route-does-not-exist');

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({
      status: 'error',
      error: {
        message: 'not found',
        code: 404,
      },
    });
  });
});

test('returns 500 when an unexpected server error occurs', async () => {
  const { Fragment } = require('../../src/model/fragment');

  const spy = jest.spyOn(Fragment, 'byUser').mockRejectedValue(new Error('Test server error'));

  try {
    const res = await request(app)
      .get('/v1/fragments')
      .auth('test-user1@fragments-testing.com', 'test-password1');

    expect(res.statusCode).toBe(500);
    expect(res.body.status).toBe('error');
    expect(res.body.error.code).toBe(500);
  } finally {
    spy.mockRestore();
  }
});

test('handles errors with a custom HTTP status and no message', async () => {
  const { Fragment } = require('../../src/model/fragment');

  const error = new Error();
  error.status = 400;

  const spy = jest.spyOn(Fragment, 'byUser').mockRejectedValue(error);

  try {
    const res = await request(app)
      .get('/v1/fragments')
      .auth('test-user1@fragments-testing.com', 'test-password1');

    expect(res.statusCode).toBe(400);
    expect(res.body.status).toBe('error');
    expect(res.body.error.code).toBe(400);
    expect(res.body.error.message).toBe('unable to process request');
  } finally {
    spy.mockRestore();
  }
});
