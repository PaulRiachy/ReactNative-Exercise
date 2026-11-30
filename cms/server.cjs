const { createServer } = require('node:http');
const { existsSync, readFileSync, renameSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { createCountryReport, sendCountryReport } = require('./country-report.cjs');
const defaults = { en: require('../src/labels.json'), ar: require('../src/labels.ar.json') };

const envPath = join(__dirname, '../.env');
if (existsSync(envPath)) process.loadEnvFile(envPath);
const port = Number(process.env.CMS_PORT || 3000);
const hostname = '127.0.0.1';
const hosts = new Set([hostname + ':' + port, 'localhost:' + port]);
const contentPath = join(__dirname, 'content.json');
const editor = readFileSync(join(__dirname, 'index.html'), 'utf8');
const keys = Object.keys(defaults.en);

function validText(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 200;
}

const defaultSettings = { screenCaptureProtection: true };

function loadSettings(saved) {
  const value = saved?.screenCaptureProtection;
  return {
    screenCaptureProtection:
      typeof value === 'boolean' ? value : defaultSettings.screenCaptureProtection,
  };
}

function loadContent() {
  try {
    const saved = JSON.parse(readFileSync(contentPath, 'utf8'));
    function merge(language, overrides) {
      return Object.fromEntries(
        keys.map(key => [
          key,
          validText(overrides?.[key]) ? overrides[key] : defaults[language][key],
        ]),
      );
    }
    return {
      en: merge('en', saved?.en ?? saved),
      ar: merge('ar', saved?.ar),
      settings: loadSettings(saved?.settings),
    };
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn('Could not read saved CMS content. Using bundled labels.');
    }
    return { ...defaults, settings: { ...defaultSettings } };
  }
}

let content = loadContent();

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function hasJsonBody(request) {
  return request.headers['content-type']?.split(';', 1)[0].trim().toLowerCase() === 'application/json';
}

async function readJson(request) {
  let body = '';
  request.setEncoding('utf8');
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    body += chunk;
    if (Buffer.byteLength(body) > 65536) {
      throw Object.assign(new Error('Content is too large.'), { status: 413 });
    }
  }
  try {
    return JSON.parse(body);
  } catch {
    throw Object.assign(new Error('Expected valid JSON.'), { status: 400 });
  }
}

async function readEditorPayload(request, response) {
  if (
    request.headers.origin !== 'http://' + request.headers.host ||
    !hasJsonBody(request)
  ) {
    sendJson(response, 403, { error: 'Save changes from the local editor.' });
    return undefined;
  }
  try {
    return await readJson(request);
  } catch (error) {
    sendJson(response, error.status || 400, { error: error.message });
    return undefined;
  }
}

function writeContent(response, next, result) {
  try {
    const tempPath = contentPath + '.tmp';
    writeFileSync(tempPath, JSON.stringify(next, null, 2) + '\n', 'utf8');
    renameSync(tempPath, contentPath);
    content = next;
    sendJson(response, 200, result);
  } catch (error) {
    console.error('Could not save CMS content.', error.message);
    sendJson(response, 500, { error: 'Could not save changes. Try again.' });
  }
}

async function saveContent(request, response, language) {
  const payload = await readEditorPayload(request, response);
  if (payload === undefined) return;
  if (!payload || !keys.every(key => validText(payload[key]))) {
    sendJson(response, 400, { error: 'Each field needs between 1 and 200 characters.' });
    return;
  }

  const labels = Object.fromEntries(keys.map(key => [key, payload[key]]));
  writeContent(response, { ...content, [language]: labels }, labels);
}

async function saveSettings(request, response) {
  const payload = await readEditorPayload(request, response);
  if (payload === undefined) return;
  if (typeof payload?.screenCaptureProtection !== 'boolean') {
    sendJson(response, 400, { error: 'Screen capture protection must be true or false.' });
    return;
  }

  const settings = { screenCaptureProtection: payload.screenCaptureProtection };
  writeContent(response, { ...content, settings }, settings);
}

async function handleReport(request, response, path) {
  if (
    !hasJsonBody(request) ||
    (request.headers.origin && request.headers.origin !== 'http://' + request.headers.host)
  ) {
    sendJson(response, 403, { error: 'Use the app to create and send reports.' });
    return;
  }
  try {
    const payload = await readJson(request);
    if (path === '/api/reports') {
      const labels = payload?.language === 'ar' ? content.ar : content.en;
      sendJson(response, 200, await createCountryReport(payload, labels));
    } else {
      await sendCountryReport(payload?.id);
      sendJson(response, 200, { sent: true });
    }
  } catch (error) {
    if (!error.status) console.error('Country report request failed.', error.code ?? error.name);
    sendJson(response, error.status || 500, { error: error.status ? error.message : 'Country report request failed.' });
  }
}

createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');

  const url = new URL(request.url, 'http://' + hostname);
  const language = url.searchParams.get('lang') ?? 'en';
  if (!hosts.has(request.headers.host)) {
    sendJson(response, 403, { error: 'Use the local CMS address.' });
  } else if (url.pathname === '/' && request.method === 'GET') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(editor);
  } else if (url.pathname === '/api/labels' && language !== 'en' && language !== 'ar') {
    sendJson(response, 400, { error: 'Choose English or Arabic.' });
  } else if (url.pathname === '/api/labels' && request.method === 'GET') {
    sendJson(response, 200, content[language]);
  } else if (url.pathname === '/api/labels' && request.method === 'PUT') {
    await saveContent(request, response, language);
  } else if (url.pathname === '/api/settings' && request.method === 'GET') {
    sendJson(response, 200, content.settings);
  } else if (url.pathname === '/api/settings' && request.method === 'PUT') {
    await saveSettings(request, response);
  } else if (
    request.method === 'POST' &&
    (url.pathname === '/api/reports' || url.pathname === '/api/reports/send')
  ) {
    await handleReport(request, response, url.pathname);
  } else {
    sendJson(response, 404, { error: 'Page not found.' });
  }
}).listen(port, hostname, () => {
  console.log('Apex CMS editor: http://' + hostname + ':' + port);
});
