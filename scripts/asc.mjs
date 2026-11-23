// scripts/asc.mjs — App Store Connect API için küçük istemci (bağımlılık yok).
//
// Anahtar repo dışında durur: ~/.lottoai-keys/asc.json (keyId, issuerId,
// privateKeyPath) ve AuthKey_<keyId>.p8. Bu dosya hiçbir gizli bilgi içermez.
//
// Kullanım:
//   node scripts/asc.mjs GET "/v1/apps?filter[bundleId]=app.getlottoai.ios"
//   node scripts/asc.mjs PATCH /v1/appStoreVersionLocalizations/<id> body.json
//
// Yazan istekler (POST/PATCH/DELETE) yalnızca kullanıcı onayıyla çalıştırılır.

import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const CONFIG = join(homedir(), '.lottoai-keys', 'asc.json');
const API = 'https://api.appstoreconnect.apple.com';

function b64url(input) {
  return Buffer.from(input).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

/**
 * ES256 imzalı, 20 dakika geçerli JWT (Apple'ın üst sınırı).
 * `which`: 'main' (App Manager) ya da 'reports' (Sales and Reports, yalnız rapor okur).
 */
export function ascToken(which = 'main') {
  const root = JSON.parse(readFileSync(CONFIG, 'utf8'));
  const cfg = which === 'reports' ? { ...root, ...root.reports } : root;
  const key = createPrivateKey(readFileSync(cfg.privateKeyPath, 'utf8'));
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'ES256', kid: cfg.keyId, typ: 'JWT' }));
  const payload = b64url(JSON.stringify({ iss: cfg.issuerId, iat: now, exp: now + 1200, aud: 'appstoreconnect-v1' }));
  const sig = sign('sha256', Buffer.from(`${header}.${payload}`), { key, dsaEncoding: 'ieee-p1363' });
  return `${header}.${payload}.${b64url(sig)}`;
}

/** Rapor uçları (satış, finans, analiz) rapor anahtarıyla, diğerleri ana anahtarla. */
function keyFor(path) {
  return /\/v1\/(salesReports|financeReports|analyticsReport)|\/analyticsReportRequests/.test(path) ? 'reports' : 'main';
}

export function vendorNumber() {
  return JSON.parse(readFileSync(CONFIG, 'utf8')).vendorNumber;
}

export async function asc(method, path, body) {
  const res = await fetch(path.startsWith('http') ? path : API + path, {
    method,
    headers: {
      Authorization: `Bearer ${ascToken(keyFor(path))}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err = new Error(`${method} ${path} → ${res.status}`);
    err.data = data;
    throw err;
  }
  return data;
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const [method = 'GET', path, bodyFile] = process.argv.slice(2);
  if (!path) {
    console.error('Kullanım: node scripts/asc.mjs <GET|POST|PATCH|DELETE> <yol> [body.json]');
    process.exit(1);
  }
  const body = bodyFile ? JSON.parse(readFileSync(bodyFile, 'utf8')) : undefined;
  asc(method.toUpperCase(), path, body)
    .then((data) => console.log(JSON.stringify(data, null, 2)))
    .catch((e) => {
      console.error(e.message);
      if (e.data) console.error(JSON.stringify(e.data, null, 2));
      process.exit(1);
    });
}
