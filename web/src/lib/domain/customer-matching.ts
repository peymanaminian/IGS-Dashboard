import { normalizeCustomerName } from "./persian-text";

export type CustomerMatchResult = {
  mapAtoB: Record<string, string>;
  unmatchedA: string[];
  unmatchedB: string[];
};

/**
 * تطبیق نام مشتری سه‌مرحله‌ای بین دو منبع (مثلاً سیستم عملیاتی و سیستم مالی).
 * پورت‌شده عیناً از منطق موجود در گزارش‌های HTML قبلی (بخش ۴ سند مفروضات):
 * ۱) تطبیق دقیق پس از نرمال‌سازی، ۲) تطبیق زیررشته‌ای (حداقل طول ۴)،
 * ۳) تطبیق زیررشته‌ای بدون فاصله (برای تفاوت‌های فاصله‌گذاری مثل «پترو آرمند» / «پتروآرمند»).
 */
type NormName = { raw: string; norm: string };

function findBestContainmentMatch(
  needle: string,
  candidates: NormName[],
  usedB: Set<string>,
  minLength: number,
): NormName | null {
  let best: NormName | null = null;
  let bestLen = 0;
  for (const candidate of candidates) {
    if (usedB.has(candidate.raw) || candidate.norm.length < minLength) continue;
    if (needle.includes(candidate.norm) || candidate.norm.includes(needle)) {
      const len = Math.min(needle.length, candidate.norm.length);
      if (len > bestLen) {
        bestLen = len;
        best = candidate;
      }
    }
  }
  return best;
}

export function matchCustomerNames(namesA: string[], namesB: string[]): CustomerMatchResult {
  const normA = namesA.map((n) => ({ raw: n, norm: normalizeCustomerName(n) }));
  const normB = namesB.map((n) => ({ raw: n, norm: normalizeCustomerName(n) }));
  const mapAtoB: Record<string, string> = {};
  const usedB = new Set<string>();

  // pass 1: exact normalized match
  for (const a of normA) {
    const hit = normB.find((b) => !usedB.has(b.raw) && b.norm === a.norm && a.norm.length > 0);
    if (hit) {
      mapAtoB[a.raw] = hit.raw;
      usedB.add(hit.raw);
    }
  }

  // pass 2: containment match (longer side contains shorter), min length guard
  for (const a of normA) {
    if (mapAtoB[a.raw] || a.norm.length < 4) continue;
    const best = findBestContainmentMatch(a.norm, normB, usedB, 4);
    if (best) {
      mapAtoB[a.raw] = best.raw;
      usedB.add(best.raw);
    }
  }

  // pass 3: space-stripped containment (catches spacing variants)
  for (const a of normA) {
    if (mapAtoB[a.raw]) continue;
    const aStripped = a.norm.replace(/\s+/g, "");
    if (aStripped.length < 4) continue;
    const strippedB = normB.map((b) => ({ raw: b.raw, norm: b.norm.replace(/\s+/g, "") }));
    const best = findBestContainmentMatch(aStripped, strippedB, usedB, 4);
    if (best) {
      mapAtoB[a.raw] = best.raw;
      usedB.add(best.raw);
    }
  }

  const unmatchedA = namesA.filter((n) => !mapAtoB[n]);
  const unmatchedB = namesB.filter((n) => !usedB.has(n));
  return { mapAtoB, unmatchedA, unmatchedB };
}
