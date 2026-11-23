// scripts/play.mjs — Google Play Developer API ve Reporting API için küçük istemci
// (bağımlılık yok).
//
// Hizmet hesabı: lottoai-claude@lottoai-f66aa.iam.gserviceaccount.com. Play
// Console'da yalnızca LottoAI için: uygulama bilgilerini görüntüleme, yorumlara
// yanıt verme, mağaza varlığını yönetme. Anahtar repo dışında:
// ~/.lottoai-keys/play-service-account.json. Bu dosya gizli bilgi içermez.
//
// Kullanım:
//   node scripts/play.mjs GET "androidpublisher/v3/applications/app.getlottoai.android/reviews"
//   node scripts/play.mjs GET "reporting/v1beta1/apps/app.getlottoai.android/crashRateMetricSet"
//
// Yazan istekler (POST/PUT/PATCH/DELETE) yalnızca kullanıcı onayıyla çalıştırılır.

import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const PACKAGE = 'app.getlottoai.android';
const KEY_FILE = join(homedir(), '.lottoai-keys', 'play-service-account.json');
const SCOPES = [
  'https://www.googleapis.com/auth/androidpublisher',
  'https://www.googleapis.com/auth/playdeveloperreporting',
  // Play'in toplu raporları (yükleme, puan istatistikleri) Cloud Storage'da durur.
  'https://www.googleapis.com/auth/devstorage.read_only',
].join(' ');
const BASES = {
  androidpublisher: 'https://androidpublisher.googleapis.com/androidpublisher/',
  reporting: 'https://playdeveloperreporting.googleapis.com/',
};

function b64url(input) {
  return Buffer.from(input).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

let cached = null;

/** Hizmet hesabı JWT'siyle 1 saatlik OAuth erişim belirteci alır (bellekte saklanır). */
export async function playToken() {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const sa = JSON.parse(readFileSync(KEY_FILE, 'utf8'));
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(
    JSON.stringify({ iss: sa.client_email, scope: SCOPES, aud: sa.token_uri, iat: now, exp: now + 3600 }),
  );
  const signature = b64url(sign('RSA-SHA256', Buffer.from(`${header}.${claim}`), createPrivateKey(sa.private_key)));
  const res = await fetch(sa.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${header}.${claim}.${signature}`,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(`token → ${res.status}`), { data });
  cached = { token: data.access_token, exp: Date.now() + data.expires_in * 1000 };
  return cached.token;
}

/** `path`: "androidpublisher/v3/..." ya da "reporting/v1beta1/..." */
export async function play(method, path, body) {
  const [api, ...rest] = path.replace(/^\//, '').split('/');
  const base = BASES[api];
  if (!base) throw new Error(`Bilinmeyen API: ${api} (androidpublisher ya da reporting)`);
  const res = await fetch(base + rest.join('/'), {
    method,
    headers: {
      Authorization: `Bearer ${await playToken()}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw Object.assign(new Error(`${method} ${path} → ${res.status}`), { data });
  return data;
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const [method = 'GET', path, bodyFile] = process.argv.slice(2);
  if (!path) {
    console.error('Kullanım: node scripts/play.mjs <GET|POST|PUT|PATCH|DELETE> <api/yol> [body.json]');
    process.exit(1);
  }
  const body = bodyFile ? JSON.parse(readFileSync(bodyFile, 'utf8')) : undefined;
  play(method.toUpperCase(), path, body)
    .then((data) => console.log(JSON.stringify(data, null, 2)))
    .catch((e) => {
      console.error(e.message);
      if (e.data) console.error(JSON.stringify(e.data, null, 2));
      process.exitCode = 1;
    });
}
