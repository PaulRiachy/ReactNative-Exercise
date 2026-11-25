const { createServer } = require('node:http');
const { readFileSync, renameSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const defaults = require('../src/labels.json');

const port = Number(process.env.CMS_PORT || 3000);
const hostname = '127.0.0.1';
const hosts = new Set([hostname + ':' + port, 'localhost:' + port]);
const contentPath = join(__dirname, 'content.json');
const editor = readFileSync(join(__dirname, 'index.html'), 'utf8');
const keys = Object.keys(defaults);

function validText(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 200;
}

function loadContent() {
  try {
    const saved = JSON.parse(readFileSync(contentPath, 'utf8'));
    return Object.fromEntries(
      keys.map(key => [key, validText(saved?.[key]) ? saved[key] : defaults[key]]),
    );
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn('Could not read saved CMS content. Using bundled labels.');
    }
    return defaults;
  }
}

let content = loadContent();

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

async function saveContent(request, response) {
  if (
    request.headers.origin !== 'http://' + request.headers.host ||
    request.headers['content-type'] !== 'application/json'
  ) {
    sendJson(response, 403, { error: 'Save changes from the local editor.' });
    return;
  }

  let body = '';
  let payload;
  request.setEncoding('utf8');
  try {
    for await (const chunk of request) {
      body += chunk;
      if (Buffer.byteLength(body) > 65536) {
        sendJson(response, 413, { error: 'Content is too large.' });
        return;
      }
    }
    payload = JSON.parse(body);
  } catch {
    sendJson(response, 400, { error: 'Expected valid JSON.' });
    return;
  }

  if (!payload || !keys.every(key => validText(payload[key]))) {
    sendJson(response, 400, { error: 'Each field needs between 1 and 200 characters.' });
    return;
  }

  const next = Object.fromEntries(keys.map(key => [key, payload[key]]));
  try {
    const tempPath = contentPath + '.tmp';
    writeFileSync(tempPath, JSON.stringify(next, null, 2) + '\n', 'utf8');
    renameSync(tempPath, contentPath);
    content = next;
    sendJson(response, 200, content);
  } catch (error) {
    console.error('Could not save CMS content.', error.message);
    sendJson(response, 500, { error: 'Could not save changes. Try again.' });
  }
}

createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');

  if (!hosts.has(request.headers.host)) {
    sendJson(response, 403, { error: 'Use the local CMS address.' });
  } else if (request.url === '/' && request.method === 'GET') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(editor);
  } else if (request.url === '/api/labels' && request.method === 'GET') {
    sendJson(response, 200, content);
  } else if (request.url === '/api/labels' && request.method === 'PUT') {
    await saveContent(request, response);
  } else {
    sendJson(response, 404, { error: 'Page not found.' });
  }
}).listen(port, hostname, () => {
  console.log('Apex CMS editor: http://' + hostname + ':' + port);
});
