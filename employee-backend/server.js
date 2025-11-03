/* // server.js
const http = require('http');
const url = require('url');
const { getPool } = require('./db'); // use your db connection
require('dotenv').config();

const PORT = process.env.PORT || 5000;

// Helper to send JSON response
function sendJSON(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const path = parsedUrl.pathname;

  // ✅ Handle GET /employees
  if (req.method === 'GET' && path === '/employees') {
    try {
      const pool = await getPool();
      const result = await pool.request().query('SELECT * FROM Employee_Inf');
      sendJSON(res, 200, result.recordset);
    } catch (err) {
      console.error('Error:', err);
      sendJSON(res, 500, { error: 'Database query failed', details: err.message });
    }
  } else {
    // Invalid route
    sendJSON(res, 404, { message: 'Route not found' });
  }
});

server.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
 */

/* res.setHeader('Access-Control-Allow-Origin', '*');
res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
if (req.method === 'OPTIONS') {
  res.writeHead(204);
  res.end();
  return;
}


const http = require('http');
const url = require('url');
const { getPool } = require('./db'); // Database connection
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

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const path = parsedUrl.pathname;

  // --- 1️⃣ GET /employees ---
  if (req.method === 'GET' && path === '/employees') {
    try {
      const pool = await getPool();
      const result = await pool.request().query('SELECT * FROM Employee_Inf');
      sendJSON(res, 200, result.recordset);
    } catch (err) {
      console.error('Error:', err);
      sendJSON(res, 500, { error: 'Database query failed', details: err.message });
    }
  }

  // --- 2️⃣ POST /employees ---
  else if (req.method === 'POST' && path === '/employees') {
    try {
      const data = await getRequestBody(req);
      const { name, email, designation, salary } = data;

      if (!name || !email || !designation || salary == null) {
        return sendJSON(res, 400, { error: 'Missing required fields' });
      }

      const pool = await getPool();
      await pool.request()
        .input('name', name)
        .input('email', email)
        .input('designation', designation)
        .input('salary', salary)
        .query(`
          INSERT INTO Employee_Inf (name, email, designation, salary)
          VALUES (@name, @email, @designation, @salary)
        `);

      sendJSON(res, 201, { message: 'Employee added successfully' });
    } catch (err) {
      console.error('Error:', err);
      sendJSON(res, 500, { error: 'Database insert failed', details: err.message });
    }
  }

  // --- 3️⃣ PUT /employees/:id ---
  else if (req.method === 'PUT' && path.startsWith('/employees/')) {
    try {
      const id = path.split('/')[2]; // extract ID from URL
      const data = await getRequestBody(req);
      const { name, email, designation, salary } = data;

      const pool = await getPool();
      const result = await pool.request()
        .input('id', id)
        .input('name', name)
        .input('email', email)
        .input('designation', designation)
        .input('salary', salary)
        .query(`
          UPDATE Employee_Inf
          SET name = @name, email = @email, designation = @designation, salary = @salary
          WHERE id = @id
        `);

      if (result.rowsAffected[0] === 0) {
        return sendJSON(res, 404, { message: 'Employee not found' });
      }

      sendJSON(res, 200, { message: 'Employee updated successfully' });
    } catch (err) {
      console.error('Error:', err);
      sendJSON(res, 500, { error: 'Database update failed', details: err.message });
    }
  }

  // --- 4️⃣ DELETE /employees/:id ---
  else if (req.method === 'DELETE' && path.startsWith('/employees/')) {
    try {
      const id = path.split('/')[2];
      const pool = await getPool();

      const result = await pool.request()
        .input('id', id)
        .query('DELETE FROM Employee_Inf WHERE id = @id');

      if (result.rowsAffected[0] === 0) {
        return sendJSON(res, 404, { message: 'Employee not found' });
      }

      sendJSON(res, 200, { message: 'Employee deleted successfully' });
    } catch (err) {
      console.error('Error:', err);
      sendJSON(res, 500, { error: 'Database delete failed', details: err.message });
    }
  }

  // --- 5️⃣ Invalid Route ---
  else {
    sendJSON(res, 404, { message: 'Route not found' });
  }
});

server.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
 */

