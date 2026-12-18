import { en } from "@/lib/i18n/en";

/**
 * Text lookup. All user-facing copy lives in one messages file per language (en.ts).
 * To add a language later: copy en.ts to hi.ts (for example), translate the values,
 * and pick the dictionary here (for example from a cookie or the user's profile).
 *
 *   t("home.title")                    -> "Your learning path"
 *   t("quiz.score", { n: 8, total: 10 }) -> "You scored 8 of 10." (uses {n} and {total} in the message)
 */
export type MessageKey = keyof typeof en;

const dictionaries: Record<string, Record<string, string>> = { en };
const current = "en";

export function t(key: MessageKey | (string & {}), vars?: Record<string, string | number>): string {
  const dict = dictionaries[current];
  let msg = dict[key];
  if (msg === undefined) {
    if (process.env.NODE_ENV !== "production") console.warn(`Missing text for key "${key}"`);
    return key;
  }
  if (vars) {
    for (const [k, v] of Object.entries(vars)) msg = msg.split(`{${k}}`).join(String(v));
  }
  return msg;
}
