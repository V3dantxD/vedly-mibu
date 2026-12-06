'use client';

import { X, Calendar, CreditCard, MapPin, User, FileText, Tag, Clock, Users, Edit3 } from 'lucide-react';
import { formatCurrency, getCategoryById, getPaymentMethodById } from '@/lib/constants';
import { CategoryIcon, PaymentMethodIcon } from '@/components/ui/Icons';
import { format } from 'date-fns';
import type { ITransaction } from '@/types';
import Link from 'next/link';
import Modal from '@/components/ui/Modal';

interface TransactionDetailModalProps {
  transaction: ITransaction | null;
  onClose: () => void;
}

export default function TransactionDetailModal({ transaction, onClose }: TransactionDetailModalProps) {
  const category = transaction ? getCategoryById(transaction.category) : null;
  const paymentMethod = transaction ? getPaymentMethodById(transaction.paymentMethod) : null;
  const isGroupSplit = !!transaction?.groupId;
  const groupName = transaction?.groupName || 'Group';

  return (
    <Modal
      open={Boolean(transaction)}
      onClose={onClose}
      title={transaction ? `Transaction details: ${transaction.title}` : 'Transaction details'}
      className="max-w-sm sm:max-w-md"
    >
      {transaction && category && paymentMethod && (
        <>
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-6 pt-4 pb-2">
              {/* Header */}
              <div className="flex items-start justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-secondary">
                    <CategoryIcon id={category.id} className="w-6 h-6 text-foreground" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-foreground">{transaction.title}</h2>
                    <p className="text-xs text-muted-foreground font-medium">{category.name}</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="w-8 h-8 rounded-full bg-secondary hover:bg-muted flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Amount */}
              <div className="text-center p-4 rounded-2xl mb-5 bg-secondary/50 border border-border/40">
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-1">
                  expense
                </p>
                <p className="text-3xl font-black tabular-nums text-foreground">
                  -{formatCurrency(transaction.amount)}
                </p>
              </div>

              {/* Details Grid */}
              <div className="space-y-3">
                {/* Date */}
                <DetailRow icon={<Calendar size={14} />} label="Date" value={format(new Date(transaction.date), 'EEEE, MMMM d, yyyy')} />

                {/* Time */}
                <DetailRow icon={<Clock size={14} />} label="Time" value={format(new Date(transaction.date), 'h:mm a')} />

                {/* Category */}
                <DetailRow
                  icon={<Tag size={14} />}
                  label="Category"
                  value={
                    <span className="flex items-center gap-1.5">
                      <CategoryIcon id={category.id} showBadge className="w-5 h-5 p-1 shrink-0" size={12} />
                      {category.name}
                    </span>
                  }
                />

                {/* Paid To */}
                {transaction.paidTo && (
                  <DetailRow
                    icon={<User size={14} />}
                    label="Paid To"
                    value={transaction.paidTo}
                  />
                )}

                {/* Merchant */}
                {transaction.merchant && (
                  <DetailRow icon={<MapPin size={14} />} label="Merchant" value={transaction.merchant} />
                )}

                {/* Payment Method */}
                <DetailRow
                  icon={<CreditCard size={14} />}
                  label="Payment"
                  value={
                    <span className="flex items-center gap-1.5">
                      <PaymentMethodIcon id={transaction.paymentMethod} showBadge className="w-5 h-5 p-1 shrink-0" size={12} />
                      {paymentMethod.name}
                    </span>
                  }
                />

                {/* Card */}
                {transaction.card && (
                  <DetailRow icon={<CreditCard size={14} />} label="Card" value={transaction.card} />
                )}

                {/* Group */}
                {isGroupSplit && (
                  <DetailRow icon={<Users size={14} />} label="Group" value={groupName} />
                )}

                {/* Notes */}
                {transaction.notes && (
                  <DetailRow icon={<FileText size={14} />} label="Notes" value={transaction.notes} allowWrap />
                )}
              </div>
            </div>

          {/* Footer Actions — pinned at bottom */}
          {!isGroupSplit && (
            <div className="px-6 pb-6 pt-3 border-t border-border/30">
              <Link
                href={`/add?edit=${transaction._id}`}
                className="w-full h-11 rounded-xl bg-secondary hover:bg-muted border border-border/40 text-foreground font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Edit3 size={14} /> Edit
                <span className="sr-only">{transaction.title}</span>
              </Link>
            </div>
          )}

          {/* Safe area spacer for mobile when no edit button */}
          {isGroupSplit && <div className="pb-4" />}
        </>
      )}
    </Modal>
  );
}

function DetailRow({ 
  icon, 
  label, 
  value, 
  allowWrap = false 
}: { 
  icon: React.ReactNode; 
  label: string; 
  value: React.ReactNode; 
  allowWrap?: boolean;
}) {
  return (
    <div className="flex items-start justify-between py-2 border-b border-border/30 last:border-0 gap-4">
      <div className="flex items-center gap-2 text-muted-foreground shrink-0 mt-0.5">
        {icon}
        <span className="text-xs font-semibold">{label}</span>
      </div>
      <div className={`text-xs font-bold text-foreground text-right max-w-[65%] ${allowWrap ? 'break-words whitespace-pre-wrap' : 'truncate'}`}>
        {value}
      </div>
    </div>
  );
}
