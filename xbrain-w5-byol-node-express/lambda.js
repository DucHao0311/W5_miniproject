// lambda.js - Lambda entrypoint. Wraps the existing Express app with serverless-http.
// app.js stays completely untouched - this is the only new file needed.

const serverless = require('serverless-http');
const app = require('./app');

module.exports.handler = serverless(app);
