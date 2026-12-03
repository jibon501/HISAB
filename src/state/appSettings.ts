const SETTINGS_KEY = 'hisab_settings';

interface StoredSettings {
  dark: boolean;
  pin_salt?: string;
  pin_hash?: string;
  bio?: boolean;
}

function readSettings(): StoredSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { dark: false };
    return JSON.parse(raw) as StoredSettings;
  } catch {
    return { dark: false };
  }
}

function writeSettings(s: StoredSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

async function sha256Base64(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(digest);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  // Fallback deterministic hash when subtle crypto is unavailable in non-secure context
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return btoa(String(h >>> 0));
}

function randomSalt(): string {
  const arr = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin);
}

export const AppSettings = {
  getState() {
    const s = readSettings();
    const hasPin = Boolean(s.pin_hash && s.pin_salt);
    return {
      dark: Boolean(s.dark),
      hasPin,
      biometric: hasPin && Boolean(s.bio),
    };
  },

  applyTheme(dark: boolean) {
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  },

  updateDark(dark: boolean) {
    const s = readSettings();
    s.dark = dark;
    writeSettings(s);
    this.applyTheme(dark);
  },

  async setPin(pin: string) {
    const s = readSettings();
    const salt = randomSalt();
    const hash = await sha256Base64(salt + pin);
    s.pin_salt = salt;
    s.pin_hash = hash;
    writeSettings(s);
  },

  async checkPin(pin: string): Promise<boolean> {
    const s = readSettings();
    if (!s.pin_salt || !s.pin_hash) return false;
    const hash = await sha256Base64(s.pin_salt + pin);
    return hash === s.pin_hash;
  },

  clearPin() {
    const s = readSettings();
    delete s.pin_salt;
    delete s.pin_hash;
    s.bio = false;
    writeSettings(s);
  },

  updateBiometric(value: boolean) {
    const s = readSettings();
    const hasPin = Boolean(s.pin_hash && s.pin_salt);
    s.bio = value && hasPin;
    writeSettings(s);
  },
};

export async function isBiometricSupported(): Promise<boolean> {
  try {
    if (
      typeof window !== 'undefined' &&
      window.PublicKeyCredential &&
      typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
    ) {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
  } catch {
    // ignore
  }
  return false;
}
