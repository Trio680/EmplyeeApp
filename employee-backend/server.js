/* // server.js
const http = require('http');
const pool = require('./db'); // PostgreSQL connection
require('dotenv').config();

const PORT = process.env.PORT || 5000;

// Helper: Send JSON response
function sendJSON(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

// Helper: Parse request body (for POST/PUT)
function getRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => (body += chunk));
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch (err) {
        reject(err);
      }
    });
  });
}

// ✅ MAIN SERVER
const server = http.createServer(async (req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight (OPTIONS)
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // ✅ Use modern WHATWG URL API (no deprecation warning)
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const path = parsedUrl.pathname;

  try {
    // --- 1️⃣ GET /employees ---
    if (req.method === 'GET' && path === '/employees') {
      const result = await pool.query('SELECT * FROM employee_inf');
      return sendJSON(res, 200, result.rows);
    }

    // --- 2️⃣ POST /employees ---
    if (req.method === 'POST' && path === '/employees') {
      const data = await getRequestBody(req);
      const { name, email, designation, salary } = data;

      if (!name || !email || !designation || salary == null) {
        return sendJSON(res, 400, { error: 'Missing required fields' });
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return sendJSON(res, 400, { error: 'Invalid email format' });
      }

      await pool.query(
        'INSERT INTO employee_inf (name, email, designation, salary) VALUES ($1, $2, $3, $4)',
        [name, email, designation, salary]
      );

      return sendJSON(res, 201, { message: 'Employee added successfully' });
    }

    // --- 3️⃣ PUT /employees/:id ---
    if (req.method === 'PUT' && path.startsWith('/employees/')) {
      const id = path.split('/')[2];
      const data = await getRequestBody(req);
      const { name, email, designation, salary } = data;

      const result = await pool.query(
        'UPDATE employee_inf SET name=$1, email=$2, designation=$3, salary=$4 WHERE id=$5',
        [name, email, designation, salary, id]
      );

      if (result.rowCount === 0) {
        return sendJSON(res, 404, { error: 'Employee not found' });
      }

      return sendJSON(res, 200, { message: 'Employee updated successfully' });
    }

    // --- 4️⃣ DELETE /employees/:id ---
    if (req.method === 'DELETE' && path.startsWith('/employees/')) {
      const id = path.split('/')[2];
      const result = await pool.query('DELETE FROM employee_inf WHERE id=$1', [id]);

      if (result.rowCount === 0) {
        return sendJSON(res, 404, { message: 'Employee not found' });
      }

      return sendJSON(res, 200, { message: 'Employee deleted successfully' });
    }

    // --- Invalid Route ---
    sendJSON(res, 404, { message: 'Route not found' });
  } catch (err) {
    console.error('❌ Error:', err);
    sendJSON(res, 500, { error: 'Server error', details: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
 */


