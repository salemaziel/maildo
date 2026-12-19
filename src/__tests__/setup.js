import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, vi } from 'vitest';
import { destroyMaildo } from '../index.js';

beforeEach(() => {
  vi.spyOn(window, 'open').mockImplementation(() => null);
});

afterEach(() => {
  destroyMaildo();
  document.body.innerHTML = '';
  document.documentElement.lang = '';
  delete window.maildoConfig;
  delete window.mailgoConfig;
  vi.restoreAllMocks();
});
