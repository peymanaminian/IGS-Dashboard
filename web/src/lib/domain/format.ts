import { toFarsiDigits } from "./jalali";

/** عدد را با جداکننده‌ی هزارگان و ارقام فارسی برای نمایش در UI فرمت می‌کند. */
export function formatRial(n: number): string {
  const rounded = Math.round(n);
  return toFarsiDigits(rounded.toLocaleString("en-US"));
}

export function formatPercent(n: number, digits = 1): string {
  return toFarsiDigits(n.toFixed(digits)) + "٪";
}
