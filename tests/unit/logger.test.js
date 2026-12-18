describe('logger configuration', () => {
  afterEach(() => {
    jest.resetModules();
    jest.restoreAllMocks();
  });

  test('uses pino-pretty when log level is debug', () => {
    jest.resetModules();

    jest.isolateModules(() => {
      const mockPino = jest.fn(() => ({}));

      jest.doMock('pino', () => mockPino);

      const originalLevel = process.env.FRAGMENTS_LOG_LEVEL;

      try {
        process.env.FRAGMENTS_LOG_LEVEL = 'debug';

        require('../../src/logger');

        expect(mockPino).toHaveBeenCalledWith({
          level: 'debug',
          transport: {
            target: 'pino-pretty',
            options: {
              colorize: true,
            },
          },
        });
      } finally {
        if (originalLevel === undefined) {
          delete process.env.FRAGMENTS_LOG_LEVEL;
        } else {
          process.env.FRAGMENTS_LOG_LEVEL = originalLevel;
        }
      }
    });
  });

  test('uses info as the default log level', () => {
    jest.resetModules();

    jest.isolateModules(() => {
      const mockPino = jest.fn(() => ({}));
      jest.doMock('pino', () => mockPino);

      const originalLevel = process.env.FRAGMENTS_LOG_LEVEL;

      try {
        delete process.env.FRAGMENTS_LOG_LEVEL;

        require('../../src/logger');

        expect(mockPino).toHaveBeenCalledWith({
          level: 'info',
        });
      } finally {
        if (originalLevel === undefined) {
          delete process.env.FRAGMENTS_LOG_LEVEL;
        } else {
          process.env.FRAGMENTS_LOG_LEVEL = originalLevel;
        }
      }
    });
  });
});
