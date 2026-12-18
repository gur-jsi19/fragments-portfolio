const request = require('supertest');
const sharp = require('sharp');
const app = require('../../src/app');
const { Fragment } = require('../../src/model/fragment');

const email = 'test-user1@fragments-testing.com';
const password = 'test-password1';

// Generate a small test image using Sharp
async function createImage(format) {
  return sharp({
    create: {
      width: 10,
      height: 10,
      channels: 3,
      background: { r: 255, g: 0, b: 0 },
    },
  })
    .toFormat(format)
    .toBuffer();
}

describe('Image fragment support', () => {
  test('PNG and JPEG are supported fragment types', () => {
    expect(Fragment.isSupportedType('image/png')).toBe(true);
    expect(Fragment.isSupportedType('image/jpeg')).toBe(true);
  });

  test('unsupported MIME types are rejected', () => {
    expect(Fragment.isSupportedType('image/unknown')).toBe(false);
    expect(Fragment.isSupportedType('text/unknown')).toBe(false);
    expect(Fragment.isSupportedType(null)).toBe(false);
    expect(Fragment.isSupportedType('invalid')).toBe(false);
  });

  test.each([
    ['png', 'jpeg'],
    ['jpeg', 'png'],
  ])('creates a %s fragment and converts it to %s', async (source, target) => {
    const image = await createImage(source);

    // Create the original image fragment
    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', `image/${source}`)
      .send(image);

    expect(created.statusCode).toBe(201);
    expect(created.body.fragment.type).toBe(`image/${source}`);
    expect(created.body.fragment.size).toBe(image.length);

    const id = created.body.fragment.id;

    // Retrieve the converted image
    const converted = await request(app)
      .get(`/v1/fragments/${id}`)
      .auth(email, password)
      .set('Accept', `image/${target}`);

    expect(converted.statusCode).toBe(200);
    expect(converted.headers['content-type']).toMatch(`image/${target}`);

    // Verify that the image was actually converted
    const metadata = await sharp(converted.body).metadata();

    expect(metadata.format).toBe(target);
    expect(metadata.width).toBe(10);
    expect(metadata.height).toBe(10);

    // Verify that the original image is unchanged
    const original = await request(app)
      .get(`/v1/fragments/${id}`)
      .auth(email, password)
      .set('Accept', `image/${source}`);

    expect(original.statusCode).toBe(200);
    expect(original.body).toEqual(image);
  });

  test('rejects unsupported image conversions', async () => {
    const image = await createImage('png');

    const created = await request(app)
      .post('/v1/fragments')
      .auth(email, password)
      .set('Content-Type', 'image/png')
      .send(image);

    expect(created.statusCode).toBe(201);

    const id = created.body.fragment.id;

    const response = await request(app)
      .get(`/v1/fragments/${id}`)
      .auth(email, password)
      .set('Accept', 'application/json');

    expect(response.statusCode).toBe(406);
  });
});
