export type GameLang = 'zh' | 'en';

let langOverrideForTest: GameLang | null = null;

export function setLangOverrideForTest(lang: GameLang | null): void {
  langOverrideForTest = lang;
}

function parseLangPrefix(raw: unknown): GameLang | null {
  if (typeof raw !== 'string') return null;
  const s = raw.trim().toLowerCase();
  if (s.startsWith('zh')) return 'zh';
  if (s.startsWith('en')) return 'en';
  return null;
}

export function getGameLang(reactGameCore?: Record<string, unknown> | null): GameLang {
  if (langOverrideForTest !== null) return langOverrideForTest;

  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
      const stored = parseLangPrefix(localStorage.getItem('i18nextLng'));
      if (stored) return stored;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }

  try {
    if (typeof document !== 'undefined') {
      const docLang = parseLangPrefix(document.documentElement?.lang);
      if (docLang) return docLang;
    }
  } catch {
    // Ignore document access errors
  }

  try {
    if (typeof location !== 'undefined' && typeof location.hostname === 'string') {
      if (location.hostname.toLowerCase().includes('milkywayidlecn')) return 'zh';
    }
  } catch {
    // Ignore location access errors
  }

  if (reactGameCore && typeof reactGameCore === 'object') {
    const direct = parseLangPrefix(reactGameCore.language);
    if (direct) return direct;
    const props = reactGameCore.props as Record<string, unknown> | undefined;
    const i18n = props?.i18n as Record<string, unknown> | undefined;
    const propLang = parseLangPrefix(i18n?.language);
    if (propLang) return propLang;
  }

  return 'en';
}

export function isZhLang(reactGameCore?: Record<string, unknown> | null): boolean {
  return getGameLang(reactGameCore) === 'zh';
}

export function t(zh: string, en: string, lang?: GameLang): string {
  return (lang ?? getGameLang()) === 'zh' ? zh : en;
}
