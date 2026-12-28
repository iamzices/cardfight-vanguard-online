/** 128 random bits as 32 hexadecimal digits. `randomUUID` would be shorter, but only exists on secure pages. */
export const newSecret = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  );
