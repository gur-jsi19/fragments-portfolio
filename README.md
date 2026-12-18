# Fragments — Cloud-Based Microservice

A full-stack cloud-based application for creating,
storing, retrieving, converting, and managing
authenticated data fragments.

Developed as part of my Bachelor of Technology in
Software Development at Seneca Polytechnic.

## Features

- RESTful API with full CRUD functionality
- AWS Cognito authentication and user-level data isolation
- Amazon S3 storage and DynamoDB metadata management
- Text, JSON, Markdown, CSV, YAML and image conversion
- Interactive web interface for managing fragments
- Dockerized application and local AWS emulation
- Automated testing and CI/CD pipelines

## Technology Stack

Backend: Node.js, Express.js, JavaScript

Frontend: HTML, CSS, JavaScript, Parcel

Cloud: AWS Cognito, S3, DynamoDB, ECS, ECR

DevOps: Docker, GitHub Actions

Testing: Jest, Supertest, Hurl, ESLint

## Architecture

Browser → REST API → Authentication → Storage

- AWS Cognito handles cloud authentication.
- Amazon S3 stores fragment content.
- DynamoDB stores fragment metadata.
- Docker Compose supports local development using
  MiniStack and DynamoDB Local.

## Testing

- 182 unit tests across 21 test suites
- Integration testing using Hurl
- Automated JavaScript linting
- Dockerfile validation

Run the unit tests:

    npm ci
    npm test

Run the linter:

    npm run lint

## Local Development

Requirements: Node.js 24, npm, Docker and AWS CLI.

Start the local services:

    docker compose up --build -d

Initialize local storage resources:

    ./scripts/local-aws-setup.sh

The backend is available at http://localhost:8080.

The frontend is located in the frontend directory
and requires local environment configuration.

## Deployment

The application was previously deployed to Amazon ECS
using Docker images hosted in Amazon ECR.

The AWS deployment resources have been removed to
avoid ongoing cloud costs. Deployment workflow
examples are preserved in docs/deployment.

## Author

Gurjot Singh Rayat

Honours Bachelor of Technology — Software Development

Seneca Polytechnic
