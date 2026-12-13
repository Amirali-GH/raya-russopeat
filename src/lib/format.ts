/** Pure helpers safe to import from both server pages and client scripts. */

export function faNum(value: number): string {
  return new Intl.NumberFormat("fa-IR").format(value);
}

export function formatToman(amount: number): string {
  return `${faNum(amount)} تومان`;
}

export function enDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .trim();
}

export function safeJson(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function clampQty(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(200, Math.max(1, Math.round(value)));
}

export function productPath(slug: string): string {
  return `/kharid-pit-mas/${slug}`;
}

export function inquiryPath(productName?: string): string {
  if (!productName) return "/sefaresh";
  return `/sefaresh?product=${encodeURIComponent(productName)}`;
}

export function whatsappHref(e164: string, text?: string): string {
  const base = `https://wa.me/${e164.replace(/\D/g, "")}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function telegramHref(username: string): string {
  return `https://t.me/${username.replace(/^@/, "")}`;
}

export function isMobile(phone: string): boolean {
  return /^09\d{9}$/.test(enDigits(phone).replace(/\s|-/g, ""));
}

export function cleanText(input: string, max: number): string {
  return input.replace(/[\u0000-\u001F]/g, "").trim().slice(0, max);
}
