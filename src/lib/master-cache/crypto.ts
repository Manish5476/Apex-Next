/**
 * Web Crypto API (AES-GCM 256-bit) encryption-at-rest utilities for Master Cache.
 *
 * SECURITY NOTE:
 * Encrypting IndexedDB records with a non-extractable CryptoKey protects master
 * data at rest on disk (e.g., shared machines or copied browser profiles).
 * It does NOT protect against XSS attacks executing within the same origin;
 * a strict Content-Security-Policy (CSP) is required as a complementary control.
 */

export interface EncryptedBlob {
  iv: string;
  ciphertext: string;
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

class MasterCryptoManager {
  private memoryKey: CryptoKey | null = null;
  private keyOrgId: string | null = null;
  private keyUserId: string | null = null;

  /**
   * Imports a 256-bit base64 key from the server as a NON-EXTRACTABLE AES-GCM CryptoKey.
   * Stored strictly in JS heap memory — never persisted to localStorage, sessionStorage, or IndexedDB.
   */
  async setKeyFromBase64(base64Key: string, orgId: string, userId: string): Promise<CryptoKey> {
    const rawBytes = base64ToBytes(base64Key);
    const keyBuffer = new ArrayBuffer(rawBytes.byteLength);
    new Uint8Array(keyBuffer).set(rawBytes);

    const key = await crypto.subtle.importKey(
      'raw',
      keyBuffer,
      { name: 'AES-GCM', length: 256 },
      false, // non-extractable
      ['encrypt', 'decrypt']
    );

    this.memoryKey = key;
    this.keyOrgId = orgId;
    this.keyUserId = userId;
    return key;
  }

  getKey(orgId: string, userId: string): CryptoKey | null {
    if (!this.memoryKey || this.keyOrgId !== orgId || this.keyUserId !== userId) {
      return null;
    }
    return this.memoryKey;
  }

  destroyKey(): void {
    this.memoryKey = null;
    this.keyOrgId = null;
    this.keyUserId = null;
  }

  async encryptJson<T>(key: CryptoKey, data: T): Promise<EncryptedBlob> {
    const iv = new Uint8Array(12);
    crypto.getRandomValues(iv);
    const encoded = new TextEncoder().encode(JSON.stringify(data));
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encoded
    );
    return {
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(encrypted)),
    };
  }

  async decryptJson<T>(key: CryptoKey, blob: EncryptedBlob): Promise<T> {
    const ivBytes = base64ToBytes(blob.iv);
    const iv = new ArrayBuffer(ivBytes.byteLength);
    new Uint8Array(iv).set(ivBytes);

    const cipherBytes = base64ToBytes(blob.ciphertext);
    const cipherBuf = new ArrayBuffer(cipherBytes.byteLength);
    new Uint8Array(cipherBuf).set(cipherBytes);

    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      cipherBuf
    );
    const json = new TextDecoder().decode(decrypted);
    return JSON.parse(json) as T;
  }
}

export const masterCrypto = new MasterCryptoManager();
