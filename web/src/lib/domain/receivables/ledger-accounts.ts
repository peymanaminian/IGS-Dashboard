/**
 * نگاشت کد حساب دفتر معین مطالبات (۱۲۱/۱۳۱) -> گروه و برچسب.
 * پورت‌شده عیناً از منطق موجود در گزارش‌های HTML قبلی.
 */
export type LedgerAccountGroup = {
  group: "net" | "kosorat" | "excluded";
  type?: "insurance" | "retention" | "other";
  label: string;
};

export const LEDGER_ACCOUNT_GROUPS: Record<string, LedgerAccountGroup> = {
  "121/011/011": { group: "net", label: "اسناد دریافتنی تجاری" },
  "121/012/011": { group: "net", label: "حساب دریافتنی تجاری (ریالی)" },
  "121/012/012": { group: "net", label: "شرکت‌های گروه" },
  "121/012/014": { group: "net", label: "حساب دریافتنی تجاری (ارزی)" },
  "121/012/016": { group: "net", label: "علی‌الحساب دریافتی" },
  "131/012/011": { group: "excluded", label: "سپرده ضمانت‌نامه بانکی" },
  "131/012/012": { group: "kosorat", type: "retention", label: "سپرده حسن انجام کار (ریالی)" },
  "131/012/013": { group: "kosorat", type: "insurance", label: "سپرده بیمه (ریالی)" },
  "131/012/015": { group: "kosorat", type: "other", label: "ودایع دریافتنی" },
  "131/012/017": { group: "kosorat", type: "insurance", label: "سپرده بیمه (ارزی)" },
  "131/012/018": { group: "kosorat", type: "retention", label: "سپرده حسن انجام کار (ارزی)" },
  "131/012/019": { group: "kosorat", type: "other", label: "سایر سپرده‌ها (ریالی)" },
  "131/012/020": { group: "kosorat", type: "other", label: "سایر سپرده‌های ضمانت‌نامه (ارزی)" },
  "131/011/011": { group: "excluded", label: "جاری کارکنان" },
  "131/011/012": { group: "excluded", label: "مساعده کارکنان" },
  "131/011/013": { group: "excluded", label: "وام کارکنان" },
  "131/015/001": { group: "excluded", label: "اجاره دریافتنی ساختمان" },
  "131/016": { group: "excluded", label: "سایر حساب‌های دریافتنی اشخاص" },
  "131/017": { group: "excluded", label: "سایر حساب‌های دریافتنی" },
};