const http = require('http');
const url = require('url');
const { getPool } = require('./db'); // Database connection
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
  // ✅ Allow CORS for React frontend
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // ✅ Handle preflight request
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const path = parsedUrl.pathname;

  // --- 1️⃣ GET /employees ---
  if (req.method === 'GET' && path === '/employees') {
    try {
      const pool = await getPool();
      const result = await pool.request().query('SELECT * FROM Employee_Inf');
      sendJSON(res, 200, result.recordset);
    } catch (err) {
      console.error('Error:', err);
      sendJSON(res, 500, { error: 'Database query failed', details: err.message });
    }
  }

  // --- 2️⃣ POST /employees ---
  else if (req.method === 'POST' && path === '/employees') {
  try {
    const data = await getRequestBody(req);
    const { name, email, designation, salary } = data;

    // --- 🔍 Validation ---
    if (!name || !email || !designation || salary == null) {
      return sendJSON(res, 400, { error: 'Missing required fields' });
    }

    // 1️⃣ Validate salary is a number
    if (isNaN(salary)) {
      return sendJSON(res, 400, { error: 'Salary must be a number' });
    }

    // 2️⃣ Validate email format using regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return sendJSON(res, 400, { error: 'Invalid email format' });
    }

    const pool = await getPool();
    await pool.request()
      .input('name', name)
      .input('email', email)
      .input('designation', designation)
      .input('salary', salary)
      .query(`
        INSERT INTO Employee_Inf (name, email, designation, salary)
        VALUES (@name, @email, @designation, @salary)
      `);

    sendJSON(res, 201, { message: 'Employee added successfully' });
  } catch (err) {
    console.error('Error:', err);
    sendJSON(res, 500, { error: 'Database insert failed', details: err.message });
  }
}

  // --- 3️⃣ PUT /employees/:id ---
  else if (req.method === 'PUT' && path.startsWith('/employees/')) {
  try {
    const id = path.split('/')[2];
    const data = await getRequestBody(req);
    const { name, email, designation, salary } = data;

    // --- 🔍 Validation ---
    if (!name || !email || !designation || salary == null) {
      return sendJSON(res, 400, { error: 'Missing required fields' });
    }

    if (isNaN(salary)) {
      return sendJSON(res, 400, { error: 'Salary must be a number' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return sendJSON(res, 400, { error: 'Invalid email format' });
    }

    const pool = await getPool();
    const result = await pool.request()
      .input('id', id)
      .input('name', name)
      .input('email', email)
      .input('designation', designation)
      .input('salary', salary)
      .query(`
        UPDATE Employee_Inf
        SET name = @name, email = @email, designation = @designation, salary = @salary
        WHERE id = @id
      `);

    if (result.rowsAffected[0] === 0) {
      return sendJSON(res, 404, { error: 'Employee not found' });
    }

    sendJSON(res, 200, { message: 'Employee updated successfully' });
  } catch (err) {
    console.error('Error:', err);
    sendJSON(res, 500, { error: 'Database update failed', details: err.message });
  }
}

  // --- 4️⃣ DELETE /employees/:id ---
  else if (req.method === 'DELETE' && path.startsWith('/employees/')) {
    try {
      const id = path.split('/')[2];
      const pool = await getPool();

      const result = await pool.request()
        .input('id', id)
        .query('DELETE FROM Employee_Inf WHERE id = @id');

      if (result.rowsAffected[0] === 0) {
        return sendJSON(res, 404, { message: 'Employee not found' });
      }

      sendJSON(res, 200, { message: 'Employee deleted successfully' });
    } catch (err) {
      console.error('Error:', err);
      sendJSON(res, 500, { error: 'Database delete failed', details: err.message });
    }
  }

  // --- 5️⃣ Invalid Route ---
  else {
    sendJSON(res, 404, { message: 'Route not found' });
  }
});

// ✅ Start the server
server.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
