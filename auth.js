const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const KEY_LENGTH = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const HASH_PATTERN = /^scrypt\$([a-f0-9]{32})\$([a-f0-9]{128})$/;

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derivedKey = await scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);
  return `scrypt$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
}

function hashPasswordSync(password) {
  const salt = crypto.randomBytes(16);
  const derivedKey = crypto.scryptSync(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);
  return `scrypt$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
}

async function verifyPassword(password, encodedHash) {
  if (typeof password !== 'string' || typeof encodedHash !== 'string') return false;
  const match = HASH_PATTERN.exec(encodedHash);
  if (!match) return false;

  const salt = Buffer.from(match[1], 'hex');
  const expectedKey = Buffer.from(match[2], 'hex');
  const derivedKey = await scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);
  return crypto.timingSafeEqual(derivedKey, expectedKey);
}

async function verifyAccountPassword(password, account) {
  if (account && typeof account.password_hash === 'string') {
    return verifyPassword(password, account.password_hash);
  }
  if (typeof password !== 'string' || typeof account?.password !== 'string') return false;

  const candidate = Buffer.from(password);
  const storedPassword = Buffer.from(account.password);
  return candidate.length === storedPassword.length &&
    crypto.timingSafeEqual(candidate, storedPassword);
}

module.exports = { hashPassword, hashPasswordSync, verifyPassword, verifyAccountPassword };
