import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

describe('Phase 6 — PWA Compliance, Offline Cache & SEO Readiness', () => {
  it('provides a compliant site.webmanifest with 192px, 512px, and separate maskable icon', () => {
    const manifestPath = path.join(ROOT, 'public/site.webmanifest');
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      id: string;
      name: string;
      short_name: string;
      start_url: string;
      scope: string;
      display: string;
      icons: Array<{ src: string; sizes: string; purpose?: string }>;
    };

    expect(manifest.id).toBe('/');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);

    const has192Any = manifest.icons.some(
      (i) => i.sizes === '192x192' && i.purpose === 'any'
    );
    const has512Any = manifest.icons.some(
      (i) => i.sizes === '512x512' && i.purpose === 'any'
    );
    const maskableIcon = manifest.icons.find((i) => i.purpose === 'maskable');

    expect(has192Any).toBe(true);
    expect(has512Any).toBe(true);
    expect(maskableIcon).toBeTruthy();
    expect(maskableIcon?.src).toBe('/icon-maskable-512.png');

    for (const icon of manifest.icons) {
      const diskPath = path.join(ROOT, 'public', icon.src.replace(/^\//, ''));
      expect(fs.existsSync(diskPath)).toBe(true);
    }
  });

  it('configures public/sw.js safely (excludes /api/*, supports SKIP_WAITING & offline fallback)', () => {
    const swPath = path.join(ROOT, 'public/sw.js');
    expect(fs.existsSync(swPath)).toBe(true);
    const swCode = fs.readFileSync(swPath, 'utf8');

    expect(swCode).toContain("url.pathname.startsWith('/api/')");
    expect(swCode).toContain("request.method !== 'GET'");
    expect(swCode).toContain("'/offline.html'");
    expect(swCode).toContain('SKIP_WAITING');
    expect(fs.existsSync(path.join(ROOT, 'public/offline.html'))).toBe(true);
  });

  it('includes iOS PWA meta tags, PNG apple-touch-icon, and OpenGraph tags in index.html', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

    expect(html).toContain('rel="manifest" href="/site.webmanifest"');
    expect(html).toContain('rel="apple-touch-icon"');
    expect(html).toContain('href="/apple-touch-icon.png"');
    expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
    expect(html).toContain('name="apple-mobile-web-app-title" content="KriL"');
    expect(html).toContain('property="og:site_name" content="KriL"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(fs.existsSync(path.join(ROOT, 'public/apple-touch-icon.png'))).toBe(
      true
    );
  });

  it('keeps zero fragile external placeholder image hosts in src/', () => {
    const srcDir = path.join(ROOT, 'src');
    const badHosts = [
      'images.unsplash.com',
      'picsum.photos',
      'via.placeholder.com',
    ];

    const stack = [srcDir];
    const offendingFiles: string[] = [];
    while (stack.length > 0) {
      const dir = stack.pop()!;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
        } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
          const content = fs.readFileSync(full, 'utf8');
          if (badHosts.some((host) => content.includes(host))) {
            offendingFiles.push(path.relative(ROOT, full));
          }
        }
      }
    }

    expect(offendingFiles).toEqual([]);
  });
});
