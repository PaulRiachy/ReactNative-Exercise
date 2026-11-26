const { randomUUID } = require('node:crypto');
const { statSync } = require('node:fs');
const { join } = require('node:path');

const reports = new Map();
const width = 794;
const pageHeight = 1123;
const reportLifetime = 10 * 60 * 1000;
let generating = false;

function reportError(status, message) {
  return Object.assign(new Error(message), { status });
}

function parseReport(payload) {
  const { countries, email, language } = payload ?? {};
  if (
    !Array.isArray(countries) || countries.length < 1 || countries.length > 300 ||
    (language !== 'en' && language !== 'ar') ||
    (email !== null && (
      typeof email !== 'string' || email.length > 254 ||
      !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)
    ))
  ) {
    throw reportError(400, 'Invalid country report.');
  }

  const rows = countries.map(country => {
    const { id, name, population } = country ?? {};
    if (
      typeof id !== 'string' || typeof name !== 'string' || !name.trim() ||
      name.length > 120 || !Number.isSafeInteger(population) || population < 0
    ) {
      throw reportError(400, 'Invalid country details.');
    }
    return { id, name, population };
  });

  return { rows, email, language };
}

function isBrowserFile(path) {
  try {
    return statSync(path, { throwIfNoEntry: false })?.isFile() === true;
  } catch {
    return false;
  }
}

