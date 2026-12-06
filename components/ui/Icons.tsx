import React from 'react';
import {
  Utensils,
  Coffee,
  Car,
  Bus,
  ShoppingBag,
  Film,
  HeartPulse,
  GraduationCap,
  Receipt,
  Home,
  Plane,
  Dog,
  Wrench,
  Apple,
  User,
  Gift,
  TrendingUp,
  Coins,
  Briefcase,
  HelpCircle,
  CreditCard,
  Smartphone,
  Banknote,
  Building2,
  QrCode,
  type LucideProps
} from 'lucide-react';

interface IconProps extends Omit<LucideProps, 'ref'> {
  id: string;
  showBadge?: boolean;
  colored?: boolean;
}

const CATEGORY_LIGHT_THEMES: Record<string, { bg: string; border: string; text: string }> = {
  food: { bg: 'bg-rose-500/12 dark:bg-rose-400/15', border: 'border-rose-500/30', text: 'text-rose-500 dark:text-rose-400' },
  coffee: { bg: 'bg-amber-600/12 dark:bg-amber-400/15', border: 'border-amber-600/30', text: 'text-amber-600 dark:text-amber-400' },
  transport: { bg: 'bg-teal-500/12 dark:bg-teal-400/15', border: 'border-teal-500/30', text: 'text-teal-600 dark:text-teal-400' },
  commute: { bg: 'bg-sky-500/12 dark:bg-sky-400/15', border: 'border-sky-500/30', text: 'text-sky-500 dark:text-sky-400' },
  shopping: { bg: 'bg-emerald-500/12 dark:bg-emerald-400/15', border: 'border-emerald-500/30', text: 'text-emerald-600 dark:text-emerald-400' },
  entertainment: { bg: 'bg-purple-500/12 dark:bg-purple-400/15', border: 'border-purple-500/30', text: 'text-purple-500 dark:text-purple-400' },
  health: { bg: 'bg-cyan-500/12 dark:bg-cyan-400/15', border: 'border-cyan-500/30', text: 'text-cyan-600 dark:text-cyan-400' },
  education: { bg: 'bg-yellow-500/12 dark:bg-yellow-400/15', border: 'border-yellow-500/30', text: 'text-yellow-600 dark:text-yellow-400' },
  bills: { bg: 'bg-violet-500/12 dark:bg-violet-400/15', border: 'border-violet-500/30', text: 'text-violet-500 dark:text-violet-400' },
  rent: { bg: 'bg-blue-500/12 dark:bg-blue-400/15', border: 'border-blue-500/30', text: 'text-blue-500 dark:text-blue-400' },
  travel: { bg: 'bg-orange-500/12 dark:bg-orange-400/15', border: 'border-orange-500/30', text: 'text-orange-500 dark:text-orange-400' },
  pet_care: { bg: 'bg-green-500/12 dark:bg-green-400/15', border: 'border-green-500/30', text: 'text-green-600 dark:text-green-400' },
  house_repair: { bg: 'bg-slate-500/12 dark:bg-slate-400/15', border: 'border-slate-500/30', text: 'text-slate-600 dark:text-slate-400' },
  groceries: { bg: 'bg-amber-500/12 dark:bg-amber-400/15', border: 'border-amber-500/30', text: 'text-amber-600 dark:text-amber-400' },
  personal: { bg: 'bg-fuchsia-500/12 dark:bg-fuchsia-400/15', border: 'border-fuchsia-500/30', text: 'text-fuchsia-500 dark:text-fuchsia-400' },
  gifts: { bg: 'bg-pink-500/12 dark:bg-pink-400/15', border: 'border-pink-500/30', text: 'text-pink-500 dark:text-pink-400' },
  investment: { bg: 'bg-emerald-500/12 dark:bg-emerald-400/15', border: 'border-emerald-500/30', text: 'text-emerald-500 dark:text-emerald-400' },
  salary: { bg: 'bg-yellow-500/12 dark:bg-yellow-400/15', border: 'border-yellow-500/30', text: 'text-yellow-600 dark:text-yellow-400' },
  freelance: { bg: 'bg-indigo-500/12 dark:bg-indigo-400/15', border: 'border-indigo-500/30', text: 'text-indigo-500 dark:text-indigo-400' },
};

