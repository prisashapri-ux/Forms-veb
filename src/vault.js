const encoder = new TextEncoder();
const decoder = new TextDecoder();

export async function deriveKey(password, salt) {
  const input = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt }, input,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function seal(key, context, text, salt) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode(context) }, key, encoder.encode(text));
  return { version: 1, salt, iv, data };
}

export async function unseal(key, context, { version, iv, data }) {
  if (version !== 1 || iv?.length !== 12) throw new Error('Неподдерживаемый формат защищённых данных.');
  return decoder.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode(context) }, key, data));
}

const format = 'forma-encrypted-backup';
export async function encryptBackup(text, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey(password, salt);
  const { version, iv, data } = await seal(key, format, text, salt);
  const encode = (value) => {
    const bytes = new Uint8Array(value);
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
    return btoa(binary);
  };
  return JSON.stringify({ format, version, salt: encode(salt), iv: encode(iv), data: encode(data) });
}

export async function decryptBackup(raw, password) {
  const { format: name, version, salt, iv, data } = JSON.parse(raw);
  if (name !== format || version !== 1 || typeof salt !== 'string' || salt.length !== 24 ||
    typeof iv !== 'string' || iv.length !== 16 || typeof data !== 'string' || data.length > 28000000) {
    throw new Error('Защищённая копия повреждена или её формат не поддерживается.');
  }
  const decode = (value) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
  const key = await deriveKey(password, decode(salt));
  try { return await unseal(key, format, { version, iv: decode(iv), data: decode(data) }); }
  catch { throw new Error('Неверная фраза или повреждённый файл.'); }
}
