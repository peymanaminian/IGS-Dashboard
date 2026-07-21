/** تبدیل تاریخ جلالی به میلادی. پورت‌شده عیناً از منطق موجود در گزارش‌های HTML قبلی. */
export function jalaliToGregorian(jyIn: number | string, jmIn: number | string, jdIn: number | string): [number, number, number] {
  const jy = parseInt(String(jyIn), 10) + 1595;
  const jm = parseInt(String(jmIn), 10);
  const jd = parseInt(String(jdIn), 10);

  let days =
    -355668 +
    365 * jy +
    Math.floor(jy / 33) * 8 +
    Math.floor(((jy % 33) + 3) / 4) +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);

  let gy = 400 * Math.floor(days / 146097);
  days = days % 146097;
  if (days > 36524) {
    days -= 1;
    gy += 100 * Math.floor(days / 36524);
    days = days % 36524;
    if (days >= 365) days += 1;
  }
  gy += 4 * Math.floor(days / 1461);
  days = days % 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const isLeap = gy % 4 === 0 && (gy % 100 !== 0 || gy % 400 === 0);
  const daysInMonth = [0, 31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  gd = Math.floor(gd);
  while (gm < 12 && gd > daysInMonth[gm + 1]) {
    gd -= daysInMonth[gm + 1];
    gm += 1;
  }
  gm += 1;
  return [gy, gm, gd];
}

/** تاریخ جلالی به فرمت "1405/04/21" را به Date میلادی (UTC) تبدیل می‌کند. */
export function parseJalaliStr(s: string | null | undefined): Date | null {
  if (!s) return null;
  const parts = String(s).trim().split("/");
  if (parts.length !== 3) return null;
  const [gy, gm, gd] = jalaliToGregorian(parts[0], parts[1], parts[2]);
  try {
    return new Date(Date.UTC(gy, gm - 1, gd));
  } catch {
    return null;
  }
}

export function daysBetween(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}

const FARSI_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

/** ارقام لاتین یک رشته/عدد را به ارقام فارسی تبدیل می‌کند (برای نمایش در UI). */
export function toFarsiDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => FARSI_DIGITS[Number(d)]);
}
