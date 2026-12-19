#!/usr/bin/env node
/**
 * Usage: node scripts/set-founder.mjs you@example.com
 *
 * 1. Replaces the e-mail allow-list inside isBootstrapFounder() in firestore.rules.
 * 2. Updates (or appends) VITE_FOUNDER_EMAILS in .env when a .env file exists.
 * Then deploy the rules: firebase deploy --only firestore:rules,firestore:indexes
 */
import fs from 'node:fs';
import path from 'node:path';

const email = (process.argv[2] ?? '').trim().toLowerCase();
const EMAIL_RE = /^[^\s@'"\\]+@[^\s@'"\\]+\.[^\s@'"\\]+$/;
if (!EMAIL_RE.test(email)) {
  console.error('Usage: node scripts/set-founder.mjs you@example.com');
  process.exit(1);
}

const root = process.cwd();
const rulesPath = path.join(root, 'firestore.rules');
const rules = fs.readFileSync(rulesPath, 'utf8');
const pattern = /request\.auth\.token\.email in \[[^\]]*\]/;
if (!pattern.test(rules)) {
  console.error('Could not find "request.auth.token.email in [...]" in firestore.rules');
  process.exit(1);
}
fs.writeFileSync(
  rulesPath,
  rules.replace(pattern, `request.auth.token.email in ['${email}']`)
);
console.log(`firestore.rules: founder e-mail set to ${email}`);

const envPath = path.join(root, '.env');
if (fs.existsSync(envPath)) {
  let env = fs.readFileSync(envPath, 'utf8');
  const line = `VITE_FOUNDER_EMAILS="${email}"`;
  env = /^VITE_FOUNDER_EMAILS=.*$/m.test(env)
    ? env.replace(/^VITE_FOUNDER_EMAILS=.*$/m, line)
    : `${env.replace(/\s*$/, '\n')}${line}\n`;
  fs.writeFileSync(envPath, env);
  console.log('.env: VITE_FOUNDER_EMAILS updated');
} else {
  console.log(`No .env found. Set this variable yourself (Cloudflare Pages / AI Studio): VITE_FOUNDER_EMAILS="${email}"`);
}
console.log('Next: firebase deploy --only firestore:rules,firestore:indexes');
