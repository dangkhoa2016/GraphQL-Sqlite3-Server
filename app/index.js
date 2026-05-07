const express = require('express');
const debug = require('debug')('graphql-sqlite3-server:app');
const { graphqlHTTP } = require('express-graphql');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const schema = require('./schema-graphql');

const app = express();

// Security middleware
app.use(helmet());

// Logging middleware
app.use(morgan('dev'));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/graphql', limiter);

// allow cross-origin requests
app.use(cors());

app.use('/favicon.ico', (req, res) => {
  res.sendFile(path.resolve(__dirname, 'imgs', 'favicon.ico'));
});

app.use('/favicon.png', (req, res) => {
  res.sendFile(path.resolve(__dirname, 'imgs', 'favicon.png'));
});

app.use(
  '/graphql',
  graphqlHTTP({
    schema,
    graphiql: true,
  })
);

app.use('/backup', (req, res) => {
  fs.copyFileSync(path.resolve(__dirname, 'db', 'database.sqlite3'), path.resolve(__dirname, 'db', 'database-bak.sqlite3'));
  res.json({ message: 'Database has been backup.' });
});

app.use('/', (req, res) => {
  res.json({ message: 'Welcome to GraphQL Server.' });
});

// catch 404 Not found middleware
app.use((req, res, next) => {
  debug('Not found url', req.url);
  const err = new Error(`The page requested does not exist.`);
  res.status(404).json({ err });
});

//Global error middleware handler
app.use(function(err, req, res, next) {
  debug('Global error', err);

  const status = err.status || 500;
  const message = err.message || 'Ooops! It looks like something went wrong on the server.';

  res.status(status).json({
    error: {
      status,
      message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
});

module.exports = app;
