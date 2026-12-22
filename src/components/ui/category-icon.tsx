import React from "react";
import {
  Briefcase,
  Building2,
  Car,
  CircleDollarSign,
  CreditCard,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  Receipt,
  ShoppingBag,
  Store,
  Tag,
  Utensils,
  Wallet,
  Wrench,
} from "lucide-react";

export const CATEGORY_ICON_OPTIONS = [
  { id: "tag", label: "Tag" },
  { id: "briefcase", label: "Gaji / Kerja" },
  { id: "store", label: "Penjualan" },
  { id: "laptop", label: "Freelance" },
  { id: "gift", label: "Bonus" },
  { id: "circle-dollar-sign", label: "Keuangan" },
  { id: "utensils", label: "Makanan" },
  { id: "car", label: "Transportasi" },
  { id: "shopping-bag", label: "Belanja" },
  { id: "receipt", label: "Tagihan" },
  { id: "graduation-cap", label: "Pendidikan" },
  { id: "building-2", label: "Operasional" },
  { id: "wrench", label: "Peralatan" },
  { id: "home", label: "Tempat Tinggal" },
  { id: "heart-pulse", label: "Kesehatan" },
  { id: "wallet", label: "Dompet" },
  { id: "landmark", label: "Bank" },
  { id: "credit-card", label: "Kartu" },
] as const;

export function CategoryIcon({
  name,
  className = "h-4 w-4",
}: {
  name: string;
  className?: string;
}) {
  switch (name) {
    case "briefcase":
      return <Briefcase className={className} aria-hidden="true" />;
    case "store":
      return <Store className={className} aria-hidden="true" />;
    case "laptop":
      return <Laptop className={className} aria-hidden="true" />;
    case "gift":
      return <Gift className={className} aria-hidden="true" />;
    case "circle-dollar-sign":
      return <CircleDollarSign className={className} aria-hidden="true" />;
    case "utensils":
      return <Utensils className={className} aria-hidden="true" />;
    case "car":
      return <Car className={className} aria-hidden="true" />;
    case "shopping-bag":
      return <ShoppingBag className={className} aria-hidden="true" />;
    case "receipt":
      return <Receipt className={className} aria-hidden="true" />;
    case "graduation-cap":
      return <GraduationCap className={className} aria-hidden="true" />;
    case "building-2":
      return <Building2 className={className} aria-hidden="true" />;
    case "wrench":
      return <Wrench className={className} aria-hidden="true" />;
    case "home":
      return <Home className={className} aria-hidden="true" />;
    case "heart-pulse":
      return <HeartPulse className={className} aria-hidden="true" />;
    case "wallet":
      return <Wallet className={className} aria-hidden="true" />;
    case "landmark":
      return <Landmark className={className} aria-hidden="true" />;
    case "credit-card":
      return <CreditCard className={className} aria-hidden="true" />;
    default:
      return <Tag className={className} aria-hidden="true" />;
  }
}
