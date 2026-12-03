import React from 'react';
import {
  Utensils,
  Car,
  ShoppingBag,
  Zap,
  Gamepad2,
  HeartPulse,
  GraduationCap,
  CreditCard,
  Gift,
  MoreHorizontal,
  Briefcase,
  Laptop,
  TrendingUp,
  Sparkles,
  ShieldCheck,
  Plane,
  Home,
  Smartphone,
  Coffee,
  PiggyBank,
  Target,
  Wallet as WalletIcon,
  ArrowLeftRight,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; size?: number }>> = {
  Utensils,
  Car,
  ShoppingBag,
  Zap,
  Gamepad2,
  HeartPulse,
  GraduationCap,
  CreditCard,
  Gift,
  MoreHorizontal,
  Briefcase,
  Laptop,
  TrendingUp,
  Sparkles,
  ShieldCheck,
  Plane,
  Home,
  Smartphone,
  Coffee,
  PiggyBank,
  Target,
  Wallet: WalletIcon,
  ArrowLeftRight,
};

interface CategoryIconProps {
  name: string;
  size?: number;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ name, size = 18, className = '' }) => {
  const IconComp = ICON_MAP[name] || MoreHorizontal;
  return <IconComp size={size} className={className} />;
};
