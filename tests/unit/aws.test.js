const { Readable } = require('stream');

const { PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');

const { PutCommand, GetCommand, QueryCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');

// Use fake credentials and local endpoints for unit testing.
const originalEnv = process.env;

process.env = {
  ...originalEnv,
  AWS_REGION: 'us-east-1',
  AWS_ACCESS_KEY_ID: 'test',
  AWS_SECRET_ACCESS_KEY: 'test',
  AWS_SESSION_TOKEN: 'test-token',
  AWS_S3_BUCKET_NAME: 'fragments',
  AWS_DYNAMODB_TABLE_NAME: 'fragments',
  AWS_S3_ENDPOINT_URL: 'http://localhost:4566',
  AWS_DYNAMODB_ENDPOINT_URL: 'http://localhost:8000',
};

const s3Client = require('../../src/model/data/aws/s3Client');
const ddbDocClient = require('../../src/model/data/aws/ddbDocClient');

const {
  writeFragment,
  readFragment,
  writeFragmentData,
  readFragmentData,
  listFragments,
  deleteFragment,
} = require('../../src/model/data');

const ownerId = 'test-owner';
const id = 'test-fragment';

const fragment = {
  ownerId,
  id,
  type: 'text/plain',
  size: 5,
};

let s3Send;
let ddbSend;

beforeEach(() => {
  s3Send = jest.spyOn(s3Client, 'send').mockResolvedValue({});
  ddbSend = jest.spyOn(ddbDocClient, 'send').mockResolvedValue({});
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(() => {
  process.env = originalEnv;
});

describe('AWS fragment data storage', () => {
  test('writes fragment metadata to DynamoDB', async () => {
    await writeFragment(fragment);

    const command = ddbSend.mock.calls[0][0];

    expect(command).toBeInstanceOf(PutCommand);
    expect(command.input).toEqual({
      TableName: 'fragments',
      Item: fragment,
    });
  });

  test('reads fragment metadata from DynamoDB', async () => {
    ddbSend.mockResolvedValue({ Item: fragment });

    const result = await readFragment(ownerId, id);

    expect(result).toEqual(fragment);

    const command = ddbSend.mock.calls[0][0];

    expect(command).toBeInstanceOf(GetCommand);
    expect(command.input.Key).toEqual({ ownerId, id });
  });

  test('returns undefined for missing metadata', async () => {
    ddbSend.mockResolvedValue({});

    expect(await readFragment(ownerId, id)).toBeUndefined();
  });

  test('handles DynamoDB write errors', async () => {
    ddbSend.mockRejectedValue(new Error('DynamoDB error'));

    await expect(writeFragment(fragment)).rejects.toThrow('DynamoDB error');
  });

  test('handles DynamoDB read errors', async () => {
    ddbSend.mockRejectedValue(new Error('DynamoDB error'));

    await expect(readFragment(ownerId, id)).rejects.toThrow('DynamoDB error');
  });

  test('writes fragment data to S3', async () => {
    const data = Buffer.from('hello');

    await writeFragmentData(ownerId, id, data);

    const command = s3Send.mock.calls[0][0];

    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command.input).toEqual({
      Bucket: 'fragments',
      Key: `${ownerId}/${id}`,
      Body: data,
    });
  });

  test('reads fragment data from S3 as a Buffer', async () => {
    s3Send.mockResolvedValue({
      Body: Readable.from([Buffer.from('hel'), Buffer.from('lo')]),
    });

    const data = await readFragmentData(ownerId, id);

    expect(data).toEqual(Buffer.from('hello'));

    const command = s3Send.mock.calls[0][0];

    expect(command).toBeInstanceOf(GetObjectCommand);
    expect(command.input.Key).toBe(`${ownerId}/${id}`);
  });

  test('handles S3 upload errors', async () => {
    s3Send.mockRejectedValue(new Error('S3 error'));

    await expect(writeFragmentData(ownerId, id, Buffer.from('hello'))).rejects.toThrow(
      'unable to upload fragment data'
    );
  });

  test('handles S3 read errors', async () => {
    s3Send.mockRejectedValue(new Error('S3 error'));

    await expect(readFragmentData(ownerId, id)).rejects.toThrow('unable to read fragment data');
  });

  test('handles S3 stream errors', async () => {
    const stream = new Readable({
      read() {
        this.destroy(new Error('Stream error'));
      },
    });

    s3Send.mockResolvedValue({ Body: stream });

    await expect(readFragmentData(ownerId, id)).rejects.toThrow('unable to read fragment data');
  });

  test('lists fragment IDs for a user', async () => {
    ddbSend.mockResolvedValue({
      Items: [{ id: 'one' }, { id: 'two' }],
    });

    const result = await listFragments(ownerId);

    expect(result).toEqual(['one', 'two']);

    const command = ddbSend.mock.calls[0][0];

    expect(command).toBeInstanceOf(QueryCommand);
    expect(command.input.ProjectionExpression).toBe('id');
    expect(command.input.ExpressionAttributeValues).toEqual({
      ':ownerId': ownerId,
    });
  });

  test('lists expanded fragment metadata', async () => {
    ddbSend.mockResolvedValue({
      Items: [fragment],
    });

    const result = await listFragments(ownerId, true);

    expect(result).toEqual([fragment]);

    const command = ddbSend.mock.calls[0][0];

    expect(command.input.ProjectionExpression).toBeUndefined();
  });

  test('returns an empty list when no fragments exist', async () => {
    ddbSend.mockResolvedValue({});

    expect(await listFragments(ownerId)).toEqual([]);
  });

  test('handles DynamoDB query errors', async () => {
    ddbSend.mockRejectedValue(new Error('Query failed'));

    await expect(listFragments(ownerId)).rejects.toThrow('Query failed');
  });

  test('deletes fragment data and metadata', async () => {
    await deleteFragment(ownerId, id);

    const s3Command = s3Send.mock.calls[0][0];
    const ddbCommand = ddbSend.mock.calls[0][0];

    expect(s3Command).toBeInstanceOf(DeleteObjectCommand);
    expect(s3Command.input.Key).toBe(`${ownerId}/${id}`);

    expect(ddbCommand).toBeInstanceOf(DeleteCommand);
    expect(ddbCommand.input.Key).toEqual({ ownerId, id });
  });

  test('handles S3 deletion errors', async () => {
    s3Send.mockRejectedValue(new Error('Delete failed'));

    await expect(deleteFragment(ownerId, id)).rejects.toThrow('unable to delete fragment');

    expect(ddbSend).not.toHaveBeenCalled();
  });

  test('handles DynamoDB deletion errors', async () => {
    ddbSend.mockRejectedValue(new Error('Delete failed'));

    await expect(deleteFragment(ownerId, id)).rejects.toThrow('unable to delete fragment');
  });
});
