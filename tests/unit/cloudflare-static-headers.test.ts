import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface HeaderRule {
  pattern: string;
  headers: Record<string, string>;
}

function parseHeadersFile(source: string): HeaderRule[] {
  const rules: HeaderRule[] = [];
  let current: HeaderRule | null = null;
  for (const rawLine of source.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (/^\s/.test(rawLine)) {
      if (!current) throw new Error(`Header line without path rule: ${rawLine}`);
      const colonIdx = trimmed.indexOf(':');
      if (colonIdx <= 0) throw new Error(`Malformed header line: ${rawLine}`);
      const name = trimmed.slice(0, colonIdx).trim().toLowerCase();
      const value = trimmed.slice(colonIdx + 1).trim();
      current.headers[name] = value;
    } else {
      const starCount = (trimmed.match(/\*/g) ?? []).length;
      if (starCount > 1) throw new Error(`Cloudflare _headers allows at most one splat per rule: ${trimmed}`);
      current = { pattern: trimmed, headers: {} };
      rules.push(current);
    }
  }
  return rules;
}

function matchesCloudflareSplat(pattern: string, pathname: string): boolean {
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`).test(pathname);
}

function resolveHeaders(rules: HeaderRule[], pathname: string): Record<string, string> {
  const resolved: Record<string, string> = {};
  for (const rule of rules) {
    if (matchesCloudflareSplat(rule.pattern, pathname)) {
      Object.assign(resolved, rule.headers);
    }
  }
  return resolved;
}

describe('Cloudflare static asset _headers policy', () => {
  it('caches all fingerprinted /_next/static/* assets immutably while preserving short revalidation and private routes', () => {
    const raw = readFileSync('public/_headers', 'utf8');
    const rules = parseHeadersFile(raw);

    for (const staticPath of [
      '/_next/static/chunks/4eLamsXq.js',
      '/_next/static/css/CMprzcG_.css',
      '/_next/static/f4436d33-b52c-4499-a71f-a88799fcdc23/_buildManifest.js',
      '/_next/static/media/font.woff2',
    ]) {
      expect(resolveHeaders(rules, staticPath)['cache-control']).toBe(
        'public, max-age=31536000, immutable'
      );
    }

    expect(resolveHeaders(rules, '/workspace/styles.css')['cache-control']).toBe(
      'public, max-age=300, must-revalidate'
    );
    expect(resolveHeaders(rules, '/landing/styles.css')['cache-control']).toBe(
      'public, max-age=300, must-revalidate'
    );
    expect(resolveHeaders(rules, '/workspace/school-crest.png')['cache-control']).toBe(
      'public, max-age=86400, must-revalidate'
    );

    for (const privateOrHtmlPath of [
      '/api/v1/me',
      '/api/v1/students/5842f859-0d9c-4443-9e87-5e4b677bdd46/photo',
      '/login',
      '/workspace',
      '/portal',
      '/access/index.html',
      '/access/access.js',
    ]) {
      expect(resolveHeaders(rules, privateOrHtmlPath)['cache-control']).toBeUndefined();
    }
  });
});
