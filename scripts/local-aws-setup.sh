#!/bin/sh

# Setup steps for working with MiniStack and DynamoDB local instead of AWS.
# Assumes AWS CLI is installed and both services are running.

# Setup AWS environment variables
echo "Setting AWS environment variables for MiniStack"

echo "AWS_ACCESS_KEY_ID=test"
export AWS_ACCESS_KEY_ID=test

echo "AWS_SECRET_ACCESS_KEY=test"
export AWS_SECRET_ACCESS_KEY=test

export AWS_DEFAULT_REGION=us-east-1
echo "AWS_DEFAULT_REGION=us-east-1"

# Wait for MiniStack S3 to be ready
echo "Waiting for MiniStack S3..."
until curl --silent http://localhost:4566/_ministack/health | grep -Eq '"s3"[[:space:]]*:[[:space:]]*"(running|available)"'
do
  sleep 5
done
echo "MiniStack S3 Ready"

# Create our S3 bucket with MiniStack
echo "Creating MiniStack S3 bucket: fragments"
aws --endpoint-url=http://localhost:4566 s3api create-bucket --bucket fragments

# Create DynamoDB table with DynamoDB Local
echo "Creating DynamoDB-Local DynamoDB table: fragments"
aws --endpoint-url=http://localhost:8000 \
  dynamodb create-table \
  --table-name fragments \
  --attribute-definitions \
    AttributeName=ownerId,AttributeType=S \
    AttributeName=id,AttributeType=S \
  --key-schema \
    AttributeName=ownerId,KeyType=HASH \
    AttributeName=id,KeyType=RANGE \
  --provisioned-throughput \
    ReadCapacityUnits=10,WriteCapacityUnits=5

# Wait until the DynamoDB table exists
aws --endpoint-url=http://localhost:8000 dynamodb wait table-exists --table-name fragments
