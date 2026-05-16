require('dotenv').config();
const express = require('express');
const debug = require('debug')('graphql-sqlite3-server:app');
const { createHandler } = require('graphql-http/lib/use/express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const schema = require('./schema-graphql');

const app = express();

// Parse JSON bodies for GraphQL requests
app.use(express.json());

// Set security HTTP headers
app.use(helmet({
  contentSecurityPolicy: (process.env.NODE_ENV === 'development') ? false : undefined,
}));

// allow cross-origin requests
app.use(cors());

// HTTP request logger
app.use(morgan('dev'));

// Limit requests from same API
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again after 15 minutes',
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

app.use('/graphql', limiter);

app.use('/favicon.ico', (req, res) => {
  res.sendFile(path.resolve(__dirname, 'imgs', 'favicon.ico'));
});

app.use('/favicon.png', (req, res) => {
  res.sendFile(path.resolve(__dirname, 'imgs', 'favicon.png'));
});

// Serve GraphiQL on GET /graphql (development only)
if (process.env.NODE_ENV === 'development' || !process.env.NODE_ENV) {
  app.get('/graphql', (_req, res) => {
    res.sendFile(path.resolve(__dirname, '..', 'public', 'graphiql.html'));
  });
}

// GraphQL handler
app.use('/graphql', createHandler({ schema }));

app.use('/backup', (req, res) => {
  const apiKey = req.query.api_key;
  if (!apiKey || apiKey !== process.env.BACKUP_API_KEY) {
    return res.status(403).json({ message: 'Unauthorized access to backup.' });
  }

  try {
    const dbPath = path.resolve(__dirname, 'db', 'database.sqlite3');
    const bakPath = path.resolve(__dirname, 'db', 'database-bak.sqlite3');

    if (!fs.existsSync(path.dirname(bakPath))) {
       fs.mkdirSync(path.dirname(bakPath), { recursive: true });
    }

    fs.copyFileSync(dbPath, bakPath);
    res.json({ message: 'Database has been backup.' });
  } catch (error) {
    debug('Backup error', error);
    res.status(500).json({ message: 'Backup failed.' });
  }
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
      message: message,
      status: status,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    }
  });
});

module.exports = app;
