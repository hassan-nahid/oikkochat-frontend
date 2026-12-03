import type { IEncryptedGroupKeyEntry } from '../../types';

const DB_NAME = 'realtime-chat-e2ee';
const STORE_NAME = 'keys';
const DB_VERSION = 1;

interface StoredKeyRecord {
  userId: string;
  publicKeyJwk: JsonWebKey;
  privateKeyJwk: JsonWebKey;
  publicKeyBase64: string;
  createdAt: number;
}

const directKeyCache = new Map<string, CryptoKey>();
const groupKeyCache = new Map<string, CryptoKey>();

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function openKeyDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'userId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getStoredRecord(userId: string): Promise<StoredKeyRecord | null> {
  const db = await openKeyDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(userId);
    req.onsuccess = () => resolve((req.result as StoredKeyRecord) || null);
    req.onerror = () => reject(req.error);
  });
}

async function saveStoredRecord(record: StoredKeyRecord): Promise<void> {
  const db = await openKeyDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function isWebCryptoSupported(): boolean {
  return typeof window !== 'undefined' && Boolean(window.crypto?.subtle);
}

/**
 * Initialize or load the current user's ECDH P-256 key pair in IndexedDB.
 */
export async function initUserE2EE(userId: string): Promise<{ publicKeyBase64: string; isNew: boolean }> {
  if (!isWebCryptoSupported()) {
    throw new Error('Web Crypto API is not available in this browser context');
  }

  const existing = await getStoredRecord(userId);
  if (existing?.publicKeyBase64) {
    return { publicKeyBase64: existing.publicKeyBase64, isNew: false };
  }

  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveKey', 'deriveBits']
  );

  const publicKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  const privateKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.privateKey);
  const spki = await crypto.subtle.exportKey('spki', keyPair.publicKey);
  const publicKeyBase64 = arrayBufferToBase64(spki);

  await saveStoredRecord({
    userId,
    publicKeyJwk,
    privateKeyJwk,
    publicKeyBase64,
    createdAt: Date.now(),
  });

  return { publicKeyBase64, isNew: true };
}

async function loadPrivateKey(userId: string): Promise<CryptoKey> {
  const record = await getStoredRecord(userId);
  if (!record?.privateKeyJwk) {
    throw new Error('Local E2EE private key not found');
  }
  return crypto.subtle.importKey(
    'jwk',
    record.privateKeyJwk,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    ['deriveKey', 'deriveBits']
  );
}

export async function getLocalPublicKeyBase64(userId: string): Promise<string | null> {
  const record = await getStoredRecord(userId);
  return record?.publicKeyBase64 || null;
}

/**
 * Derive a deterministic AES-256-GCM shared key between current user and peer.
 */
export async function deriveDirectKey(userId: string, peerPublicKeyBase64: string): Promise<CryptoKey> {
  const cacheKey = `${userId}:${peerPublicKeyBase64}`;
  const cached = directKeyCache.get(cacheKey);
  if (cached) return cached;

  const privateKey = await loadPrivateKey(userId);
  const peerPublicKey = await crypto.subtle.importKey(
    'spki',
    base64ToArrayBuffer(peerPublicKeyBase64),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );

  const sharedKey = await crypto.subtle.deriveKey(
    { name: 'ECDH', public: peerPublicKey },
    privateKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );

  directKeyCache.set(cacheKey, sharedKey);
  return sharedKey;
}

export async function encryptText(
  aesKey: CryptoKey,
  plaintext: string
): Promise<{ ciphertext: string; iv: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, encoded);
  return {
    ciphertext: arrayBufferToBase64(encrypted),
    iv: arrayBufferToBase64(iv.buffer),
  };
}

export async function decryptText(
  aesKey: CryptoKey,
  ciphertext: string,
  iv: string
): Promise<string> {
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(base64ToArrayBuffer(iv)) },
    aesKey,
    base64ToArrayBuffer(ciphertext)
  );
  return new TextDecoder().decode(decrypted);
}

export async function encryptFileBlob(
  aesKey: CryptoKey,
  file: Blob
): Promise<{ encryptedBlob: Blob; iv: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const buffer = await file.arrayBuffer();
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, buffer);
  return {
    encryptedBlob: new Blob([encrypted], { type: 'application/octet-stream' }),
    iv: arrayBufferToBase64(iv.buffer),
  };
}

