// Ethiopian mobile numbers: 09XXXXXXXX or 07XXXXXXXX, or +2519XXXXXXXX / +2517XXXXXXXX.
export const ETHIOPIAN_PHONE_PATTERN = /^(?:\+251|251|0)[79]\d{8}$/;

// Returns the number in international form (+2519XXXXXXXX), or null if it is not valid.
export function normalizeEthiopianPhone(input: string): string | null {
  const cleaned = input.replace(/[\s-]/g, '');
  if (!ETHIOPIAN_PHONE_PATTERN.test(cleaned)) {
    return null;
  }
  const national = cleaned.replace(/^(?:\+251|251|0)/, '');
  return `+251${national}`;
}