/* 'use strict';
require('dotenv').config();
require('./tracing.js'); // ✅ Load tracing first

const http = require('http');
const pool = require('./db');
const { trace, context } = require('@opentelemetry/api');
const winston = require('winston');
const promClient = require('prom-client'); // ✅ Prometheus metrics

const PORT = process.env.PORT || 5000;

// ✅ Winston Logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message }) => {
      return `[${timestamp}] ${level.toUpperCase()}: ${message}`;
    })
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/app.log' }),
  ],
});

// ✅ Prometheus Metrics
const collectDefaultMetrics = promClient.collectDefaultMetrics;
collectDefaultMetrics({ prefix: 'employee_app_' });

const httpRequestCounter = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 0.5, 1, 2, 5],
});

const tracer = trace.getTracer('employee-service-tracer');

// ✅ Helper: Send JSON response
function sendJSON(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

// ✅ Helper: Parse request body
function getRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch (err) {
        reject(err);
      }
    });
  });
}

// ✅ MAIN SERVER
const server = http.createServer(async (req, res) => {
  const startTime = process.hrtime();

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const path = parsedUrl.pathname;
  const span = tracer.startSpan(`${req.method} ${path}`, undefined, context.active());
  logger.info(`Incoming request: ${req.method} ${path}`);

  try {
    // ✅ /metrics route for Prometheus
    if (req.method === 'GET' && path === '/metrics') {
      const metrics = await promClient.register.metrics();
      res.writeHead(200, { 'Content-Type': promClient.register.contentType });
      res.end(metrics);
      return;
    }

    // --- GET /employees ---
    if (req.method === 'GET' && path === '/employees') {
      const dbSpan = tracer.startSpan('Fetch all employees', undefined, context.active());
      const result = await pool.query('SELECT * FROM employee_inf');
      dbSpan.end();

      span.setAttribute('db.rows_returned', result.rowCount);
      span.addEvent('Employees fetched successfully');
      logger.info(`Fetched ${result.rowCount} employees`);
      sendJSON(res, 200, result.rows);
      res.statusCode = 200;
    }

    // --- POST /employees ---
    else if (req.method === 'POST' && path === '/employees') {
      const data = await getRequestBody(req);
      const { name, email, designation, salary } = data;

      if (!name || !email || !designation || salary == null) {
        logger.warn('Validation failed for employee POST');
        res.statusCode = 400;
        return sendJSON(res, 400, { error: 'Missing required fields' });
      }

      const dbSpan = tracer.startSpan('Insert new employee', undefined, context.active());
      await pool.query(
        'INSERT INTO employee_inf (name, email, designation, salary) VALUES ($1, $2, $3, $4)',
        [name, email, designation, salary]
      );
      dbSpan.end();

      span.addEvent(`Employee added: ${name}`);
      logger.info(`Employee added successfully: ${name}`);
      sendJSON(res, 201, { message: 'Employee added successfully' });
      res.statusCode = 201;
    }

    // --- PUT /employees/:id ---
    else if (req.method === 'PUT' && path.startsWith('/employees/')) {
      const id = path.split('/')[2];
      const data = await getRequestBody(req);
      const { name, email, designation, salary } = data;

      const dbSpan = tracer.startSpan('Update employee', undefined, context.active());
      const result = await pool.query(
        'UPDATE employee_inf SET name=$1, email=$2, designation=$3, salary=$4 WHERE id=$5',
        [name, email, designation, salary, id]
      );
      dbSpan.end();

      if (result.rowCount === 0) {
        logger.warn(`Employee not found for update: ID ${id}`);
        res.statusCode = 404;
        return sendJSON(res, 404, { error: 'Employee not found' });
      }

      span.addEvent(`Employee updated: ID ${id}`);
      logger.info(`Employee updated successfully: ID ${id}`);
      sendJSON(res, 200, { message: 'Employee updated successfully' });
      res.statusCode = 200;
    }

    // --- DELETE /employees/:id ---
    else if (req.method === 'DELETE' && path.startsWith('/employees/')) {
      const id = path.split('/')[2];
      const dbSpan = tracer.startSpan('Delete employee', undefined, context.active());
      const result = await pool.query('DELETE FROM employee_inf WHERE id=$1', [id]);
      dbSpan.end();

      if (result.rowCount === 0) {
        logger.warn(`Employee not found for delete: ID ${id}`);
        res.statusCode = 404;
        return sendJSON(res, 404, { message: 'Employee not found' });
      }

      span.addEvent(`Employee deleted: ID ${id}`);
      logger.info(`Employee deleted successfully: ID ${id}`);
      sendJSON(res, 200, { message: 'Employee deleted successfully' });
      res.statusCode = 200;
    }

    // --- Invalid route ---
    else {
      logger.warn(`Invalid route: ${req.method} ${path}`);
      res.statusCode = 404;
      sendJSON(res, 404, { message: 'Route not found' });
    }
  } catch (err) {
    logger.error(`Server error: ${err.message}`);
    span.recordException(err);
    span.setStatus({ code: 2, message: err.message });
    res.statusCode = 500;
    sendJSON(res, 500, { error: 'Server error', details: err.message });
  } finally {
    // ✅ Record Prometheus metrics
    const diff = process.hrtime(startTime);
    const durationInSeconds = diff[0] + diff[1] / 1e9;

    httpRequestCounter.inc({ method: req.method, route: path, status_code: res.statusCode });
    httpRequestDuration.observe({ method: req.method, route: path, status_code: res.statusCode }, durationInSeconds);

    span.end();
  }
});

server.listen(PORT, () => {
  logger.info(`🚀 Server running at http://localhost:${PORT}`);
  console.log(`🚀 Server running at http://localhost:${PORT}`);
}); */




'use strict';
require('dotenv').config();
require('./tracing.js'); // ✅ Load tracing first

const http = require('http');
const pool = require('./db');
const { trace, context } = require('@opentelemetry/api');
const winston = require('winston');
const path = require('path');
const fs = require('fs');
const promClient = require('prom-client'); // ✅ Prometheus metrics

const PORT = process.env.PORT || 5000;

/* ------------------------------------------------------------------
   ✅ Ensure log directory and file exist
------------------------------------------------------------------- */
const logFilePath = path.join(__dirname, 'observability', 'otel-collector', 'app-logs.json');
const logDir = path.dirname(logFilePath);
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

/* ------------------------------------------------------------------
   ✅ Winston JSON Logger (for Promtail)
------------------------------------------------------------------- */
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json() // ✅ JSON format for Promtail/Loki
  ),
  transports: [
    // ✅ File target — Promtail watches this
    new winston.transports.File({ filename: logFilePath }),

    // ✅ Optional: console for local debugging
    new winston.transports.Console({
      format: winston.format.simple(),
    }),
  ],
});

/* ------------------------------------------------------------------
   ✅ Prometheus Metrics
------------------------------------------------------------------- */
const collectDefaultMetrics = promClient.collectDefaultMetrics;
collectDefaultMetrics({ prefix: 'employee_app_' });

const httpRequestCounter = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 0.5, 1, 2, 5],
});

const tracer = trace.getTracer('employee-service-tracer');

/* ------------------------------------------------------------------
   ✅ Helper: Send JSON response
------------------------------------------------------------------- */
function sendJSON(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

/* ------------------------------------------------------------------
   ✅ Helper: Parse request body
------------------------------------------------------------------- */
function getRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch (err) {
        reject(err);
      }
    });
  });
}

