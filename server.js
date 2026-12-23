'use strict';
/*
 * Kleiner Server fuer die Kursseite: liefert die Seite aus und stellt /api/kurs-lead wie bei Vercel bereit.
 * Start:  node server.js   (Port per Umgebungsvariable PORT, Standard 5174)
 * Umgebungsvariablen: BREVO_API_KEY, BREVO_COURSE_LIST_ID (lokal aus .env.local)
 * Ausgeliefert werden nur die Seitendateien und assets/, nie .env.local, .git oder Servercode.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;

// --- Umgebung aus .env.local / .env laden (ohne Abhaengigkeit, bestehende Werte bleiben) ---
for (const file of ['.env.local', '.env']) {
  try {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
      if (!m || line.trim().startsWith('#')) continue;
      let v = m[2];
      if (/^(".*"|'.*')$/.test(v)) v = v.slice(1, -1);
      if (process.env[m[1]] === undefined && v !== '') process.env[m[1]] = v;
    }
  } catch (_) { /* Datei nicht vorhanden */ }
}

const routes = {
  '/api/kurs-lead': require('./api/kurs-lead'),
};

// Nur lokal: Brand-Check-Seite aus dem Nachbarprojekt "Visca LP" unter /visca-lp/, damit der ganze Weg testbar ist.
// Ohne deren API: eine lokale Testbuchung aendert nichts in Brevo.
const LP_ROOT = path.join(ROOT, '..', 'Visca LP');
const LP_FILES = new Set(['/index.html', '/brand-check.html', '/danke.html', '/app.js', '/config.js', '/styles.css']);

const PAGE_FILES = new Set(['/index.html', '/danke.html', '/danke.js', '/styles.css', '/kurs.css', '/kurs.js', '/config.js']);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

function isServable(urlPath, files = PAGE_FILES) {
  if (urlPath.split('/').some((seg) => seg.startsWith('.'))) return false;
  if (files.has(urlPath)) return true;
  return urlPath.startsWith('/assets/') && Object.prototype.hasOwnProperty.call(MIME, path.extname(urlPath).toLowerCase());
}

function serveStatic(req, res, urlPath) {
  if (urlPath === '/') urlPath = '/index.html';
  let root = ROOT, files = PAGE_FILES;
  if (urlPath.startsWith('/visca-lp/')) { root = LP_ROOT; files = LP_FILES; urlPath = urlPath.slice(9); if (urlPath === '/') urlPath = '/index.html'; }
  const file = path.normalize(path.join(root, urlPath));
  if (!file.startsWith(root + path.sep) || !isServable(urlPath, files)) return notFound(res);
  const ext = path.extname(file).toLowerCase();
  // Videos mit Range-Anfragen ausliefern (Safari/iOS spielt MP4 sonst nicht ab)
  if (ext === '.mp4' || ext === '.webm') return serveVideo(req, res, file, MIME[ext]);
  fs.readFile(file, (err, data) => {
    if (err) return notFound(res);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': urlPath.startsWith('/assets/') ? 'public, max-age=86400' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}

function serveVideo(req, res, file, type) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return notFound(res);
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    let start = 0, end = st.size - 1, status = 200;
    if (m && (m[1] || m[2])) {
      start = m[1] ? Number(m[1]) : Math.max(0, st.size - Number(m[2]));
      end = m[1] && m[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1;
      if (start > end || start >= st.size) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); return res.end(); }
      status = 206;
    }
    const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Cache-Control': 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff' };
    if (status === 206) headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + st.size;
    res.writeHead(status, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file, { start, end }).pipe(res);
  });
}

function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404');
}

function readJson(req, limit = 20000) {
  return new Promise((resolve) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { req.destroy(); resolve(null); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (_) { resolve(null); }
    });
    req.on('error', () => resolve(null));
  });
}

function wrap(res) {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(obj));
    return res;
  };
  return res;
}

const server = http.createServer(async (req, res) => {
  let urlPath;
  try { urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch (_) { return notFound(res); }

  const handler = routes[urlPath];
  if (handler) {
    wrap(res);
    if (req.method === 'POST') req.body = await readJson(req);
    try { await handler(req, res); } catch (err) {
      console.error('[server] Fehler in', urlPath, err && err.message);
      if (!res.headersSent) res.status(500).json({ ok: false, error: 'server_error' });
    }
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  serveStatic(req, res, urlPath);
});

const PORT = Number(process.env.PORT) || 5174;
server.listen(PORT, () => {
  console.log('Kursseite laeuft auf http://localhost:' + PORT + '/');
  console.log('Brevo: ' + (process.env.BREVO_API_KEY ? 'Schluessel gesetzt' : 'KEIN Schluessel gesetzt (BREVO_API_KEY)'));
  console.log('Brevo-Kursliste: ' + (process.env.BREVO_COURSE_LIST_ID ? 'gesetzt' : 'NICHT gesetzt (BREVO_COURSE_LIST_ID)'));
});