function browserPath() {
  const configured = process.env.PUPPETEER_EXECUTABLE_PATH?.trim();
  if (configured && isBrowserFile(configured)) return configured;
  if (configured) console.warn('Invalid PUPPETEER_EXECUTABLE_PATH. Looking for an installed browser.');
  const windows = [process.env.ProgramFiles, process.env['ProgramFiles(x86)']]
    .filter(Boolean)
    .flatMap(folder => [
      join(folder, 'Google/Chrome/Application/chrome.exe'),
      join(folder, 'Microsoft/Edge/Application/msedge.exe'),
    ]);
  const path = [...windows, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(isBrowserFile);
  if (!path) throw reportError(503, 'Set PUPPETEER_EXECUTABLE_PATH to Chrome or Edge.');
  return path;
}

async function attachFlags(rows) {
  const signal = AbortSignal.timeout(6000);
  const pending = rows.values();
  async function fetchFlags() {
    for (const row of pending) {
      if (signal.aborted) return;
      if (!/^[a-z]{2}$/i.test(row.id)) continue;
      try {
        const url = 'https://flags.restcountries.com/v5/w160/' + row.id.toLowerCase() + '.png';
        const response = await fetch(url, { signal, redirect: 'error' });
        if (response.ok && response.headers.get('content-type')?.startsWith('image/png')) {
          row.flag = Buffer.from(await response.arrayBuffer()).toString('base64');
        } else {
          await response.body?.cancel();
        }
      } catch {
        // A country still appears if its flag cannot be loaded.
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(rows.length, 12) }, fetchFlags));
}

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function reportHtml(rows, language, labels) {
  const numbers = new Intl.NumberFormat(language === 'ar' ? 'ar' : 'en-US');
  const entries = rows.map(({ name, population, flag }) => {
    const image = flag
      ? '<img alt="" src="data:image/png;base64,' + flag + '">'
      : '<span class="missing" title="' + escapeHtml(labels.flagUnavailable) + '">—</span>';
    return '<li>' + image + '<bdi class="name">' + escapeHtml(name) +
      '</bdi><span class="population">' + numbers.format(population) + '</span></li>';
  });

  return `<!doctype html><html lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}">
  <meta charset="utf-8"><title>${escapeHtml(labels.pdfTitle)}</title>
  <style>
  * { box-sizing: border-box; }
  body { margin: 0; color: #202733; background: #fff; font: 16px Arial, sans-serif; }
  main { padding: 32px; }
  h1 { margin: 0 0 20px; font-size: 28px; }
  p { color: #495567; margin: 0 0 8px; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0 20px;
       grid-template-columns: repeat(${rows.length > 14 ? 2 : 1}, minmax(0, 1fr)); }
  li { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; gap: 9px;
       align-items: center; min-height: 36px; padding: 5px 0; border-bottom: 1px solid #dce2ea; }
  img, .missing { width: 32px; height: 22px; object-fit: contain; }
  .missing { color: #626b78; text-align: center; }
  .name { direction: inherit; overflow-wrap: anywhere; }
  .population { color: #495567; white-space: nowrap; }
  </style>
  <main><h1>${escapeHtml(labels.pdfTitle)}</h1>
  <p>${escapeHtml(labels.population)}</p><ul>${entries.join('')}</ul></main></html>`;
}

async function renderReport(rows, language, labels) {
  const { launch } = require('puppeteer-core');
  const executablePath = browserPath();
  let browser;
  try {
    browser = await launch({ executablePath, headless: true, timeout: 15000 });
  } catch (error) {
    console.error('Could not launch the PDF browser.', error.message);
    throw reportError(503, 'Could not start Chrome or Edge. Check PUPPETEER_EXECUTABLE_PATH.');
  }
  try {
    const page = await browser.newPage();
    await page.setViewport({ width, height: pageHeight });
    await page.setContent(reportHtml(rows, language, labels), { waitUntil: 'load', timeout: 10000 });
    const contentHeight = await page.$eval('main', main => Math.ceil(main.getBoundingClientRect().height));
    const height = Math.max(pageHeight, contentHeight + 4);
    await page.setViewport({ width, height });
    const preview = await page.screenshot({ encoding: 'base64', type: 'png' });
    const pdf = Buffer.from(await page.pdf({ width: width + 'px', height: height + 'px', printBackground: true }));
    return { preview, pdf, height };
  } finally {
    await browser.close();
  }
}

function removeExpiredReports() {
  for (const [id, report] of reports) {
    if (report.expiresAt <= Date.now()) reports.delete(id);
  }
}

async function createCountryReport(payload, labels) {
  const { rows, email, language } = parseReport(payload);
  if (generating) throw reportError(429, 'A report is already being generated.');
  generating = true;

  try {
    await attachFlags(rows);
    const { preview, pdf, height } = await renderReport(rows, language, labels);
    removeExpiredReports();
    if (reports.size >= 12) reports.delete(reports.keys().next().value);
    const id = randomUUID();
    reports.set(id, { email, pdf, labels, expiresAt: Date.now() + reportLifetime });
    return { id, width, height, preview };
  } finally {
    generating = false;
  }
}

async function sendCountryReport(id) {
  removeExpiredReports();
  const report = reports.get(id);
  if (!report) throw reportError(404, 'Generate a new preview before sending.');
  if (!report.email) throw reportError(400, 'Sign in with an account email before sending.');

  if (!report.delivery) {
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
    const host = SMTP_HOST?.trim();
    const user = SMTP_USER?.trim();
    const gmail = host?.toLowerCase() === 'smtp.gmail.com';
    const pass = gmail ? SMTP_PASSWORD?.replace(/\s+/g, '') : SMTP_PASSWORD;
    const port = Number(SMTP_PORT || 587);
    if (
      !host || !SMTP_FROM?.trim() || !Number.isInteger(port) || port < 1 || port > 65535 ||
      Boolean(user) !== Boolean(pass) || (gmail && !user)
    ) {
      throw reportError(503, 'Configure the CMS SMTP settings, including SMTP_PASSWORD, and restart the CMS.');
    }
    const nodemailer = require('nodemailer');
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port !== 465 && !['localhost', '127.0.0.1'].includes(host),
      auth: user ? { user, pass } : undefined,
      connectionTimeout: 10000,
      socketTimeout: 15000,
    });
    report.delivery = transport.sendMail({
      from: SMTP_FROM,
      to: { address: report.email, name: '' },
      subject: report.labels.pdfTitle,
      text: report.labels.pdfEmailBody,
      attachments: [{ filename: 'country-report.pdf', content: report.pdf, contentType: 'application/pdf' }],
    }).catch(error => {
      report.delivery = undefined;
      if (error.code === 'EAUTH') {
        throw reportError(401, 'The SMTP provider rejected the CMS login.');
      }
      throw error;
    });
  }

  await report.delivery;
}

module.exports = { createCountryReport, sendCountryReport };
