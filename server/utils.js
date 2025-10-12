import { ROOM_CODE_ALPHABET, DEFAULT_ROOM_CODE_LENGTH } from './constants.js';

/**
 * Generate a random room code
 * @param {number} length - Length of the code (default: 6)
 * @returns {string} Generated room code
 */
import crypto from 'crypto';
import { ROOM_CODE_ALPHABET, DEFAULT_ROOM_CODE_LENGTH } from './constants.js';

export function genCode(length = DEFAULT_ROOM_CODE_LENGTH) {
  if (!Number.isInteger(length) || length <= 0) {
    throw new Error('length must be a positive integer');
  }
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ROOM_CODE_ALPHABET[crypto.randomInt(0, ROOM_CODE_ALPHABET.length)];
  }
  return code;
}
/**
 * Get current timestamp in milliseconds
 * @returns {number} Current timestamp
 */
export function nowMs() {
  return Date.now();
}
