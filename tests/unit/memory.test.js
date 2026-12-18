const {
  writeFragment,
  readFragment,
  writeFragmentData,
  readFragmentData,
} = require('../../src/model/data/memory');

describe('memory database', () => {
  test('writeFragment() stores fragment metadata', async () => {
    const fragment = {
      id: 'test-fragment-1',
      ownerId: 'test-user-1',
      type: 'text/plain',
      size: 5,
    };

    const result = await writeFragment(fragment);

    expect(result).toBeUndefined();

    const savedFragment = await readFragment(fragment.ownerId, fragment.id);
    expect(savedFragment).toEqual(fragment);
  });
  test('readFragment() returns undefined for a missing fragment', async () => {
    const result = await readFragment('unknown-user', 'unknown-fragment');

    expect(result).toBeUndefined();
  });
  test('writeFragmentData() stores and reads fragment data', async () => {
    const ownerId = 'test-user-data';
    const id = 'test-fragment-data';
    const buffer = Buffer.from('Hello World');

    const result = await writeFragmentData(ownerId, id, buffer);
    expect(result).toBeUndefined();

    const savedData = await readFragmentData(ownerId, id);

    expect(Buffer.isBuffer(savedData)).toBe(true);
    expect(savedData.toString()).toBe('Hello World');
  });
  test('readFragmentData() returns undefined for missing data', async () => {
    const result = await readFragmentData('missing-user', 'missing-fragment');

    expect(result).toBeUndefined();
  });
  test('users cannot read each others fragment metadata', async () => {
    const fragment = {
      id: 'private-fragment',
      ownerId: 'user-one',
      type: 'text/plain',
      size: 5,
    };

    await writeFragment(fragment);

    const result = await readFragment('user-two', fragment.id);

    expect(result).toBeUndefined();
  });
});
