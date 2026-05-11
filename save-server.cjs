const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3001;
const CONTENT_PATH = path.join(__dirname, 'src', 'data', 'content.json');

const server = http.createServer((req, res) => {
  console.log(`${new Date().toLocaleTimeString()} - Request: ${req.method} ${req.url}`);

  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/api/save') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        console.log('Received save request...');
        const payload = JSON.parse(body);
        if (payload.action === 'save_text') {
          const data = JSON.parse(payload.data);
          fs.writeFileSync(CONTENT_PATH, JSON.stringify(data, null, 2));
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ status: 'success', message: 'Saved to content.json' }));
          console.log('✅ Content updated successfully.');
        } else {
          console.log('❌ Invalid action:', payload.action);
          res.writeHead(400);
          res.end(JSON.stringify({ status: 'error', message: 'Invalid action' }));
        }
      } catch (err) {
        console.error('❌ Error processing request:', err.message);
        res.writeHead(500);
        res.end(JSON.stringify({ status: 'error', message: err.message }));
      }
    });
  } else {
    console.log('❌ Not Found:', req.url);
    res.writeHead(404);
    res.end();
  }
});

// Listen on 0.0.0.0 to ensure it's accessible via both localhost and 127.0.0.1
server.listen(PORT, '0.0.0.0', () => {
  console.log('-------------------------------------------');
  console.log(`KN Save Server running at http://localhost:${PORT}`);
  console.log(`Updating file: ${CONTENT_PATH}`);
  console.log('Keep this terminal open while editing!');
  console.log('-------------------------------------------');
});
