/**
 * نرمال‌سازی نام مشتری برای تطبیق بین سیستم عملیاتی و سیستم مالی.
 * پورت‌شده عیناً از منطق موجود در گزارش‌های HTML قبلی (بخش ۴ سند مفروضات).
 * بدون این نرمال‌سازی حدود ۱۰٪ از جستجوها به‌صورت خاموش شکست می‌خورند.
 */
export function normalizeCustomerName(name: string | null | undefined): string {
  let s = String(name || "");

  // حروف عربی -> فارسی
  s = s.replace(/ي/g, "ی"); // ي -> ی
  s = s.replace(/ك/g, "ک"); // ك -> ک
  s = s.replace(/ة/g, "ه"); // ة -> ه
  s = s.replace(/[ً-ٰٟۖ-ۭ]/g, ""); // اعراب
  s = s.replace(/[‌‏‎]/g, " "); // نیم‌فاصله/کاراکترهای جهت‌دهی
  s = s.replace(/\*/g, " ");
  s = s.replace(/[.,/#!$%^&*;:{}=\-_`~()"'ًٌٍَُِّْ]/g, " ");
  s = s.replace(/\s+/g, " ").trim();

  const stripWords = ["شرکت", "موسسه", "مؤسسه", "اداره کل", "اداره", "سازمان", "گروه", "شركت"];
  stripWords.forEach((w) => {
    const re = new RegExp("(^|\\s)" + w + "(\\s|$)", "g");
    s = s.replace(re, " ");
  });
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

/** خط‌تیره‌های اضافه‌ی ابتدا/انتهای نام مشتری (مثل «--- مشتریان متفرقه پوز») را حذف می‌کند. */
export function cleanCustomerName(n: string | null | undefined): string {
  return String(n ?? "")
    .trim()
    .replace(/^-+\s*/, "")
    .replace(/\s*-+$/, "")
    .trim();
}