export async function decryptFileBuffer(
  aesKey: CryptoKey,
  encryptedBuffer: ArrayBuffer,
  iv: string,
  mimeType: string
): Promise<Blob> {
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(base64ToArrayBuffer(iv)) },
    aesKey,
    encryptedBuffer
  );
  return new Blob([decrypted], { type: mimeType || 'application/octet-stream' });
}

/**
 * Group E2EE: generate an AES-256-GCM group key and wrap it per member.
 */
export async function generateGroupKey(): Promise<{ key: CryptoKey; rawBase64: string }> {
  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  const raw = await crypto.subtle.exportKey('raw', key);
  return { key, rawBase64: arrayBufferToBase64(raw) };
}

export async function wrapGroupKeyForMember(
  senderUserId: string,
  memberPublicKeyBase64: string,
  rawGroupKeyBase64: string,
  keyVersion = 1
): Promise<IEncryptedGroupKeyEntry> {
  const sharedKey = await deriveDirectKey(senderUserId, memberPublicKeyBase64);
  const { ciphertext, iv } = await encryptText(sharedKey, rawGroupKeyBase64);
  const senderPublicKey = (await getLocalPublicKeyBase64(senderUserId)) || '';
  return { ciphertext, iv, senderPublicKey, keyVersion };
}

export async function unwrapGroupKey(
  userId: string,
  conversationId: string,
  entry: IEncryptedGroupKeyEntry
): Promise<CryptoKey> {
  const cacheKey = `${conversationId}:v${entry.keyVersion || 1}`;
  const cached = groupKeyCache.get(cacheKey);
  if (cached) return cached;

  const sharedKey = await deriveDirectKey(userId, entry.senderPublicKey);
  const rawGroupKeyBase64 = await decryptText(sharedKey, entry.ciphertext, entry.iv);

  const groupKey = await crypto.subtle.importKey(
    'raw',
    base64ToArrayBuffer(rawGroupKeyBase64),
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );

  groupKeyCache.set(cacheKey, groupKey);
  return groupKey;
}

/**
 * PIN-protected private key backup & restore (PBKDF2 + AES-256-GCM)
 */
async function deriveBackupKeyFromPin(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function createEncryptedKeyBackup(
  userId: string,
  pin: string
): Promise<{ ciphertext: string; iv: string; salt: string }> {
  const record = await getStoredRecord(userId);
  if (!record) throw new Error('No local E2EE key pair found to back up');

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const backupKey = await deriveBackupKeyFromPin(pin, salt);
  const payload = JSON.stringify({
    publicKeyJwk: record.publicKeyJwk,
    privateKeyJwk: record.privateKeyJwk,
    publicKeyBase64: record.publicKeyBase64,
  });

  const { ciphertext, iv } = await encryptText(backupKey, payload);
  return {
    ciphertext,
    iv,
    salt: arrayBufferToBase64(salt.buffer),
  };
}

export async function restoreEncryptedKeyBackup(
  userId: string,
  pin: string,
  backup: { ciphertext: string; iv: string; salt: string }
): Promise<string> {
  const salt = new Uint8Array(base64ToArrayBuffer(backup.salt));
  const backupKey = await deriveBackupKeyFromPin(pin, salt);
  const decryptedJson = await decryptText(backupKey, backup.ciphertext, backup.iv);
  const parsed = JSON.parse(decryptedJson) as {
    publicKeyJwk: JsonWebKey;
    privateKeyJwk: JsonWebKey;
    publicKeyBase64: string;
  };

  await saveStoredRecord({
    userId,
    publicKeyJwk: parsed.publicKeyJwk,
    privateKeyJwk: parsed.privateKeyJwk,
    publicKeyBase64: parsed.publicKeyBase64,
    createdAt: Date.now(),
  });

  directKeyCache.clear();
  groupKeyCache.clear();
  return parsed.publicKeyBase64;
}

/**
 * Generate a human-verifiable Safety Number fingerprint for 1-on-1 E2EE chats.
 */
export async function computeSafetyNumber(pubKeyA: string, pubKeyB: string): Promise<string> {
  const sorted = [pubKeyA, pubKeyB].sort().join('|');
  const hashBuffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sorted));
  const bytes = new Uint8Array(hashBuffer);
  const chunks: string[] = [];
  for (let i = 0; i < 24; i += 2) {
    const num = ((bytes[i] << 8) | bytes[i + 1]) % 100000;
    chunks.push(num.toString().padStart(5, '0'));
  }
  return chunks.join(' ');
}
