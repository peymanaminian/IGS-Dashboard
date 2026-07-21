import { Domain } from "@/generated/prisma/enums";

export const DOMAIN_META: Record<
  Domain,
  { label: string; href: string; icon: string; isBuilt: boolean }
> = {
  [Domain.RECEIVABLES]: { label: "مطالبات", href: "/receivables", icon: "💰", isBuilt: false },
  [Domain.REVENUE]: { label: "درآمد", href: "/revenue", icon: "📈", isBuilt: false },
  [Domain.HR]: { label: "منابع انسانی", href: "/hr", icon: "👥", isBuilt: false },
  [Domain.COST]: { label: "هزینه و سود و زیان", href: "/cost", icon: "🧾", isBuilt: false },
  [Domain.PERFORMANCE]: { label: "عملکرد", href: "/performance", icon: "🎯", isBuilt: false },
};

export const DOMAIN_ORDER: Domain[] = [
  Domain.REVENUE,
  Domain.COST,
  Domain.HR,
  Domain.PERFORMANCE,
  Domain.RECEIVABLES,
];
