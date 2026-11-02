/** Escape user input before using it inside a RegExp / $regex. */
export const escapeRegex = (input: string): string =>
  input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
