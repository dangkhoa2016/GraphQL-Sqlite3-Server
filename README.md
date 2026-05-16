# GraphQL SQLite3 Server

A secure and optimized GraphQL server built with Express, Sequelize, and SQLite3.

## About

This is a sample GraphQL API server demonstrating best practices for security, performance, and code quality. It provides a complete CRUD API for managing users, posts, and comments.

## Features

- **GraphQL API** with GraphiQL interface for easy testing
- **Security**: Helmet headers, rate limiting, API key authentication
- **Logging**: HTTP request logging with Morgan
- **Database**: SQLite3 with Sequelize ORM
- **Testing**: Jest and Supertest for integration tests
- **Modern Code**: Clean async/await patterns, ES6+ syntax

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file based on `.env.example`:
   ```bash
   cp .env.example .env
   ```

4. Edit `.env` and set your configuration:
   ```
   NODE_ENV=development
   BACKUP_API_KEY=your_secure_api_key_here
   ```

## Usage

### Development Mode

Start the server with auto-reload:
```bash
npm start
```

The server will start on port 3000 (default). Access GraphiQL at: http://localhost:3000/graphql

### Running Tests

Run the test suite:
```bash
npm test
```

## API Endpoints

- `GET /` - Welcome message
- `POST /graphql` - GraphQL API endpoint (rate limited: 100 requests per 15 minutes)
- `GET /backup?api_key=YOUR_KEY` - Database backup endpoint (requires API key)

## GraphQL Schema

### Queries

- `getUser(id: ID!)` - Get a user by ID
- `getPost(id: ID!)` - Get a post by ID
- `getComment(id: ID!)` - Get a comment by ID
- `users` - Get all users
- `posts(page_index: Int)` - Get all posts (with optional pagination)
- `comments` - Get all comments
- `users_paging_info(page_index: Int, page_size: Int)` - Get paginated users
- `posts_paging_info(page_index: Int, page_size: Int)` - Get paginated posts
- `comments_paging_info(page_index: Int, page_size: Int)` - Get paginated comments

### Mutations

**Users:**
- `addUser(name: String!, email: String!, phone: String, status: String, birthday: String, points: Int)`
- `updateUser(id: ID!, name: String!, email: String!, phone: String, status: String, birthday: String, points: Int)`
- `deleteUser(id: ID!)`

**Posts:**
- `addPost(title: String!, summary: String!, content: String!, photo: String, status: String, userId: ID!)`
- `updatePost(id: ID!, title: String!, summary: String!, content: String!, photo: String, status: String, userId: ID!)`
- `deletePost(id: ID!)`

**Comments:**
- `addComment(postId: ID!, userId: ID!, comment: String, status: String)`
- `updateComment(id: ID!, postId: ID!, userId: ID!, comment: String, status: String)`
- `deleteComment(id: ID!)`

## Security Features

- **Helmet**: Sets secure HTTP headers
- **Rate Limiting**: Protects GraphQL endpoint from abuse
- **API Key Authentication**: Secures backup endpoint
- **CORS**: Configured for cross-origin requests
- **Error Handling**: Consistent error responses with stack traces in development only

## Project Structure

```
├── app/
│   ├── index.js              # Express app configuration
│   ├── models/               # Sequelize models
│   ├── schema-graphql/       # GraphQL schema and resolvers
│   │   ├── mutation-handler/ # Mutation resolvers
│   │   ├── object-type/      # GraphQL types
│   │   └── query.js          # Query resolvers
│   └── services/             # Business logic services
├── bin/
│   └── www                   # Server entry point
├── tests/
│   └── graphql.test.js       # Integration tests
├── .env.example              # Environment variables template
├── jest.config.js            # Jest configuration
└── package.json              # Dependencies and scripts
```

## Technologies

- **Express 5.x** - Web framework
- **GraphQL 15.x** - Query language
- **Sequelize 6.x** - ORM
- **SQLite3 6.x** - Database
- **Helmet** - Security headers
- **Morgan** - HTTP logging
- **Express Rate Limit** - Rate limiting
- **Jest** - Testing framework
- **Supertest** - HTTP testing

## License

ISC
