const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3001;
const CONTENT_PATH = path.join(__dirname, 'src', 'data', 'content.json');

const server = http.createServer((req, res) => {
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
        const payload = JSON.parse(body);
        if (payload.action === 'save_text') {
          const data = JSON.parse(payload.data);
          fs.writeFileSync(CONTENT_PATH, JSON.stringify(data, null, 2));
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ status: 'success', message: 'Saved to content.json' }));
          console.log('Content updated successfully.');
        } else {
          res.writeHead(400);
          res.end(JSON.stringify({ status: 'error', message: 'Invalid action' }));
        }
      } catch (err) {
        console.error(err);
        res.writeHead(500);
        res.end(JSON.stringify({ status: 'error', message: err.message }));
      }
    });
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(PORT, () => {
  console.log(`Save server running at http://localhost:${PORT}`);
  console.log(`This server will update: ${CONTENT_PATH}`);
});
