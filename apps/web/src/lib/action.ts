export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

export const ok = (message?: string): ActionResult => ({ ok: true, message });
export const fail = (error: string): ActionResult => ({ ok: false, error });

/** FormData → plain object; repeated keys (checkbox groups) become arrays when listed. */
export function formToObject(form: FormData, arrayKeys: string[] = []): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of new Set(form.keys())) {
    out[key] = arrayKeys.includes(key) ? form.getAll(key) : form.get(key);
  }
  for (const key of arrayKeys) if (!(key in out)) out[key] = [];
  return out;
}