/* ------------------------------------------------------------------
   ✅ Main HTTP Server
------------------------------------------------------------------- */
const server = http.createServer(async (req, res) => {
  const startTime = process.hrtime();

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathName = parsedUrl.pathname;

  const span = tracer.startSpan(`${req.method} ${pathName}`, undefined, context.active());
  logger.info({ event: 'incoming_request', method: req.method, path: pathName });

  try {
    /* ------------------------ /metrics ------------------------ */
    if (req.method === 'GET' && pathName === '/metrics') {
      const metrics = await promClient.register.metrics();
      res.writeHead(200, { 'Content-Type': promClient.register.contentType });
      res.end(metrics);
      return;
    }

    /* -------------------- GET /employees ---------------------- */
    if (req.method === 'GET' && pathName === '/employees') {
      const dbSpan = tracer.startSpan('Fetch all employees', undefined, context.active());
      const result = await pool.query('SELECT * FROM employee_inf');
      dbSpan.end();

      span.setAttribute('db.rows_returned', result.rowCount);
      span.addEvent('Employees fetched successfully');
      logger.info({ event: 'employees_fetched', count: result.rowCount });
      sendJSON(res, 200, result.rows);
      res.statusCode = 200;
    }

    /* -------------------- POST /employees --------------------- */
    else if (req.method === 'POST' && pathName === '/employees') {
      const data = await getRequestBody(req);
      const { name, email, designation, salary } = data;

      if (!name || !email || !designation || salary == null) {
        logger.warn({ event: 'validation_failed', reason: 'Missing required fields' });
        res.statusCode = 400;
        return sendJSON(res, 400, { error: 'Missing required fields' });
      }

      const dbSpan = tracer.startSpan('Insert new employee', undefined, context.active());
      await pool.query(
        'INSERT INTO employee_inf (name, email, designation, salary) VALUES ($1, $2, $3, $4)',
        [name, email, designation, salary]
      );
      dbSpan.end();

      span.addEvent(`Employee added: ${name}`);
      logger.info({ event: 'employee_added', name });
      sendJSON(res, 201, { message: 'Employee added successfully' });
      res.statusCode = 201;
    }

    /* -------------------- PUT /employees/:id ------------------ */
    else if (req.method === 'PUT' && pathName.startsWith('/employees/')) {
      const id = pathName.split('/')[2];
      const data = await getRequestBody(req);
      const { name, email, designation, salary } = data;

      const dbSpan = tracer.startSpan('Update employee', undefined, context.active());
      const result = await pool.query(
        'UPDATE employee_inf SET name=$1, email=$2, designation=$3, salary=$4 WHERE id=$5',
        [name, email, designation, salary, id]
      );
      dbSpan.end();

      if (result.rowCount === 0) {
        logger.warn({ event: 'employee_update_failed', id });
        res.statusCode = 404;
        return sendJSON(res, 404, { error: 'Employee not found' });
      }

      span.addEvent(`Employee updated: ID ${id}`);
      logger.info({ event: 'employee_updated', id });
      sendJSON(res, 200, { message: 'Employee updated successfully' });
      res.statusCode = 200;
    }

    /* ------------------- DELETE /employees/:id ---------------- */
    else if (req.method === 'DELETE' && pathName.startsWith('/employees/')) {
      const id = pathName.split('/')[2];
      const dbSpan = tracer.startSpan('Delete employee', undefined, context.active());
      const result = await pool.query('DELETE FROM employee_inf WHERE id=$1', [id]);
      dbSpan.end();

      if (result.rowCount === 0) {
        logger.warn({ event: 'employee_delete_failed', id });
        res.statusCode = 404;
        return sendJSON(res, 404, { message: 'Employee not found' });
      }

      span.addEvent(`Employee deleted: ID ${id}`);
      logger.info({ event: 'employee_deleted', id });
      sendJSON(res, 200, { message: 'Employee deleted successfully' });
      res.statusCode = 200;
    }

    /* ------------------- Invalid route ------------------------ */
    else {
      logger.warn({ event: 'invalid_route', method: req.method, path: pathName });
      res.statusCode = 404;
      sendJSON(res, 404, { message: 'Route not found' });
    }
  } catch (err) {
    logger.error({ event: 'server_error', message: err.message, stack: err.stack });
    span.recordException(err);
    span.setStatus({ code: 2, message: err.message });
    res.statusCode = 500;
    sendJSON(res, 500, { error: 'Server error', details: err.message });
  } finally {
    const diff = process.hrtime(startTime);
    const durationInSeconds = diff[0] + diff[1] / 1e9;

    httpRequestCounter.inc({ method: req.method, route: pathName, status_code: res.statusCode });
    httpRequestDuration.observe({ method: req.method, route: pathName, status_code: res.statusCode }, durationInSeconds);

    span.end();
  }
});

/* ------------------------------------------------------------------
   ✅ Start Server
------------------------------------------------------------------- */
server.listen(PORT, () => {
  logger.info({ event: 'server_started', port: PORT });
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
