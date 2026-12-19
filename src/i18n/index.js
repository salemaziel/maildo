import { DEFAULT_LANG } from '../core/constants.js';
import languages from './languages.json';
import translations from './translations.json';

const LANG_ALIASES = {
  da: 'dk',
};

/**
 * Normalize a language tag against supported languages (supports exact and prefix matches like fr-FR -> fr).
 * @param {string | null | undefined} candidate
 * @returns {string | null}
 */
function matchLanguage(candidate) {
  if (!candidate || typeof candidate !== 'string') return null;
  const normalized = candidate.trim().toLowerCase().replace('_', '-');
  if (!normalized) return null;

  const primary = normalized.split('-')[0];
  const mapped = LANG_ALIASES[primary] || primary;

  if (languages.includes(mapped)) {
    return LANG_ALIASES[mapped] || mapped;
  }

  for (const lang of languages) {
    if (normalized.startsWith(lang)) {
      return LANG_ALIASES[lang] || lang;
    }
  }

  return null;
}

/**
 * Resolve active language from config.lang, falling back to <html lang="...">, then 'en'.
 * @param {string | undefined} configLang
 * @param {string | undefined} [docLang]
 * @returns {string}
 */
export function resolveLanguage(configLang, docLang) {
  const fromConfig = matchLanguage(configLang);
  if (fromConfig) return fromConfig;

  const htmlLang =
    typeof docLang === 'string'
      ? docLang
      : typeof document !== 'undefined'
        ? document.documentElement?.lang
        : '';

  const fromHtml = matchLanguage(htmlLang);
  if (fromHtml) return fromHtml;

  return DEFAULT_LANG;
}

/**
 * Return a complete translation dictionary for the given language with English fallbacks.
 * @param {string} lang
 * @returns {Required<import('../../types/maildo').MaildoTranslation>}
 */
export function getStrings(lang) {
  const base = translations[DEFAULT_LANG];
  const resolved = LANG_ALIASES[lang] || lang;
  const overrides = translations[resolved] || {};
  return {
    ...base,
    ...overrides,
  };
}

export { languages, translations };
