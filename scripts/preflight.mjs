import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const EXPECTED_ENV_VARS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_DATABASE_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FOUNDER_EMAILS',
  'VITE_ADMIN_EMAILS',
  'VITE_API_BASE',
  'VITE_DEMO_MODE',
  'VITE_SUPPORT_WHATSAPP',
  'VITE_AGENT_SCOPE',
  'APP_URL',
  'ALLOWED_ORIGINS',
  'FIREBASE_WEB_API_KEY',
  'GEMINI_API_KEY',
  'GEMINI_MODEL',
  'GEMINI_FALLBACK_MODEL',
  'RESEND_API_KEY',
  'RESEND_FROM_EMAIL',
];

function collectFiles(dir, extensions) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full, extensions));
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

const results = [];
let hasFailure = false;

function record(name, passed, detail) {
  const status = passed ? 'PASS' : 'FAIL';
  if (!passed) hasFailure = true;
  results.push({ status, name, detail });
}

// 1. .env.example completeness
const envExamplePath = path.join(ROOT, '.env.example');
if (!fs.existsSync(envExamplePath)) {
  record('.env.example completeness', false, '.env.example file is missing');
} else {
  const envText = fs.readFileSync(envExamplePath, 'utf8');
  const declaredKeys = new Set(
    envText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#') && line.includes('='))
      .map((line) => line.split('=')[0].trim())
  );
  const missing = EXPECTED_ENV_VARS.filter((k) => !declaredKeys.has(k));
  const extra = Array.from(declaredKeys).filter(
    (k) => !EXPECTED_ENV_VARS.includes(k)
  );
  record(
    '.env.example completeness',
    missing.length === 0 && extra.length === 0,
    missing.length === 0 && extra.length === 0
      ? `${declaredKeys.size} expected variables declared`
      : `missing=[${missing.join(', ')}] extra=[${extra.join(', ')}]`
  );
}

// 2. firestore.rules present
const rulesPath = path.join(ROOT, 'firestore.rules');
if (!fs.existsSync(rulesPath)) {
  record('firestore.rules present', false, 'firestore.rules file is missing');
} else {
  const rulesText = fs.readFileSync(rulesPath, 'utf8');
  const hasBootstrap = rulesText.includes('isBootstrapFounder()');
  record(
    'firestore.rules present',
    rulesText.trim().length > 0 && hasBootstrap,
    hasBootstrap
      ? 'firestore.rules found with isBootstrapFounder()'
      : 'firestore.rules missing isBootstrapFounder() helper'
  );
}

// 3. firestore.indexes.json present
const indexesPath = path.join(ROOT, 'firestore.indexes.json');
if (!fs.existsSync(indexesPath)) {
  record(
    'firestore.indexes.json present',
    false,
    'firestore.indexes.json file is missing'
  );
} else {
  try {
    const parsed = JSON.parse(fs.readFileSync(indexesPath, 'utf8'));
    const ok = Array.isArray(parsed.indexes) && parsed.indexes.length > 0;
    record(
      'firestore.indexes.json present',
      ok,
      ok
        ? `${parsed.indexes.length} composite indexes defined`
        : 'indexes array empty or invalid'
    );
  } catch (err) {
    record(
      'firestore.indexes.json present',
      false,
      err instanceof Error ? err.message : 'Invalid JSON'
    );
  }
}

// 4. built dist/ contains no secret-looking strings (GEMINI, re_, AIza)
const distDir = path.join(ROOT, 'dist');
if (!fs.existsSync(distDir)) {
  record(
    'dist/ secret scan',
    false,
    'dist/ directory missing (run npm run build first)'
  );
} else {
  const bundleFiles = collectFiles(distDir, ['.js', '.html', '.css', '.json']);
  const hits = [];
  const allowedViteFirebaseKey = (process.env.VITE_FIREBASE_API_KEY ?? '').trim();

  for (const file of bundleFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file);

    if (/\bGEMINI[A-Z0-9_]*\b/.test(content)) {
      hits.push(`${rel}: GEMINI reference`);
    }
    if (/\bRESEND_API_KEY\b|\bFIREBASE_WEB_API_KEY\b/.test(content)) {
      hits.push(`${rel}: server env key name`);
    }
    if (/\bre_[A-Za-z0-9]{16,}\b/.test(content)) {
      hits.push(`${rel}: Resend secret token (re_...)`);
    }
    const aizaMatches = content.match(/\bAIza[0-9A-Za-z_-]{20,}\b/g) ?? [];
    for (const match of aizaMatches) {
      if (!allowedViteFirebaseKey || match !== allowedViteFirebaseKey) {
        hits.push(`${rel}: Google API key pattern (AIza...)`);
      }
    }
  }

  record(
    'dist/ secret scan',
    hits.length === 0,
    hits.length === 0
      ? `Scanned ${bundleFiles.length} built files cleanly`
      : hits.slice(0, 5).join('; ')
  );
}

// 5. package-lock.json present
const lockPath = path.join(ROOT, 'package-lock.json');
if (!fs.existsSync(lockPath)) {
  record('package-lock.json present', false, 'package-lock.json is missing');
} else {
  try {
    const lockJson = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    const ok = Boolean(lockJson.lockfileVersion && lockJson.packages);
    record(
      'package-lock.json present',
      ok,
      ok
        ? `lockfileVersion ${lockJson.lockfileVersion}`
        : 'Invalid package-lock.json structure'
    );
  } catch (err) {
    record(
      'package-lock.json present',
      false,
      err instanceof Error ? err.message : 'Invalid JSON'
    );
  }
}

// 6. PWA manifest & icon assets
const pwaRequiredFiles = [
  'public/site.webmanifest',
  'public/sw.js',
  'public/offline.html',
  'public/icon-192.png',
  'public/icon-512.png',
  'public/icon-maskable-512.png',
  'public/apple-touch-icon.png',
];
const missingPwa = pwaRequiredFiles.filter(
  (rel) => !fs.existsSync(path.join(ROOT, rel))
);
record(
  'PWA assets & manifest',
  missingPwa.length === 0,
  missingPwa.length === 0
    ? `${pwaRequiredFiles.length} PWA files verified`
    : `missing=[${missingPwa.join(', ')}]`
);

// 7. Cloudflare Pages & Functions routing
const cfRequiredFiles = [
  'functions/api/[[route]].ts',
  'public/_routes.json',
  'public/_headers',
  'public/_redirects',
];
const missingCf = cfRequiredFiles.filter(
  (rel) => !fs.existsSync(path.join(ROOT, rel))
);
let routesValid = false;
try {
  const routesJson = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public/_routes.json'), 'utf8')
  );
  routesValid =
    Array.isArray(routesJson.include) &&
    routesJson.include.includes('/api/*');
} catch {
  routesValid = false;
}
record(
  'Cloudflare Pages deployment config',
  missingCf.length === 0 && routesValid,
  missingCf.length === 0 && routesValid
    ? 'Pages Functions catch-all, _routes.json, _headers & _redirects ready'
    : `missing=[${missingCf.join(', ')}] routesValid=${routesValid}`
);

for (const row of results) {
  console.log(`[${row.status}] ${row.name} — ${row.detail}`);
}

process.exit(hasFailure ? 1 : 0);
