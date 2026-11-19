/** Bank detail validation. Full numbers are validated in the browser and never stored (only a mask). */
const IBAN_LENGTH: Record<string, number> = { GB: 22, DE: 22, FR: 27, AE: 23, SA: 24, NL: 18, IE: 22, CH: 21, LU: 20 };

export function normalizeIban(s: string): string {
  return s.replace(/\s+/g, "").toUpperCase();
}

export function validateIban(input: string): { ok: boolean; reason?: string; country?: string } {
  const iban = normalizeIban(input);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) return { ok: false, reason: "An IBAN starts with a 2-letter country code and 2 check digits." };
  const country = iban.slice(0, 2);
  const len = IBAN_LENGTH[country];
  if (!len) return { ok: false, reason: `IBANs from ${country} are not supported yet.`, country };
  if (iban.length !== len) return { ok: false, reason: `A ${country} IBAN has ${len} characters; this one has ${iban.length}.`, country };
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  const numeric = rearranged.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let rem = 0;
  for (const ch of numeric) rem = (rem * 10 + Number(ch)) % 97;
  return rem === 1 ? { ok: true, country } : { ok: false, reason: "The check digits do not match. Check for a typo.", country };
}

export function validateAbaRouting(routing: string): boolean {
  if (!/^\d{9}$/.test(routing)) return false;
  const d = routing.split("").map(Number);
  const sum = 3 * (d[0]! + d[3]! + d[6]!) + 7 * (d[1]! + d[4]! + d[7]!) + (d[2]! + d[5]! + d[8]!);
  return sum % 10 === 0;
}

export function maskAccount(s: string): string {
  const clean = s.replace(/\s+/g, "");
  return `•••• ${clean.slice(-4)}`;
}
