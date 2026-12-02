/**
 * Blocks contact details in chat before the traveler has an active pass.
 * This is a soft guard: once a pass is active, contact sharing is unlocked
 * on purpose (staying friends is the point of the product — see README).
 */
const PLATFORMS =
  'insta(?:gram)?|ig|kakao(?:talk)?|whats\\s?app|line|telegram|wechat|snap(?:chat)?|discord|카톡|카카오톡?|인스타|라인';

const PATTERNS: RegExp[] = [
  // emails
  /[\w.+-]+@[\w-]+\.[a-z]{2,}/i,
  // @handles
  /(^|\s)@[\w.]{3,}/,
  // URLs
  /(https?:\/\/|www\.)\S+/i,
  // "kakao: minji22", "insta id minji_22", "my line is minji22"
  new RegExp(`(?<![a-z])(${PLATFORMS})\\s*(id)?\\s*([:：=]|\\bis\\b)\\s*[\\w.\\-]{3,}`, 'i'),
  new RegExp(`(?<![a-z])(${PLATFORMS})\\s+id\\s+[\\w.\\-]{3,}`, 'i'),
];

/** Phone numbers: a run of digits/separators containing 9+ digits. */
function hasPhoneNumber(text: string): boolean {
  const runs = text.match(/\+?[\d][\d\s\-().]{6,}[\d]/g) ?? [];
  return runs.some((r) => {
    const digits = r.replace(/\D/g, '');
    // "2024 - 2025" style ranges have only 8 digits; Korean mobiles have 10–11
    return digits.length >= 9;
  });
}

export function containsContactInfo(text: string): boolean {
  return hasPhoneNumber(text) || PATTERNS.some((p) => p.test(text));
}
