const request = require('supertest');
const sharp = require('sharp');
const yaml = require('js-yaml');
const app = require('../../src/app');

const email = 'test-user1@fragments-testing.com';
const password = 'test-password1';

const imageFormats = ['png', 'jpeg', 'webp', 'gif', 'avif'];

// Read responses as raw bytes, regardless of content type.
function binaryParser(res, callback) {
  const chunks = [];

  res.on('data', (chunk) => chunks.push(chunk));
  res.on('end', () => callback(null, Buffer.concat(chunks)));
  res.on('error', callback);
}

// Create a fragment and return its metadata.
async function createFragment(type, data) {
  const payload =
    type === 'application/json' && Buffer.isBuffer(data) ? data.toString('utf8') : data;

  const response = await request(app)
    .post('/v1/fragments')
    .auth(email, password)
    .set('Content-Type', type)
    .send(payload);

  expect(response.statusCode).toBe(201);
  expect(response.body.fragment.type).toBe(type);
  expect(response.body.fragment.size).toBe(data.length);

  return response.body.fragment;
}

// Retrieve a fragment in a requested format.
async function getFragment(id, type) {
  return request(app)
    .get(`/v1/fragments/${id}`)
    .auth(email, password)
    .set('Accept', type)
    .buffer(true)
    .parse(binaryParser);
}

// Retrieve stored fragment metadata.
async function getMetadata(id) {
  const response = await request(app).get(`/v1/fragments/${id}/info`).auth(email, password);

  expect(response.statusCode).toBe(200);

  return response.body.fragment;
}

describe('Text and data fragment conversions', () => {
  const cases = [
    ['text/plain', 'text/plain', 'Hello world', 'Hello world'],

    ['text/markdown', 'text/markdown', '**Hello**', '**Hello**'],
    ['text/markdown', 'text/html', '**Hello**', '<strong>Hello</strong>'],
    ['text/markdown', 'text/plain', '**Hello**', 'Hello'],

    ['text/html', 'text/html', '<p>Hello</p>', '<p>Hello</p>'],
    ['text/html', 'text/plain', '<p>Hello</p>', 'Hello'],

    ['text/csv', 'text/csv', 'name,age\nGuri,22', 'name,age\nGuri,22'],
    ['text/csv', 'text/plain', 'name,age\nGuri,22', 'name,age\nGuri,22'],
    ['text/csv', 'application/json', 'name,age\nGuri,22', '[{"name":"Guri","age":"22"}]'],

    ['application/json', 'application/json', '{"name":"Guri"}', '{"name":"Guri"}'],
    ['application/json', 'application/yaml', '{"name":"Guri"}', 'name: Guri'],
    ['application/json', 'text/plain', '{"name":"Guri"}', '{"name":"Guri"}'],

    ['application/yaml', 'application/yaml', 'name: Guri', 'name: Guri'],
    ['application/yaml', 'text/plain', 'name: Guri', 'name: Guri'],
  ];

  test.each(cases)('%s to %s', async (source, target, input, expected) => {
    const originalData = Buffer.from(input);

    const fragment = await createFragment(source, originalData);
    const before = await getMetadata(fragment.id);

    const response = await getFragment(fragment.id, target);

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain(target);
    expect(response.headers.vary).toMatch(/Accept/i);
    expect(Number(response.headers['content-length'])).toBe(response.body.length);

    const output = response.body.toString('utf8');

    if (target === 'application/yaml') {
      expect(yaml.load(output)).toEqual(yaml.load(expected));
    } else if (target === 'application/json') {
      expect(JSON.parse(output)).toEqual(JSON.parse(expected));
    } else if (source === 'text/markdown' && target === 'text/html') {
      expect(output).toContain(expected);
    } else {
      expect(output).toBe(expected);
    }

    // Conversion must not modify the original data.
    const original = await getFragment(fragment.id, source);

    expect(original.statusCode).toBe(200);
    expect(original.body).toEqual(originalData);

    // Conversion must not modify the stored metadata.
    const after = await getMetadata(fragment.id);

    expect(after).toEqual(before);
  });
});

describe('All supported image conversions', () => {
  const combinations = imageFormats.flatMap((source) =>
    imageFormats.map((target) => [source, target])
  );

  test.each(combinations)('%s to %s', async (source, target) => {
    const originalData = await sharp({
      create: {
        width: 10,
        height: 10,
        channels: 3,
        background: 'red',
      },
    })
      .toFormat(source)
      .toBuffer();

    const fragment = await createFragment(`image/${source}`, originalData);

    const before = await getMetadata(fragment.id);

    const response = await getFragment(fragment.id, `image/${target}`);

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain(`image/${target}`);
    expect(response.headers.vary).toMatch(/Accept/i);
    expect(Number(response.headers['content-length'])).toBe(response.body.length);

    const metadata = await sharp(response.body).metadata();

    // Sharp identifies AVIF as HEIF with AV1 compression.
    if (target === 'avif') {
      expect(metadata.format).toBe('heif');
      expect(metadata.compression).toBe('av1');
    } else {
      expect(metadata.format).toBe(target);
    }

    expect(metadata.width).toBe(10);
    expect(metadata.height).toBe(10);

    // Verify original image data is unchanged.
    const original = await getFragment(fragment.id, `image/${source}`);

    expect(original.statusCode).toBe(200);
    expect(original.body).toEqual(originalData);

    // Verify original metadata is unchanged.
    const after = await getMetadata(fragment.id);

    expect(after).toEqual(before);
  });
});
