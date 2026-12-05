// Builds the Express app. Does NOT start listening - server.js does that.
const path = require('path');
const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./config/env');
const routes = require('./routes');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const app = express();

// On Render a proxy sits in front of the API. Trust it, so the real client address is seen.
if (env.nodeEnv === 'production') app.set('trust proxy', 1);

// Middleware runs in this order for every request.
// 1. safe security headers. Pictures in /uploads may be shown on other websites.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
// 2. CORS: a browser may call the API only from the origins listed in CORS_ORIGINS.
app.use(cors({ origin: env.corsOrigins }));
if (env.nodeEnv !== 'test') app.use(morgan('dev'));   // 3. one log line per request
app.use(express.json());                              // 4. turn the JSON body into req.body

// Uploaded pictures (covers) are served as files from the uploads folder.
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Hub Contract: every endpoint lives under /api/v1
app.use('/api/v1', routes);                           // 5. the routes

app.use(notFound);                                    // 6. no route matched
app.use(errorHandler);                                // 7. something was thrown

module.exports = app;