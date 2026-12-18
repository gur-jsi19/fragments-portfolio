describe('authentication configuration', () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = originalEnv;
    jest.resetModules();
  });

  test('throws if Cognito and Basic Auth are both configured', () => {
    jest.resetModules();

    process.env = {
      ...originalEnv,
      AWS_COGNITO_POOL_ID: 'test-pool',
      AWS_COGNITO_CLIENT_ID: 'test-client',
      HTPASSWD_FILE: '.htpasswd',
    };

    expect(() => {
      require('../../src/auth');
    }).toThrow(
      'env contains configuration for both AWS Cognito and HTTP Basic Auth. Only one is allowed.'
    );
  });
  test('throws if no authentication is configured', () => {
    jest.resetModules();

    process.env = {
      ...originalEnv,
      AWS_COGNITO_POOL_ID: '',
      AWS_COGNITO_CLIENT_ID: '',
      HTPASSWD_FILE: '',
    };

    expect(() => {
      require('../../src/auth');
    }).toThrow('missing env vars: no authorization configuration found');
  });
  test('uses Cognito authentication when configured', () => {
    jest.resetModules();

    process.env = {
      ...originalEnv,
      AWS_COGNITO_POOL_ID: 'us-east-2_testpool',
      AWS_COGNITO_CLIENT_ID: 'test-client',
      HTPASSWD_FILE: '',
      NODE_ENV: 'test',
    };

    const mockAuthenticate = jest.fn();
    const mockStrategy = jest.fn();

    jest.doMock('../../src/auth/cognito', () => ({
      authenticate: mockAuthenticate,
      strategy: mockStrategy,
    }));

    try {
      const auth = require('../../src/auth');

      expect(auth.authenticate).toBe(mockAuthenticate);
      expect(auth.strategy).toBe(mockStrategy);
    } finally {
      jest.dontMock('../../src/auth/cognito');
    }
  });

  test('Basic Auth throws when HTPASSWD_FILE is missing', () => {
    jest.resetModules();

    const originalFile = process.env.HTPASSWD_FILE;

    try {
      delete process.env.HTPASSWD_FILE;

      expect(() => {
        require('../../src/auth/basic-auth');
      }).toThrow('missing expected env var: HTPASSWD_FILE');
    } finally {
      if (originalFile === undefined) {
        delete process.env.HTPASSWD_FILE;
      } else {
        process.env.HTPASSWD_FILE = originalFile;
      }
    }
  });

  test('authentication middleware handles unexpected Passport errors', () => {
    jest.isolateModules(() => {
      const mockAuthenticate = jest.fn((strategy, options, callback) => {
        return () => {
          callback(new Error('Authentication failed internally'), null);
        };
      });

      jest.doMock('passport', () => ({
        authenticate: mockAuthenticate,
      }));

      try {
        const authorize = require('../../src/auth/auth-middleware');

        const req = {};
        const res = {};
        const next = jest.fn();

        authorize('http')(req, res, next);

        expect(next).toHaveBeenCalledWith({
          status: 'error',
          error: {
            code: 500,
            message: 'Unable to authenticate user',
          },
        });
      } finally {
        jest.dontMock('passport');
      }
    });
  });
});
