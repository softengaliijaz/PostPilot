import crypto from 'node:crypto';

function deriveKey(secret) {
  if (!secret) throw new Error('TOKEN_ENCRYPTION_KEY is required');
  return crypto.createHash('sha256').update(secret).digest();
}

export function encryptSecret(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveKey(process.env.TOKEN_ENCRYPTION_KEY), iv);
  const encrypted = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
  return `${iv.toString('base64')}.${cipher.getAuthTag().toString('base64')}.${encrypted.toString('base64')}`;
}

export function decryptSecret(payload) {
  if (!payload) throw new Error('Encrypted secret is missing');
  const [ivText, tagText, encryptedText] = payload.split('.');
  if (!ivText || !tagText || !encryptedText) throw new Error('Encrypted secret is invalid');
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    deriveKey(process.env.TOKEN_ENCRYPTION_KEY),
    Buffer.from(ivText, 'base64'),
  );
  decipher.setAuthTag(Buffer.from(tagText, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedText, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}
