import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { beforeAll, describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '../..');
const distDir = resolve(root, 'dist');

describe('built dist bundles, CSS compatibility, and Node SSR safety', () => {
  beforeAll(() => {
    // Always rebuild so these checks never run against a stale dist/ from an earlier build.
    execFileSync(process.execPath, [resolve(root, 'scripts/build.js')], {
      cwd: root,
      stdio: 'pipe',
    });
  }, 60000);

  it('imports dist/maildo.js (ESM) in plain Node without window/document crashing', () => {
    const script = `
      import maildo, { maildoIsShowing, maildoValidateEmail, maildoValidateTel } from './dist/maildo.js';
      const result = {
        init: maildo(),
        showing: maildoIsShowing(),
        validEmail: maildoValidateEmail('a@example.com'),
        invalidEmail: maildoValidateEmail('nope'),
        validTel: maildoValidateTel('+15551234567'),
      };
      console.log(JSON.stringify(result));
    `;
    const stdout = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: root,
      encoding: 'utf8',
    });
    expect(JSON.parse(stdout.trim())).toEqual({
      init: false,
      showing: false,
      validEmail: true,
      invalidEmail: false,
      validTel: true,
    });
  });

  it('requires dist/maildo.cjs (CJS) in plain Node without window/document crashing', () => {
    const script = `
      const mod = require('./dist/maildo.cjs');
      const result = {
        init: mod.default(),
        namedInit: mod.maildo(),
        legacyAlias: typeof mod.mailgo === 'function',
        showing: mod.maildoIsShowing(),
        validEmail: mod.maildoValidateEmail('a@example.com'),
      };
      console.log(JSON.stringify(result));
    `;
    const stdout = execFileSync(process.execPath, ['-e', script], {
      cwd: root,
      encoding: 'utf8',
    });
    expect(JSON.parse(stdout.trim())).toEqual({
      init: false,
      namedInit: false,
      legacyAlias: true,
      showing: false,
      validEmail: true,
    });
  });

  it('lowers light-dark() and CSS nesting in unminified and minified dist CSS files', () => {
    for (const file of [
      'maildo.css',
      'maildo.min.css',
      'maildo.neumorphism.css',
      'maildo.neumorphism.min.css',
    ]) {
      const css = readFileSync(resolve(distDir, file), 'utf8');
      expect(css.length).toBeGreaterThan(100);
      expect(css).not.toContain('light-dark(');
      expect(css).not.toMatch(/&\s+[a-zA-Z.:[]/);
    }

    const neuCss = readFileSync(resolve(distDir, 'maildo.neumorphism.css'), 'utf8');
    expect(neuCss).toContain('[data-theme="light"]');
    expect(neuCss).toContain('[data-theme="dark"]');
  });

  it('runs all standalone CDN bundles in JSDOM with expected CSS, theme, and legacy mailgo globals', () => {
    const cases = [
      { file: 'maildo.min.js', expectStyle: true, expectTheme: 'auto' },
      { file: 'maildo.dark.min.js', expectStyle: true, expectTheme: 'dark' },
      { file: 'maildo.nocss.min.js', expectStyle: false, expectTheme: 'auto' },
    ];

    for (const testCase of cases) {
      const bundle = readFileSync(resolve(distDir, testCase.file), 'utf8');
      const dom = new JSDOM('<!doctype html><html><body></body></html>', {
        runScripts: 'dangerously',
        url: 'https://example.com/',
      });

      dom.window.eval(bundle);
      expect(typeof dom.window.maildoDirectRender).toBe('function');
      expect(typeof dom.window.mailgoDirectRender).toBe('function');

      const opened = dom.window.maildoDirectRender('mailto:cdn@example.com');
      expect(opened).toBe(true);
      expect(Boolean(dom.window.document.getElementById('maildo-style'))).toBe(testCase.expectStyle);
      expect(dom.window.document.querySelector('.maildo-root')?.getAttribute('data-theme')).toBe(
        testCase.expectTheme
      );
      expect(dom.window.document.getElementById('maildo')?.textContent).toContain('cdn@example.com');

      dom.window.close();
    }
  });
});
