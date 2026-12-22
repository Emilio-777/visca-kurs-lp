'use strict';
/*
 * POST /api/kurs-lead
 * Eintragung fuer den kostenlosen Videokurs.
 * Pflichtfelder: name, shopUrl, email (geschaeftliche E-Mail-Adresse).
 *
 * Ablauf: Kontakt wird in Brevo in die Kursliste (BREVO_COURSE_LIST_ID) eingetragen, mit den Feldern
 * VORNAME / NACHNAME / SHOP_URL (dieselben Brevo-Felder wie bei der Growth-Analyse, siehe api/lead.js).
 * Eine Brevo-Automatisierung ("Kontakt zur Liste hinzugefuegt") verschickt danach die Mail mit Academy-Link
 * und den gemeinsamen Zugangsdaten. Die Zugangsdaten stehen nur in Brevo, nie in diesem Code.
 *
 * Erfolg wird NUR gemeldet, wenn Brevo die Eintragung bestaetigt hat.
 * Antworten: 200 { ok: true } | 400 validation | 503 not_configured | 502 brevo_failed
 *
 * Format: Vercel-Funktion. Laeuft auch ueber server.js und (Adapter) bei Netlify.
 */

const { brevo } = require('./_lib/brevo');
const { readBody, guard } = require('./_lib/http');

const ATTR_FIRST = 'VORNAME';
const ATTR_LAST = 'NACHNAME';
const ATTR_SHOP = 'SHOP_URL';

// Optional: Kontaktattribut, das in Brevo die Herkunft markiert (z. B. "QUELLE"). Leer = kein Attribut.
// Das Attribut muss in Brevo angelegt sein, sonst lehnt Brevo die Eintragung ab.
const SOURCE_ATTR = process.env.BREVO_COURSE_SOURCE_ATTR || '';
const SOURCE_VALUE = 'Videokurs-Landingpage';

function courseListId() {
  const n = Number(process.env.BREVO_COURSE_LIST_ID);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function str(v, max) { return typeof v === 'string' ? v.trim().slice(0, max) : ''; }

function normalizeShop(v) {
  v = v.replace(/\s+/g, '');
  if (!v) return '';
  if (!/^https?:\/\//i.test(v)) v = 'https://' + v.replace(/^\/+/, '');
  try {
    const u = new URL(v);
    if (/^([a-z0-9äöüß]([a-z0-9äöüß-]{0,61}[a-z0-9äöüß])?\.)+[a-z]{2,24}$/i.test(u.hostname)) return u.toString();
  } catch (e) { /* ungueltig */ }
  return '';
}

function splitName(name) {
  const i = name.indexOf(' ');
  return i === -1 ? { first: name, last: '' } : { first: name.slice(0, i).trim(), last: name.slice(i + 1).trim() };
}

function validate(body) {
  const errors = {};
  const name = str(body.name, 120);
  const email = str(body.email, 200).toLowerCase();
  const shopUrl = normalizeShop(str(body.shopUrl, 300));
  if (name.length < 2) errors.name = 'invalid';
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) errors.email = 'invalid';
  if (!shopUrl) errors.shopUrl = 'invalid';
  return { errors, value: { name, email, shopUrl } };
}

module.exports = async function handler(req, res) {
  if (!guard(req, res)) return;

  const body = readBody(req);
  if (!body) return res.status(400).json({ ok: false, error: 'invalid_body' });

  // Honeypot: Bots bekommen eine unauffaellige Antwort, es wird nichts gespeichert.
  if (typeof body.company === 'string' && body.company.trim()) return res.status(200).json({ ok: true });

  const { errors, value } = validate(body);
  if (Object.keys(errors).length) return res.status(400).json({ ok: false, error: 'validation', fields: errors });

  const listId = courseListId();
  if (!process.env.BREVO_API_KEY || !listId) {
    console.error('[kurs-lead] Brevo fuer den Kurs nicht eingerichtet (BREVO_API_KEY / BREVO_COURSE_LIST_ID fehlt).');
    return res.status(503).json({ ok: false, error: 'not_configured' });
  }

  const { first, last } = splitName(value.name);
  const attributes = { [ATTR_FIRST]: first, [ATTR_SHOP]: value.shopUrl };
  if (last) attributes[ATTR_LAST] = last;
  if (SOURCE_ATTR) attributes[SOURCE_ATTR] = SOURCE_VALUE;

  try {
    await brevo('POST', '/contacts', { email: value.email, attributes, listIds: [listId], updateEnabled: true });
  } catch (err) {
    console.error('[kurs-lead] Brevo-Fehler:', err.message, err.detail || '');
    return res.status(502).json({ ok: false, error: 'brevo_failed' });
  }

  return res.status(200).json({ ok: true });
};

module.exports.courseListId = courseListId;
module.exports.validate = validate;
