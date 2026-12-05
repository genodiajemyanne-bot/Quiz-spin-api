// Loads .env once and fails fast when a required key is missing.
require('dotenv').config({ quiet: true });

// On Render the database comes as ONE address in DATABASE_URL.
// On your own computer it comes as the separate DB_* keys.
const usesDatabaseUrl = Boolean(process.env.DATABASE_URL);

const REQUIRED = ['HUB_API_KEY', 'JWT_SECRET', 'CORS_ORIGINS'];
if (!usesDatabaseUrl) REQUIRED.push('DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD');
const missing = REQUIRED.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(
    `Missing required .env keys: ${missing.join(', ')}. ` +
      'Copy .env.example to .env and fill in your own values.'
  );
}

// Jest sets NODE_ENV to "test". The tests then use their own database,
// named like yours plus "_test", so they never touch your real data.
const nodeEnv = process.env.NODE_ENV || 'development';

// Reads postgres://user:password@host:port/name into separate values.
function fromUrl(address) {
  const url = new URL(address);
  return {
    host: url.hostname,
    port: Number(url.port) || 5432,
    name: url.pathname.replace(/^\//, ''),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
  };
}

module.exports = {
  nodeEnv,
  port: Number(process.env.PORT) || 3001,
  hubApiKey: process.env.HUB_API_KEY,
  db: usesDatabaseUrl
    ? fromUrl(process.env.DATABASE_URL)
    : {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        name: nodeEnv === 'test' ? `${process.env.DB_NAME}_test` : process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
      },
  // true when the database needs an encrypted connection (set DB_SSL=true)
  dbSsl: process.env.DB_SSL === 'true',
  // Week 12: login tokens (read by src/security/token.js)
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  // Cost factor for bcrypt (read by src/security/password.js): 10 means 2^10 rounds.
  bcryptRounds: 10,
  // Origins the browser may call from (used by CORS in app.js).
  corsOrigins: process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
};