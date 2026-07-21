import { Department } from "@/generated/prisma/enums";

/**
 * نگاشت کد دو‌حرفی پرونده -> دپارتمان.
 * منبع: بخش ۲.۳ فایل مفروضات_داشبورد_جامع.md — این نگاشت در کل سیستم
 * (مطالبات، درآمد، صفحه اصلی) باید عیناً یکسان باشد تا شاخص‌های ترکیبی درست جمع شوند.
 */
export const SECTION_CODE_TO_DEPARTMENT: Record<string, Department> = {
  OI: Department.SITE_OPERATIONS,
  PI: Department.SITE_OPERATIONS,
  CA: Department.COMPLIANCE_INSPECTION,
  CM: Department.COMPLIANCE_INSPECTION,
  EI: Department.MACHINERY_EQUIPMENT_INSPECTION,
  AI: Department.MACHINERY_EQUIPMENT_INSPECTION,
  CV: Department.GOODS_SHIP_INSPECTION,
  TV: Department.SPECIAL_DEVELOPMENT,
};

export const DEPARTMENT_LABELS_FA: Record<Department, string> = {
  [Department.SITE_OPERATIONS]: "سایت و عملیات",
  [Department.COMPLIANCE_INSPECTION]: "ارزیابی انطباق",
  [Department.MACHINERY_EQUIPMENT_INSPECTION]: "بازرسی ماشین‌آلات و تجهیزات",
  [Department.GOODS_SHIP_INSPECTION]: "بازرسی کالا و کشتی",
  [Department.SPECIAL_DEVELOPMENT]: "توسعه ویژه",
};

const UNKNOWN_SECTION_LABEL = "نامشخص";

/** دپارتمان یک پرونده را از دو حرف ابتدایی کد کیس/پرونده تشخیص می‌دهد. */
export function departmentOfCaseCode(caseCode: string): Department | null {
  const prefix = String(caseCode || "").trim().slice(0, 2).toUpperCase();
  return SECTION_CODE_TO_DEPARTMENT[prefix] ?? null;
}

/** برچسب فارسی بخش برای یک کد پرونده؛ برای کدهای ناشناخته «نامشخص (کد)» برمی‌گرداند. */
export function sectionLabelOfCaseCode(caseCode: string): string {
  const dept = departmentOfCaseCode(caseCode);
  if (dept) return DEPARTMENT_LABELS_FA[dept];
  const prefix = String(caseCode || "").trim().slice(0, 2).toUpperCase();
  return `${UNKNOWN_SECTION_LABEL} (${prefix})`;
}
