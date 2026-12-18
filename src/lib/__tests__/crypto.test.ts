import { describe, it, expect } from 'vitest';
import { generateRoomKey, deriveRoomKeyFromCode, encryptText, decryptText } from '../crypto';

describe('E2EE Web Crypto helpers', () => {
  it('generates a 32-byte URL-safe key and round-trips plaintext', async () => {
    const key = await generateRoomKey();
    expect(key.length).toBeGreaterThan(30);

    const { ciphertext, iv } = await encryptText('Meet at Pier 4, booth 2.', key);
    expect(ciphertext).not.toContain('Pier 4');

    const plaintext = await decryptText(ciphertext, iv, key);
    expect(plaintext).toBe('Meet at Pier 4, booth 2.');
  });

  it('rejects decryption with an invalid or wrong key', async () => {
    const key1 = await generateRoomKey();
    const key2 = await generateRoomKey();
    const { ciphertext, iv } = await encryptText('top secret', key1);

    await expect(decryptText(ciphertext, iv, key2)).rejects.toThrow();
    await expect(decryptText(ciphertext, iv, 'bad-key')).rejects.toThrow();
  });

  it('derives a deterministic 32-byte key from a room code for code-only joins', async () => {
    const k1 = await deriveRoomKeyFromCode('502-199');
    const k2 = await deriveRoomKeyFromCode('502-199');
    expect(k1).toBe(k2);

    const { ciphertext, iv } = await encryptText('hello from code join', k1);
    expect(await decryptText(ciphertext, iv, k2)).toBe('hello from code join');
  });
});
