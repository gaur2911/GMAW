/**
 * Credential redaction. Runs BEFORE a document is split into chunks, so secrets
 * (for example the administrator password in the troubleshooting sheet) never
 * reach the database, the search index, the course generator or the tutor.
 *
 * Two layers:
 *   1. Words like "password", "PIN", "passcode" followed by a value that looks like a secret.
 *   2. Well-known key formats (API keys, tokens, private keys).
 * Ordinary sentences such as "a password is required" are left alone.
 */

export const REDACTED = "[REDACTED]";

// Words that introduce a secret value.
const KEYWORD =
  /\b(?:pass(?:word|code|wd|key|phrase)s?|pwd|pin(?:\s+(?:code|number))?|(?:admin(?:istrator)?|access|login|unlock|service|master)\s+(?:code|key|pin))\b/gi;

// What may sit between the keyword and the value: "is", ":", "(", quotes, and so on.
const TAIL =
  /^[\s:=\-–—,]*(?:(?:is|are|was|will be|to|as|of|set to|=)\b)?[\s:=\-–—,]*([("'“‘[])?\s*([^\s)"'”’\],;]{3,64})/i;

const SECRET_PATTERNS: RegExp[] = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  /\bsk-[A-Za-z0-9_-]{20,}\b/g, // Anthropic / OpenAI style keys
  /\bpa-[A-Za-z0-9_-]{20,}\b/g, // Voyage keys
  /\bAKIA[0-9A-Z]{16}\b/g, // AWS access key id
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g, // GitHub tokens
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, // JWTs
  /\b(?:api[_-]?key|apikey|secret|token|bearer)\s*[:=]\s*["']?[A-Za-z0-9_.\-]{12,}["']?/gi,
];

function looksLikeSecret(token: string, opener: string | undefined): boolean {
  if (/\d/.test(token)) return true; // digits: "1111", "Admin@123"
  if (/[!@#$%^&*_+=/]/.test(token)) return true; // symbols
  // A quoted word, e.g. password "welder" (but not plain brackets such as "(see below)")
  if (opener && /["'“‘]/.test(opener) && token.length >= 4) return true;
  return false;
}

export interface RedactionResult {
  text: string;
  count: number;
}

export function redactCredentials(input: string): RedactionResult {
  let count = 0;
  let out = "";
  let last = 0;

  KEYWORD.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = KEYWORD.exec(input)) !== null) {
    const afterKeyword = m.index + m[0].length;
    const tail = input.slice(afterKeyword, afterKeyword + 60);
    const t = TAIL.exec(tail);
    if (!t) continue;
    const opener = t[1];
    const token = t[2];
    if (!looksLikeSecret(token, opener)) continue;
    const tokenStart = afterKeyword + t[0].length - token.length;
    out += input.slice(last, tokenStart) + REDACTED;
    last = tokenStart + token.length;
    count++;
    KEYWORD.lastIndex = last;
  }
  out += input.slice(last);

  for (const pattern of SECRET_PATTERNS) {
    out = out.replace(pattern, () => {
      count++;
      return REDACTED;
    });
  }
  return { text: out, count };
}

/**
 * Chunks that describe administrator-only machine procedures (configuration menus,
 * calibration, hard reset, system set-up) are flagged so student answers never use them.
 * Students are told to ask their teacher or technician instead.
 *
 * A passing mention is not enough: a control panel list that says "system settings (administrator only)"
 * stays available to students. A chunk is flagged when
 *   - it names the administrator several times, or
 *   - it contains an administrator procedure phrase, or
 *   - its section title is about configuration, calibration or a hard reset.
 */
const ADMIN_PHRASES =
  /\bhard reset\b|\bconfigure (?:your )?atweldsim\b|\bconfigure camera set\b|\bcalibrat(?:e|ion|ing)\b.{0,60}\b(?:camera|electrode|pattern)\b|\blog in as administrator\b|\badministrator user\b.{0,40}\b(?:enter|password)\b/i;
const ADMIN_TITLE = /\b(?:configur\w*|calibrat\w*|administrator|hard reset|check displays?)\b/i;

export function isAdminOnly(text: string, sectionTitle?: string | null): boolean {
  if ((text.match(/\badministrator\b/gi) ?? []).length >= 3) return true;
  if (ADMIN_PHRASES.test(text)) return true;
  return !!sectionTitle && ADMIN_TITLE.test(sectionTitle);
}