const PAYMENT_LIGHT_THEMES: Record<string, { bg: string; border: string; text: string }> = {
  google_pay: { bg: 'bg-blue-500/12 dark:bg-blue-400/15', border: 'border-blue-500/30', text: 'text-blue-500 dark:text-blue-400' },
  phone_pe: { bg: 'bg-purple-500/12 dark:bg-purple-400/15', border: 'border-purple-500/30', text: 'text-purple-500 dark:text-purple-400' },
  paytm: { bg: 'bg-sky-500/12 dark:bg-sky-400/15', border: 'border-sky-500/30', text: 'text-sky-500 dark:text-sky-400' },
  cash: { bg: 'bg-emerald-500/12 dark:bg-emerald-400/15', border: 'border-emerald-500/30', text: 'text-emerald-500 dark:text-emerald-400' },
  debit_card: { bg: 'bg-indigo-500/12 dark:bg-indigo-400/15', border: 'border-indigo-500/30', text: 'text-indigo-500 dark:text-indigo-400' },
  credit_card: { bg: 'bg-rose-500/12 dark:bg-rose-400/15', border: 'border-rose-500/30', text: 'text-rose-500 dark:text-rose-400' },
  bank_transfer: { bg: 'bg-cyan-500/12 dark:bg-cyan-400/15', border: 'border-cyan-500/30', text: 'text-cyan-500 dark:text-cyan-400' },
  upi: { bg: 'bg-amber-500/12 dark:bg-amber-400/15', border: 'border-amber-500/30', text: 'text-amber-500 dark:text-amber-400' },
};

function renderMonolineCategoryIcon(cleanId: string, props: Omit<LucideProps, 'ref'>) {
  const defaultProps = {
    size: 20,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    ...props,
  };

  switch (cleanId) {
    case 'food': return <Utensils {...defaultProps} />;
    case 'coffee': return <Coffee {...defaultProps} />;
    case 'transport': return <Car {...defaultProps} />;
    case 'commute': return <Bus {...defaultProps} />;
    case 'shopping': return <ShoppingBag {...defaultProps} />;
    case 'entertainment': return <Film {...defaultProps} />;
    case 'health': return <HeartPulse {...defaultProps} />;
    case 'education': return <GraduationCap {...defaultProps} />;
    case 'bills': return <Receipt {...defaultProps} />;
    case 'rent': return <Home {...defaultProps} />;
    case 'travel': return <Plane {...defaultProps} />;
    case 'pet_care': return <Dog {...defaultProps} />;
    case 'house_repair': return <Wrench {...defaultProps} />;
    case 'groceries': return <Apple {...defaultProps} />;
    case 'personal': return <User {...defaultProps} />;
    case 'gifts': return <Gift {...defaultProps} />;
    case 'investment': return <TrendingUp {...defaultProps} />;
    case 'salary': return <Coins {...defaultProps} />;
    case 'freelance': return <Briefcase {...defaultProps} />;
    default: return <HelpCircle {...defaultProps} />;
  }
}

export const CategoryIcon: React.FC<IconProps> = ({ id, showBadge = false, colored = true, className = '', ...props }) => {
  const cleanId = id?.toLowerCase();
  const theme = CATEGORY_LIGHT_THEMES[cleanId] || {
    bg: 'bg-secondary/60',
    border: 'border-border/60',
    text: 'text-foreground'
  };

  const textClass = colored ? theme.text : 'text-foreground';

  if (!showBadge) {
    return renderMonolineCategoryIcon(cleanId, { className: `${textClass} ${className}`, ...props });
  }

  return (
    <span className={`inline-flex items-center justify-center rounded-xl ${theme.bg} ${theme.border} border transition-all hover:scale-105 ${className}`}>
      {renderMonolineCategoryIcon(cleanId, { className: textClass, ...props })}
    </span>
  );
};

export const PaymentMethodIcon: React.FC<IconProps> = ({ id, showBadge = false, colored = true, className = '', ...props }) => {
  const cleanId = id?.toLowerCase();
  const theme = PAYMENT_LIGHT_THEMES[cleanId] || {
    bg: 'bg-secondary/60',
    border: 'border-border/60',
    text: 'text-foreground'
  };
  const textClass = colored ? theme.text : 'text-foreground';

  const defaultProps = {
    size: 20,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    ...props,
  };

  function renderMonolinePaymentIcon() {
    switch (cleanId) {
      case 'google_pay': return <CreditCard {...defaultProps} />;
      case 'phone_pe': return <Smartphone {...defaultProps} />;
      case 'paytm': return <Smartphone {...defaultProps} />;
      case 'cash': return <Banknote {...defaultProps} />;
      case 'debit_card': return <CreditCard {...defaultProps} />;
      case 'credit_card': return <CreditCard {...defaultProps} />;
      case 'bank_transfer': return <Building2 {...defaultProps} />;
      case 'upi': return <QrCode {...defaultProps} />;
      default: return <CreditCard {...defaultProps} />;
    }
  }

  if (!showBadge) {
    return renderMonolinePaymentIcon();
  }

  return (
    <span className={`inline-flex items-center justify-center rounded-xl ${theme.bg} ${theme.border} border transition-all hover:scale-105 ${className}`}>
      {renderMonolinePaymentIcon()}
    </span>
  );
};



