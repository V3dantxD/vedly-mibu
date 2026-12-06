'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { use } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Plus, ArrowRightLeft, X, Pencil, Unlock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getGroupById, addSplitExpense, settleDebt, proposeGroupMemberChange, voteOnProposal, confirmSettlement, closeGroup, reopenGroup, proposeExpenseEdit, cancelProposal } from '@/actions/group';
import { unwrap, messageOf } from '@/lib/action-result';
import { splitEvenly, scale, reconcileShares, amountsEqual } from '@/lib/money';
import { formatCurrency, PAYMENT_METHODS } from '@/lib/constants';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import type { GroupBalance, DebtRelation, IGroupProposal, ISettlement, ISplitExpense } from '@/types';
import { PaymentMethodIcon } from '@/components/ui/Icons';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useDialogBehaviour } from '@/components/ui/Modal';
import GroupDetailLoading from './loading';

function formatDate(dateInput: string | Date): string {
  const date = new Date(dateInput);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

type SplitType = 'equal' | 'percentage' | 'shares' | 'custom';

const SPLIT_TYPES: Array<{ id: SplitType; name: string }> = [
  { id: 'equal', name: 'Equally' },
  { id: 'percentage', name: 'Percentage (%)' },
  { id: 'shares', name: 'Shares (ratio)' },
  { id: 'custom', name: 'Custom (₹)' },
];

function getRequiredApprovalsForClose(memberCount: number): number {
  if (memberCount <= 4) {
    return memberCount;
  }
  return Math.floor(memberCount / 2) + 1;
}

interface GroupData {
  group: {
    _id: string;
    name: string;
    description: string;
    members: Array<{ userId: string; name: string; email: string; phone?: string; role?: string }>;
    pendingProposals?: IGroupProposal[];
    status?: 'active' | 'closed';
    createdBy: string;
  };
  pendingSettlements?: ISettlement[];
  settlements?: ISettlement[];
  expenses: ISplitExpense[];
  balances: GroupBalance[];
  debts: DebtRelation[];
  totalExpenses: number;
}

export default function GroupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: session } = useSession();
  const [groupData, setGroupData] = useState<GroupData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showSettle, setShowSettle] = useState<DebtRelation | null>(null);
  
  // Member management states
  const [showManageMembers, setShowManageMembers] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberPhone, setNewMemberPhone] = useState('');
  const [submittingProposal, setSubmittingProposal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showReopenModal, setShowReopenModal] = useState(false);

  // Edit expense state
  const [showEditExpense, setShowEditExpense] = useState<{ id: string; title: string; amount: number } | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [proposingEdit, setProposingEdit] = useState(false);

  // Add expense form state
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expPaidBy, setExpPaidBy] = useState('');
  const [expSplitType, setExpSplitType] = useState<SplitType>('equal');
  const [expSplits, setExpSplits] = useState<Record<string, string>>({});
  const [addingExpense, setAddingExpense] = useState(false);

  // Settle form state
  const [settlePayment, setSettlePayment] = useState('cash');
  const [settling, setSettling] = useState(false);

  // Each of these three panels is a real modal dialog, so each needs Escape to
  // dismiss, Tab to stay inside, focus to return to whatever opened it, and the
  // page behind to stop scrolling. `useDialogBehaviour` does all four.
  const settleDialogRef = useRef<HTMLDivElement>(null);
  const addExpenseDialogRef = useRef<HTMLDivElement>(null);
  const editExpenseDialogRef = useRef<HTMLDivElement>(null);

  const closeSettle = useCallback(() => setShowSettle(null), []);
  const closeAddExpense = useCallback(() => setShowAddExpense(false), []);
  const closeEditExpense = useCallback(() => {
    setShowEditExpense(null);
    setEditAmount('');
  }, []);

  useDialogBehaviour(Boolean(showSettle), closeSettle, settleDialogRef, {
    closeOnEscape: !settling,
  });
  useDialogBehaviour(showAddExpense, closeAddExpense, addExpenseDialogRef, {
    closeOnEscape: !addingExpense,
  });
  useDialogBehaviour(Boolean(showEditExpense), closeEditExpense, editExpenseDialogRef, {
    closeOnEscape: !proposingEdit,
  });

  const loadGroup = useCallback(async () => {
    try {
      const data = unwrap(await getGroupById(id)) as unknown as GroupData;
      setGroupData(data);
      // Default the payer to the first member. Set functionally so this callback
      // does not depend on the current payer — otherwise picking a different one
      // would refetch the whole group.
      setExpPaidBy((current) => current || data.group.members[0]?.userId || '');
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const handleConfirmSettlement = async (settlementId: string) => {
    try {
      unwrap(await confirmSettlement(settlementId));
      toast.success('Payment confirmed!');
      await loadGroup();
    } catch (err) {
      toast.error(messageOf(err, 'Failed to confirm payment'));
    }
  };

  const handleCloseGroup = () => {
    setShowCloseModal(true);
  };

  const confirmCloseGroup = async () => {
    setShowCloseModal(false);
    try {
      unwrap(await closeGroup(id));
      toast.success('Close proposal submitted!');
      await loadGroup();
    } catch (err) {
      toast.error(messageOf(err, 'Failed to submit close proposal'));
    }
  };

  const handleReopenGroup = () => {
    setShowReopenModal(true);
  };

  const confirmReopenGroup = async () => {
    setShowReopenModal(false);
    try {
      unwrap(await reopenGroup(id));
      toast.success('Re-open proposal submitted!');
      await loadGroup();
    } catch (err) {
      toast.error(messageOf(err, 'Failed to submit re-open proposal'));
    }
  };

  const handleProposeExpenseEdit = async () => {
    if (!showEditExpense) return;
    const amount = parseFloat(editAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    if (Math.abs(amount - showEditExpense.amount) < 0.01) {
      toast.error('New amount is the same as current amount');
      return;
    }
    setProposingEdit(true);
    try {
      unwrap(await proposeExpenseEdit({ groupId: id, expenseId: showEditExpense.id, newAmount: amount }));
      toast.success('Edit proposal submitted! Members must vote to approve.');
      setShowEditExpense(null);
      setEditAmount('');
      await loadGroup();
    } catch (err) {
      toast.error(messageOf(err, 'Failed to submit edit proposal'));
    } finally {
      setProposingEdit(false);
    }
  };

  const currentUserId = (session?.user as { id?: string })?.id;

  useEffect(() => {
    // Fetch-on-mount: every setState here happens after an await, so it cannot
    // cascade renders the way the rule guards against.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadGroup();
  }, [loadGroup]);

  /** Nudges the largest share by the rounding residue so the parts sum to the total. */
  function withReconciledShares<T extends { amount: number }>(shares: T[], total: number): T[] {
    const exact = reconcileShares(shares.map(s => s.amount), total);
    return shares.map((s, i) => ({ ...s, amount: exact[i] }));
  }

  const handleAddExpense = async () => {
    if (!expTitle || !expAmount || !expPaidBy) {
      toast.error('Fill in all fields');
      return;
    }

    const amount = parseFloat(expAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid amount');
      return;
    }

    setAddingExpense(true);
    try {
      const members = groupData!.group.members;
      let participants = [];

      if (expSplitType === 'equal') {
        // splitEvenly hands out the remainder paise, so three ways of 100 comes
        // to 33.34 / 33.33 / 33.33 rather than 99.99.
        const shares = splitEvenly(amount, members.length);
        participants = members.map((m, i) => ({
          userId: m.userId,
          name: m.name,
          amount: shares[i],
        }));
      } else if (expSplitType === 'percentage') {
        let totalPct = 0;
        for (const m of members) {
          const pctStr = expSplits[m.userId] || '0';
          const pct = parseFloat(pctStr);
          if (isNaN(pct) || pct < 0) {
            toast.error(`Please enter a valid percentage for ${m.name}`);
            setAddingExpense(false);
            return;
          }
          totalPct += pct;
          participants.push({
            userId: m.userId,
            name: m.name,
            amount: scale(amount, pct / 100),
          });
        }
        if (Math.abs(totalPct - 100) > 0.1) {
          toast.error(`Total percentage must equal 100% (currently ${totalPct}%)`);
          setAddingExpense(false);
          return;
        }
        participants = withReconciledShares(participants, amount);
      } else if (expSplitType === 'shares') {
        let totalShares = 0;
        const shareValues: Record<string, number> = {};
        for (const m of members) {
          const shStr = expSplits[m.userId] || '0';
          const sh = parseFloat(shStr);
          if (isNaN(sh) || sh < 0) {
            toast.error(`Please enter valid shares for ${m.name}`);
            setAddingExpense(false);
            return;
          }
          shareValues[m.userId] = sh;
          totalShares += sh;
        }
        if (totalShares <= 0) {
          toast.error('Total shares must be greater than 0');
          setAddingExpense(false);
          return;
        }
        participants = withReconciledShares(
          members.map(m => ({
            userId: m.userId,
            name: m.name,
            amount: scale(amount, shareValues[m.userId] / totalShares),
          })),
          amount
        );
      } else if (expSplitType === 'custom') {
        let totalCustom = 0;
        for (const m of members) {
          const customStr = expSplits[m.userId] || '0';
          const customAmt = parseFloat(customStr);
          if (isNaN(customAmt) || customAmt < 0) {
            toast.error(`Please enter a valid amount for ${m.name}`);
            setAddingExpense(false);
            return;
          }
          totalCustom += customAmt;
          participants.push({
            userId: m.userId,
            name: m.name,
            amount: customAmt,
          });
        }
        if (!amountsEqual(totalCustom, amount)) {
          toast.error(`Sum of split amounts (${formatCurrency(totalCustom)}) must equal the total expense amount (${formatCurrency(amount)})`);
          setAddingExpense(false);
          return;
        }
      }

      unwrap(await addSplitExpense({
        groupId: id,
        title: expTitle,
        amount,
        paidBy: expPaidBy,
        participants,
        splitType: expSplitType,
      }));

      toast.success('Expense added!');
      setShowAddExpense(false);
      setExpTitle('');
      setExpAmount('');
      setExpSplits({});
      setExpSplitType('equal');
      await loadGroup();
    } catch (err) {
      toast.error(messageOf(err, 'Failed to add expense'));
      console.error(err);
    } finally {
      setAddingExpense(false);
    }
  };

  const handleSettle = async (debt: DebtRelation) => {
    setSettling(true);
    try {
      unwrap(await settleDebt({
        groupId: id,
        fromUser: debt.from,
        toUser: debt.to,
        amount: debt.amount,
        paymentMethod: settlePayment,
      }));
      toast.success('Settlement request sent!');
      setShowSettle(null);
      await loadGroup();
    } catch (err) {
      toast.error(messageOf(err, 'Failed to settle'));
    } finally {
      setSettling(false);
    }
  };

  const handleProposeMemberChange = async (type: 'add' | 'remove', email: string, phone?: string) => {
    if (!email) return;
    if (type === 'add' && (!phone || phone.trim().length < 5)) {
      toast.error('Please enter a valid phone number');
      return;
    }
    setSubmittingProposal(true);
    try {
      unwrap(await proposeGroupMemberChange({ groupId: id, type, email, phone }));
      toast.success(type === 'add' ? 'Proposed to add member!' : 'Proposed to remove member!');
      setNewMemberEmail('');
      setNewMemberPhone('');
      await loadGroup();
    } catch (err) {
      toast.error(messageOf(err, 'Failed to submit proposal'));
    } finally {
      setSubmittingProposal(false);
    }
  };

  const handleVoteOnProposal = async (proposalId: string, vote: 'approve' | 'reject') => {
    try {
      unwrap(await voteOnProposal({ groupId: id, proposalId, vote }));
      toast.success(`Voted to ${vote}!`);
      await loadGroup();
    } catch (err) {
      toast.error(messageOf(err, 'Failed to vote'));
    }
  };

  const handleCancelProposal = async (proposalId: string) => {
    try {
      unwrap(await cancelProposal({ groupId: id, proposalId }));
      toast.success('Proposal cancelled successfully!');
      await loadGroup();
    } catch (err) {
      toast.error(messageOf(err, 'Failed to cancel proposal'));
    }
  };

  if (!loading && !groupData) {
    return (
      <div className="px-5 pt-6 text-center">
        <p className="text-muted-foreground">Group not found</p>
      </div>
    );
  }

  const group = groupData?.group || { _id: '', name: '', description: '', members: [], createdBy: '' };
  const expenses = groupData?.expenses || [];
  const balances = groupData?.balances || [];
  const debts = groupData?.debts || [];
  const totalExpenses = groupData?.totalExpenses || 0;

  // Live sum calculations and split validations
  const totalAmount = parseFloat(expAmount) || 0;
  
  const getSplitsSum = () => {
    let sum = 0;
    group.members.forEach(m => {
      sum += parseFloat(expSplits[m.userId] || '0') || 0;
    });
    return sum;
  };

  const splitsSum = getSplitsSum();
  
  // Validation status
  let isSplitValid = true;
  let validationMessage = '';
  
  if (expSplitType === 'percentage') {
    if (Math.abs(splitsSum - 100) > 0.01) {
      isSplitValid = false;
      validationMessage = `Total: ${splitsSum.toFixed(1)}% / 100% (Need ${splitsSum < 100 ? `+${(100 - splitsSum).toFixed(1)}%` : `${(splitsSum - 100).toFixed(1)}% over`})`;
    } else {
      validationMessage = 'All allocated! (100%)';
    }
  } else if (expSplitType === 'custom') {
    if (totalAmount <= 0) {
      isSplitValid = false;
      validationMessage = 'Please enter a valid total amount first';
    } else if (Math.abs(splitsSum - totalAmount) > 0.01) {
      isSplitValid = false;
      validationMessage = `Allocated: ${formatCurrency(splitsSum)} / ${formatCurrency(totalAmount)} (Need ${splitsSum < totalAmount ? `+${formatCurrency(totalAmount - splitsSum)}` : `${formatCurrency(splitsSum - totalAmount)} over`})`;
    } else {
      validationMessage = 'All allocated!';
    }
  } else if (expSplitType === 'shares') {
    if (splitsSum <= 0) {
      isSplitValid = false;
      validationMessage = 'Total shares must be greater than 0';
    } else {
      validationMessage = `Total shares: ${splitsSum}`;
    }
  }

  // Group expenses by date (e.g. "Jun 17, 2026")
  const groupedExpenses: { [key: string]: typeof expenses } = {};
  expenses.forEach((exp) => {
    const dateStr = formatDate(exp.date);
    if (!groupedExpenses[dateStr]) {
      groupedExpenses[dateStr] = [];
    }
    groupedExpenses[dateStr].push(exp);
  });

  return (
    <div className="page-content pb-10">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-6"
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              {loading ? (
                <div className="h-6 w-32 rounded bg-secondary animate-pulse" />
              ) : (
                <>
                  {group?.name}
                  {group?.status === 'closed' && (
                    <span className="text-[10px] bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider dark:bg-red-950 dark:text-red-300">closed</span>
                  )}
                </>
              )}
            </h1>
            <p className="text-xs text-muted-foreground">
              {loading ? (
                <span className="h-3 w-16 rounded bg-secondary/60 animate-pulse inline-block" />
              ) : (
                <>
                  {group?.members?.length || 0} members
                  {group?.description ? ` · ${group.description}` : ''}
                </>
              )}
            </p>
          </div>
        </div>

        {/* Close/Re-open group options (visible to creator or admin) */}
        {!loading && (group?.createdBy?.toString() === currentUserId?.toString() || group?.members?.find((m) => m.userId?.toString() === currentUserId?.toString())?.role === 'admin') && (
          <button
            onClick={group?.status === 'closed' ? handleReopenGroup : handleCloseGroup}
            className={`text-xs font-semibold px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
              group?.status === 'closed'
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400'
            }`}
          >
            {group?.status === 'closed' ? 'propose re-open' : 'propose close'}
          </button>
        )}

        {/* Info notice for non-admins */}
        {!loading && !(group?.createdBy?.toString() === currentUserId?.toString() || group?.members?.find((m) => m.userId?.toString() === currentUserId?.toString())?.role === 'admin') && (() => {
          const creatorMember = group?.members?.find((m) => m.userId?.toString() === group?.createdBy?.toString());
          const adminName = creatorMember ? creatorMember.name : 'the group admin';
          return (
            <p className="text-[11px] text-muted-foreground italic max-w-[220px] text-right leading-tight">
              Group Admin is <span className="font-semibold text-foreground">{adminName}</span>. Contact them to close/re-open this group.
            </p>
          );
        })()}
      </motion.div>

      {loading ? (
        <GroupDetailLoading />
      ) : (
        <>
          {/* Closed Banner */}
          {group?.status === 'closed' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-4 mb-6 rounded-2xl bg-red-50 border border-red-200 text-red-800 dark:bg-red-950/20 dark:border-red-900/30 dark:text-red-400 text-center text-xs font-medium"
            >
              🔒 This group is closed. No new expenses or member changes can be added. You can still complete any remaining settlements.
            </motion.div>
          )}

      {/* Total */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="p-5 rounded-2xl bg-foreground text-background mb-6"
      >
        <p className="text-xs opacity-60 mb-1">total expenses</p>
        {(() => {
          const expensesStr = formatCurrency(totalExpenses);
          const getExpensesFontSize = (len: number) => {
            if (len > 15) return 'text-xl sm:text-2xl';
            if (len > 12) return 'text-2xl sm:text-3xl';
            return 'text-3xl';
          };
          return (
            <p className={`${getExpensesFontSize(expensesStr.length)} font-bold`}>{expensesStr}</p>
          );
        })()}
      </motion.div>

      {/* Balances */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mb-6"
      >
        <h2 className="text-sm font-semibold mb-3">balances</h2>
        {/* If settled up, show the card above the balances list */}
        {balances.every(b => Math.abs(b.netBalance) < 0.05) && (
          <div className="p-6 rounded-2xl bg-secondary/40 border border-border/50 text-center mb-4">
            <span className="text-2xl">🎉</span>
            <p className="text-sm font-semibold mt-2">All settled up</p>
            <p className="text-xs text-muted-foreground mt-1">No active debts in this group.</p>
          </div>
        )}

        <div className="space-y-2">
          {balances.map((b) => (
            <div key={b.userId} className="flex items-start justify-between p-4 rounded-2xl bg-secondary gap-4">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className="w-8 h-8 rounded-full bg-background flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  {b.userName.charAt(0).toUpperCase()}
                </div>
                <div className="text-left flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-semibold">{b.userName}</span>
                    {b.userId === currentUserId && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-foreground text-background">you</span>
                    )}
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5 space-y-0.5">
                    <div className="flex flex-wrap gap-x-2">
                      <span>Spent: {formatCurrency(b.spent || 0)}</span>
                      <span className="opacity-40">·</span>
                      <span>Share: {formatCurrency(b.share || 0)}</span>
                    </div>
                    {((b.settlementsPaid || 0) > 0 || (b.settlementsReceived || 0) > 0) && (
                      <div className="text-[9px] opacity-85 font-medium flex flex-wrap gap-x-1.5">
                        <span>Settlements:</span>
                        {b.settlementsPaid ? <span className="text-green-600">Paid +{formatCurrency(b.settlementsPaid)}</span> : null}
                        {b.settlementsPaid && b.settlementsReceived ? <span className="opacity-40">·</span> : null}
                        {b.settlementsReceived ? <span className="text-red-500">Rec&apos;d -{formatCurrency(b.settlementsReceived)}</span> : null}
                        <span className="opacity-40">·</span>
                        <span>Final Spend: {formatCurrency((b.spent || 0) + (b.settlementsPaid || 0) - (b.settlementsReceived || 0))}</span>
                      </div>
                    )}
                    <p className="text-[9px] text-muted-foreground/80 italic mt-1 leading-relaxed border-l border-foreground/15 pl-1.5 pt-0.5 break-words">
                      {(() => {
                        const spent = b.spent || 0;
                        const share = b.share || 0;
                        const paid = b.settlementsPaid || 0;
                        const recd = b.settlementsReceived || 0;
                        const net = b.netBalance;
                        const isYou = b.userId === currentUserId;
                        const name = isYou ? 'You' : b.userName;
                        const nameLower = isYou ? 'you' : b.userName;
                        const verbOwe = isYou ? 'owe' : 'owes';
                        const verbAre = isYou ? 'are' : 'is';

                        if (Math.abs(net) < 0.05) {
                          return `${name} ${verbAre} fully settled up!`;
                        }

                        const initialNet = spent - share;
                        if (net < 0) {
                          if (initialNet > 0) {
                            return `${name} paid ${formatCurrency(spent)} and owed ${formatCurrency(share)} (initially owed +${formatCurrency(initialNet)}). Since ${nameLower} received ${formatCurrency(recd)} in settlements, ${nameLower} received too much and now ${verbOwe} ${formatCurrency(Math.abs(net))} back.`;
                          } else {
                            return `${name} paid ${formatCurrency(spent)} and owed ${formatCurrency(share)} (initially owed -${formatCurrency(Math.abs(initialNet))}). Since ${nameLower} only paid ${formatCurrency(paid)} in settlements, ${nameLower} still ${verbOwe} ${formatCurrency(Math.abs(net))}.`;
                          }
                        } else {
                          if (initialNet > 0) {
                            return `${name} paid ${formatCurrency(spent)} and owed ${formatCurrency(share)} (initially owed +${formatCurrency(initialNet)}). Since ${nameLower} only received ${formatCurrency(recd)} in settlements, ${nameLower} ${verbAre} still owed ${formatCurrency(net)}.`;
                          } else {
                            return `${name} paid ${formatCurrency(spent)} and owed ${formatCurrency(share)} (initially owed -${formatCurrency(Math.abs(initialNet))}). Since ${nameLower} paid ${formatCurrency(paid)} in settlements, ${nameLower} paid too much and should get ${formatCurrency(net)} back.`;
                          }
                        }
                      })()}
                    </p>
                  </div>
                </div>
              </div>
              <span className={`text-sm font-bold shrink-0 mt-0.5 tabular-nums text-right ${
                b.netBalance > 0 ? 'text-green-600' : b.netBalance < 0 ? 'text-red-500' : ''
              }`}>
                {b.netBalance > 0 ? '+' : ''}{formatCurrency(b.netBalance)}
              </span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Manage Members Section */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="mb-6"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold">group members</h2>
          {group.status !== 'closed' && (
            <button
              onClick={() => setShowManageMembers(!showManageMembers)}
              aria-expanded={showManageMembers}
              className="text-xs font-semibold px-3 py-1 rounded-full bg-secondary hover:bg-muted"
            >
              {showManageMembers ? 'hide management' : 'manage'}
            </button>
          )}
        </div>

        {showManageMembers && (
          <div className="p-4 rounded-2xl bg-secondary space-y-4 mb-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="propose-member-email" className="sr-only">email of the member to add</label>
              <input
                id="propose-member-email"
                type="email"
                placeholder="member email"
                value={newMemberEmail}
                onChange={(e) => setNewMemberEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-background text-sm outline-none border border-border/50"
              />
              <div className="flex gap-2">
                <label htmlFor="propose-member-phone" className="sr-only">phone number of the member to add</label>
                <input
                  id="propose-member-phone"
                  type="tel"
                  placeholder="member phone"
                  value={newMemberPhone}
                  onChange={(e) => setNewMemberPhone(e.target.value)}
                  className="flex-1 h-10 px-3 rounded-xl bg-background text-sm outline-none border border-border/50"
                />
                <button
                  onClick={() => handleProposeMemberChange('add', newMemberEmail, newMemberPhone)}
                  disabled={submittingProposal}
                  className="px-4 h-10 rounded-xl bg-foreground text-background text-xs font-semibold disabled:opacity-50"
                >
                  propose add
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-muted-foreground font-semibold">current members (click to propose removal)</p>
              {group.members.map((m) => (
                <div key={m.userId} className="flex items-center justify-between p-2 rounded-lg bg-background">
                  <div className="text-xs">
                    <p className="font-semibold">{m.name}</p>
                    <p className="text-muted-foreground text-[10px]">{m.email} · <span className="font-mono">{m.phone}</span></p>
                  </div>
                  {m.userId !== currentUserId && (
                    <button
                      type="button"
                      onClick={() => handleProposeMemberChange('remove', m.email)}
                      className="text-xs font-semibold text-red-500 px-2 py-1 hover:bg-red-50 dark:hover:bg-red-950/20 rounded cursor-pointer"
                    >
                      propose removal<span className="sr-only"> of {m.name}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Proposals List */}
        {group.pendingProposals && group.pendingProposals.filter((p) => p.status === 'pending').length > 0 && (
          <div className="space-y-2 border border-border/80 p-4 rounded-2xl">
            <p className="text-xs font-bold text-amber-500 uppercase tracking-wider">pending proposals</p>
            {group.pendingProposals.filter((p) => p.status === 'pending').map((prop) => {
              const hasVotedApprove = prop.approvals ? prop.approvals.some((id) => id && currentUserId && id.toString() === currentUserId) : false;
              const hasVotedReject = prop.rejections ? prop.rejections.some((id) => id && currentUserId && id.toString() === currentUserId) : false;
              const isCloseType = prop.type === 'close';
              const isReopenType = prop.type === 'reopen';
              const isEditType = prop.type === 'edit_expense';
              
              let requiredApprovals = group.members ? group.members.length : 0;
              if (isCloseType || isReopenType) {
                requiredApprovals = getRequiredApprovalsForClose(group.members ? group.members.length : 0);
              } else if (prop.type === 'remove') {
                const targetMember = group.members ? group.members.find((m) => m.email && prop.email && m.email.toLowerCase() === prop.email.toLowerCase()) : null;
                const eligibleCount = targetMember && group.members ? group.members.length - 1 : (group.members ? group.members.length : 0);
                requiredApprovals = Math.floor(eligibleCount / 2) + 1;
              }

              const isTargetMember = prop.type === 'remove' && currentUserId && group.members && group.members.find((m) => m.userId && m.userId.toString() === currentUserId)?.email?.toLowerCase() === prop.email?.toLowerCase();

              return (
                <div key={prop._id} className="p-3 rounded-xl bg-secondary/80 border border-amber-500/20 flex flex-col gap-2">
                  <div className="flex justify-between items-start">
                    <div className="text-xs">
                      <span className={`px-2 py-0.5 rounded-full font-semibold mr-1.5 ${
                        prop.type === 'add'
                          ? 'bg-green-100 text-green-800'
                          : prop.type === 'remove'
                            ? 'bg-red-100 text-red-800'
                            : prop.type === 'reopen'
                              ? 'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300'
                              : isEditType
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                      }`}>
                        {prop.type === 'edit_expense' ? 'edit' : prop.type}
                      </span>
                      <span className="font-semibold">
                        {isCloseType ? 'Close Group' : isReopenType ? 'Re-open Group' : isEditType ? prop.expenseTitle : prop.email}
                      </span>
                      {isEditType && (
                        <p className="text-muted-foreground text-[10px] mt-0.5">
                          {formatCurrency(prop.currentAmount ?? 0)} → <span className="text-blue-600 dark:text-blue-400 font-bold">{formatCurrency(prop.newAmount ?? 0)}</span>
                        </p>
                      )}
                      {!isCloseType && !isReopenType && !isEditType && prop.name && <p className="text-muted-foreground text-[10px] mt-0.5">Name: {prop.name}</p>}
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      approvals: {prop.approvals ? prop.approvals.length : 0}/{requiredApprovals}
                    </span>
                  </div>
                  <div className="flex gap-2 mt-1">
                    {isTargetMember ? (
                      <div className="text-[10px] text-red-500 font-semibold text-center w-full py-1">
                        You cannot vote on your own removal
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => handleVoteOnProposal(prop._id, 'approve')}
                          disabled={hasVotedApprove || prop.requestedBy?.toString() === currentUserId}
                          className="flex-1 h-8 rounded-lg bg-foreground text-background text-[11px] font-semibold disabled:opacity-50"
                        >
                          {hasVotedApprove ? 'approved' : 'approve'}
                        </button>
                        <button
                          onClick={() => handleVoteOnProposal(prop._id, 'reject')}
                          disabled={hasVotedReject || prop.requestedBy?.toString() === currentUserId}
                          className="flex-1 h-8 rounded-lg bg-red-500 text-white text-[11px] font-semibold disabled:opacity-50"
                        >
                          {hasVotedReject ? 'rejected' : 'reject'}
                        </button>
                      </>
                    )}
                    {prop.requestedBy?.toString() === currentUserId && (
                      <button
                        onClick={() => handleCancelProposal(prop._id)}
                        className="h-8 px-3 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-[11px] font-semibold hover:bg-zinc-300 dark:hover:bg-zinc-700"
                      >
                        cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>

      {/* Pending Settlements Confirmations */}
      {groupData?.pendingSettlements && groupData.pendingSettlements.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28 }}
          className="mb-6"
        >
          {/* Urgent: settlements waiting for YOU to confirm */}
          {groupData.pendingSettlements.some(s => s.toUser.toString() === currentUserId) && (
            <div className="mb-3 p-3.5 rounded-2xl bg-amber-50 border border-amber-300 dark:bg-amber-950/20 dark:border-amber-800/40 flex items-center gap-3">
              <span className="text-xl">👋</span>
              <div>
                <p className="text-xs font-bold text-amber-700 dark:text-amber-400">Action needed</p>
                <p className="text-[11px] text-amber-600 dark:text-amber-500 mt-0.5">
                  Someone marked a payment to you as complete. Confirm below if you received it.
                </p>
              </div>
            </div>
          )}

          <div className="border border-border/80 p-4 rounded-2xl">
            <h2 className="text-sm font-semibold mb-3 text-amber-500 uppercase tracking-wider">pending confirmations</h2>
            <div className="space-y-2">
              {groupData?.pendingSettlements?.map((settlement) => {
                const isReceiver = settlement.toUser.toString() === currentUserId;
                const isPayer = settlement.fromUser.toString() === currentUserId;
                return (
                  <div key={settlement._id} className={`flex flex-col gap-2 p-3 rounded-xl border ${
                    isReceiver
                      ? 'bg-amber-50/60 border-amber-400/40 dark:bg-amber-950/20 dark:border-amber-700/30'
                      : 'bg-secondary/80 border-amber-500/25'
                  }`}>
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold">{settlement.fromUserName}</span>
                        <span className="text-muted-foreground"> paid </span>
                        <span className="font-semibold">{settlement.toUserName}</span>
                        {isReceiver && <span className="ml-1.5 text-[10px] bg-amber-500 text-white px-1.5 py-0.5 rounded-full font-bold">YOU</span>}
                      </div>
                      <span className="font-bold">{formatCurrency(settlement.amount)}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground">Via {settlement.paymentMethod}</span>
                      {isReceiver ? (
                        <button
                          onClick={() => handleConfirmSettlement(settlement._id)}
                          className="px-3 py-1 rounded-full bg-amber-500 text-white font-bold text-[11px] hover:bg-amber-600 transition-colors cursor-pointer"
                        >
                          ✓ Yes, I received it
                        </button>
                      ) : isPayer ? (
                        <span className="text-amber-500 font-semibold italic">Waiting for recipient to confirm</span>
                      ) : (
                        <span className="text-muted-foreground italic">Pending confirmation</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}

      {/* Who owes whom */}
      {debts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-6"
        >
          <h2 className="text-sm font-semibold mb-3">settlements needed</h2>
          <div className="space-y-2">
                {debts.map((debt, i) => {
              const isPending = groupData?.pendingSettlements?.some(
                (s) => s.fromUser.toString() === debt.from && s.toUser.toString() === debt.to
              );
              const isMyDebt = debt.from === currentUserId;
              return (
                <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl bg-secondary gap-3">
                  <div className="flex items-center gap-2 text-sm flex-wrap">
                    <span className="font-bold">{debt.fromName}</span>
                    <span className="text-muted-foreground text-xs font-light">owes</span>
                    <span className="font-bold">{debt.toName}</span>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto shrink-0 border-t border-border/10 pt-2 sm:border-t-0 sm:pt-0">
                    <span className="text-sm font-bold">{formatCurrency(debt.amount)}</span>
                    {group.status !== 'closed' ? (
                      <span className="text-xs text-muted-foreground italic bg-secondary border border-border/50 px-3 py-1 rounded-full">group active</span>
                    ) : isPending ? (
                      <span className="text-xs text-amber-500 font-semibold italic bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">pending confirmation</span>
                    ) : isMyDebt ? (
                      <button
                        onClick={() => setShowSettle(debt)}
                        className="px-3.5 py-1.5 rounded-full bg-foreground text-background text-xs font-semibold hover:opacity-90 transition-opacity"
                      >
                        settle
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground italic">awaiting their payment</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Settle Modal */}
      <AnimatePresence>
        {showSettle && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettle(null)}
              aria-hidden="true"
              className="fixed inset-0 bg-black/40 dark:bg-black/60 z-50 backdrop-blur-sm"
            />
            {/* Modal Container */}
            <motion.div
              ref={settleDialogRef}
              initial={{ opacity: 0, scale: 0.95, y: '-45%', x: '-50%' }}
              animate={{ opacity: 1, scale: 1, y: '-50%', x: '-50%' }}
              exit={{ opacity: 0, scale: 0.95, y: '-45%', x: '-50%' }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] max-w-sm sm:max-w-md bg-background rounded-3xl border border-border/50 shadow-2xl flex flex-col overflow-hidden text-left outline-none"
              style={{ maxHeight: '85dvh' }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="settle-dialog-title"
              tabIndex={-1}
            >
              {/* Header */}
              <div className="flex justify-between items-center px-6 py-4 border-b border-border/30 shrink-0">
                <h2 id="settle-dialog-title" className="text-lg font-bold text-foreground">settle up</h2>
                <button
                  onClick={() => setShowSettle(null)}
                  aria-label="Close settle up dialog"
                  className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-4 space-y-4">
                <p className="text-sm text-muted-foreground bg-secondary/40 border border-border/20 p-3.5 rounded-2xl">
                  <span className="font-semibold text-foreground">{showSettle.fromName}</span> pays <span className="font-semibold text-foreground">{showSettle.toName}</span>: <span className="font-extrabold text-foreground tabular-nums">{formatCurrency(showSettle.amount)}</span>
                </p>

                <div role="group" aria-labelledby="settle-payment-method">
                  <span id="settle-payment-method" className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-1.5 block px-1">payment method</span>
                  <div className="grid grid-cols-2 gap-2">
                    {PAYMENT_METHODS.slice(0, 4).map(pm => (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setSettlePayment(pm.id)}
                        aria-pressed={settlePayment === pm.id}
                        className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border ${
                          settlePayment === pm.id
                            ? 'bg-foreground text-background border-transparent shadow-md'
                            : 'bg-secondary hover:bg-secondary/80 border-border/30'
                        }`}
                      >
                        <PaymentMethodIcon id={pm.id} className="w-3.5 h-3.5" />
                        <span>{pm.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Pinned Footer with Action Buttons */}
              <div className="px-6 pb-6 pt-3 border-t border-border/30 bg-background flex gap-3 shrink-0">
                <button
                  onClick={() => setShowSettle(null)}
                  className="flex-1 h-11 rounded-xl bg-secondary hover:bg-muted border border-border/40 font-semibold text-xs transition-all cursor-pointer text-foreground"
                >
                  cancel
                </button>
                <button
                  onClick={() => handleSettle(showSettle)}
                  disabled={settling}
                  className="flex-1 h-11 rounded-xl bg-foreground text-background font-semibold text-xs hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {settling ? 'settling...' : 'confirm'}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Close Group — consensus proposal */}
      <ConfirmDialog
        open={showCloseModal}
        onCancel={() => setShowCloseModal(false)}
        onConfirm={confirmCloseGroup}
        title="Propose closing this group?"
        confirmLabel="Propose close"
        description={
          <>
            <span className="block mb-3">
              Closing locks the group and prevents anyone adding new expenses.
            </span>
              <span className="block p-4 rounded-xl bg-secondary/60 border border-border text-xs space-y-2 text-muted-foreground text-left">
                <span className="block font-semibold text-foreground">Consensus rule:</span>
                <span className="block">
                  4 or fewer members require <strong>unanimous</strong> approval; more than 4 require a{' '}
                  <strong>majority</strong>.
                </span>
                <span className="block mt-2 text-amber-600 font-medium">
                  This group has {group.members.length} members, so{' '}
                  <strong>{getRequiredApprovalsForClose(group.members.length)}</strong> approvals are needed.
                </span>
              </span>
          </>
        }
      />

      {/* Re-open Group — consensus proposal */}
      <ConfirmDialog
        open={showReopenModal}
        onCancel={() => setShowReopenModal(false)}
        onConfirm={confirmReopenGroup}
        tone="neutral"
        icon={<Unlock size={22} />}
        title="Propose re-opening this group?"
        confirmLabel="Propose re-open"
        description={
          <>
            <span className="block mb-3">
              Re-opening lets members add new expenses again.
            </span>
              <span className="block p-4 rounded-xl bg-secondary/60 border border-border text-xs space-y-2 text-muted-foreground text-left">
                <span className="block font-semibold text-foreground">Consensus rule:</span>
                <span className="block">
                  4 or fewer members require <strong>unanimous</strong> approval; more than 4 require a{' '}
                  <strong>majority</strong>.
                </span>
                <span className="block mt-2 text-amber-600 font-medium">
                  This group has {group.members.length} members, so{' '}
                  <strong>{getRequiredApprovalsForClose(group.members.length)}</strong> approvals are needed.
                </span>
              </span>
          </>
        }
      />

      {/* Expenses */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mb-6"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold">expenses</h2>
          {group.status !== 'closed' && (
            <button
              onClick={() => setShowAddExpense(true)}
              className="w-8 h-8 rounded-full bg-foreground text-background flex items-center justify-center"
            >
              <Plus size={16} />
            </button>
          )}
        </div>

        <div className="space-y-4">
          {Object.entries(groupedExpenses).map(([dateStr, items]) => (
            <div key={dateStr} className="space-y-2">
              <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider px-1">{dateStr}</p>
              {items.map((exp) => (
                <div key={exp._id} className="p-4 rounded-2xl bg-secondary border border-border/10">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{exp.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">paid by {exp.paidByName} · {exp.splitType} split</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-bold tabular-nums text-right mt-0.5">{formatCurrency(exp.amount)}</span>
                      <button
                        id={`edit-expense-${exp._id}`}
                        onClick={() => {
                          setShowEditExpense({ id: exp._id, title: exp.title, amount: exp.amount });
                          setEditAmount(exp.amount.toString());
                        }}
                        className="w-7 h-7 rounded-full bg-background border border-border/40 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all"
                        title="Propose amount edit"
                      >
                        <Pencil size={12} />
                      </button>
                    </div>
                  </div>
                  {exp.participants && exp.participants.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-border/20 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                      {exp.participants.map((p, idx) => (
                        <div key={idx} className="flex items-center gap-1">
                          <span className="font-medium">{p.name}:</span>
                          <span className="font-bold text-foreground">{formatCurrency(p.amount)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}

          {expenses.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-8">
              no expenses yet
            </p>
          )}
        </div>
      </motion.div>

      {/* Settlements History */}
      {groupData?.settlements && groupData.settlements.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="mb-6"
        >
          <h2 className="text-sm font-semibold mb-3">past settlements</h2>
          <div className="space-y-2">
            {groupData?.settlements?.map((s) => (
              <div key={s._id} className="p-4 rounded-2xl bg-secondary/30 text-xs flex items-start justify-between border border-border/30 gap-4">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground leading-normal break-words">
                    <span>{s.fromUserName}</span>
                    <span className="text-muted-foreground font-normal"> paid </span>
                    <span>{s.toUserName}</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-1">Via {s.paymentMethod} · {formatDate(s.date)}</p>
                </div>
                <span className="font-bold text-green-600 shrink-0 tabular-nums text-right mt-0.5">+{formatCurrency(s.amount)}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
      {/* Floating Action Buttons */}
      {/* FAB: Add expense (active groups only) */}
      {group.status !== 'closed' && !showAddExpense && (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowAddExpense(true)}
          className="fixed bottom-24 md:bottom-10 right-6 w-14 h-14 bg-foreground text-background rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-all z-40"
        >
          <Plus size={24} />
        </motion.button>
      )}
      {/* FAB: Settle up (closed groups with outstanding debts) */}
      {group.status === 'closed' && debts.some(d => d.from === currentUserId) && !showSettle && (
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            const myDebt = debts.find(d => d.from === currentUserId);
            if (myDebt) setShowSettle(myDebt);
          }}
          className="fixed bottom-24 md:bottom-10 right-6 w-auto px-5 h-14 bg-violet-600 text-white rounded-full flex items-center gap-2 shadow-lg hover:shadow-xl hover:bg-violet-700 transition-all z-40 font-semibold text-sm"
        >
          <ArrowRightLeft size={18} />
          Settle Up
        </motion.button>
      )}

      {/* Add Expense Modal (Centered) */}
      <AnimatePresence>
        {showAddExpense && group.status !== 'closed' && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddExpense(false)}
              aria-hidden="true"
              className="fixed inset-0 bg-black/40 dark:bg-black/60 z-50 backdrop-blur-sm"
            />
            {/* Modal Container */}
            <motion.div
              ref={addExpenseDialogRef}
              initial={{ opacity: 0, scale: 0.95, y: '-45%', x: '-50%' }}
              animate={{ opacity: 1, scale: 1, y: '-50%', x: '-50%' }}
              exit={{ opacity: 0, scale: 0.95, y: '-45%', x: '-50%' }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] max-w-sm sm:max-w-md bg-background rounded-3xl border border-border/50 shadow-2xl flex flex-col overflow-hidden outline-none"
              style={{ maxHeight: '85dvh' }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-split-expense-title"
              tabIndex={-1}
            >
              {/* Header */}
              <div className="flex justify-between items-center px-6 py-4 border-b border-border/30 shrink-0">
                <h2 id="add-split-expense-title" className="text-lg font-bold text-foreground">Add Expense</h2>
                <button
                  onClick={() => setShowAddExpense(false)}
                  aria-label="Close add expense dialog"
                  className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-4 space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="split-exp-title" className="text-[10px] text-muted-foreground font-semibold px-1 uppercase tracking-wider">what was the expense?</label>
                  <input
                    id="split-exp-title"
                    type="text"
                    placeholder="e.g. Dinner, Groceries, Cab"
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-secondary text-sm outline-none border border-transparent focus:border-foreground/20 transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="split-exp-amount" className="text-[10px] text-muted-foreground font-semibold px-1 uppercase tracking-wider">amount</label>
                  <input
                    id="split-exp-amount"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    placeholder="0.00"
                    value={expAmount}
                    onKeyDown={(e) => {
                      if (e.key === '-' || e.key === '+' || e.key === 'e' || e.key === 'E') {
                        e.preventDefault();
                      }
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val && parseFloat(val) < 0) return;
                      setExpAmount(val);
                    }}
                    className="w-full h-11 px-4 rounded-xl bg-secondary text-sm outline-none border border-transparent focus:border-foreground/20 transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5" role="group" aria-labelledby="split-exp-paid-by">
                  <span id="split-exp-paid-by" className="text-[10px] text-muted-foreground font-semibold px-1 uppercase tracking-wider">paid by</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1">
                    {group.members.map(m => {
                      const isSelected = expPaidBy === m.userId;
                      return (
                        <button
                          key={m.userId}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setExpPaidBy(m.userId)}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                            isSelected 
                              ? 'bg-foreground text-background border-transparent shadow-md' 
                              : 'bg-secondary hover:bg-secondary/80 border-border/30 text-foreground'
                          }`}
                        >
                          {m.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5" role="group" aria-labelledby="split-exp-split-type">
                  <span id="split-exp-split-type" className="text-[10px] text-muted-foreground font-semibold px-1 uppercase tracking-wider">split type</span>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    {SPLIT_TYPES.map(type => {
                      const isSelected = expSplitType === type.id;
                      return (
                        <button
                          key={type.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setExpSplitType(type.id)}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                            isSelected 
                              ? 'bg-foreground text-background border-transparent shadow-md' 
                              : 'bg-secondary hover:bg-secondary/80 border-border/30 text-foreground'
                          }`}
                        >
                          {type.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {expSplitType !== 'equal' && (
                  <div className="p-4 rounded-2xl bg-secondary/50 border border-border/80 space-y-3">
                    <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest border-b border-border/40 pb-1.5 mb-1">enter split values</p>
                    {group.members.map(m => (
                      <div key={m.userId} className="flex items-center justify-between gap-4 py-0.5">
                        <span className="text-xs font-semibold text-foreground truncate">{m.name}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            placeholder="0"
                            aria-label={`${m.name}'s share${expSplitType === 'percentage' ? ' in percent' : ''}`}
                            value={expSplits[m.userId] || ''}
                            onKeyDown={(e) => {
                              if (e.key === '-' || e.key === '+' || e.key === 'e' || e.key === 'E') {
                                e.preventDefault();
                              }
                            }}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val && parseFloat(val) < 0) return;
                              
                              if (expSplitType === 'custom' && val) {
                                const parseFloatVal = parseFloat(val) || 0;
                                let otherSum = 0;
                                group.members.forEach(member => {
                                  if (member.userId !== m.userId) {
                                    otherSum += parseFloat(expSplits[member.userId] || '0') || 0;
                                  }
                                });
                                if (otherSum + parseFloatVal > totalAmount) {
                                  toast.error(`Cannot allocate more than total amount of ${formatCurrency(totalAmount)}`);
                                  const remaining = Math.max(0, totalAmount - otherSum);
                                  setExpSplits(prev => ({ ...prev, [m.userId]: remaining.toString() }));
                                  return;
                                }
                              }
                              
                              if (expSplitType === 'percentage' && val) {
                                const parseFloatVal = parseFloat(val) || 0;
                                let otherSum = 0;
                                group.members.forEach(member => {
                                  if (member.userId !== m.userId) {
                                    otherSum += parseFloat(expSplits[member.userId] || '0') || 0;
                                  }
                                });
                                if (otherSum + parseFloatVal > 100) {
                                  toast.error('Total percentage cannot exceed 100%');
                                  const remaining = Math.max(0, 100 - otherSum);
                                  setExpSplits(prev => ({ ...prev, [m.userId]: remaining.toString() }));
                                  return;
                                }
                              }

                              setExpSplits(prev => ({ ...prev, [m.userId]: val }));
                            }}
                            className="w-24 h-9 px-3 rounded-xl bg-background text-xs font-bold text-right outline-none border border-border/50 focus:border-foreground/35 transition-all"
                          />
                          <span className="text-[10px] font-black text-muted-foreground w-4">
                            {expSplitType === 'percentage' ? '%' : expSplitType === 'shares' ? 'sh' : '₹'}
                          </span>
                        </div>
                      </div>
                    ))}
                    
                    {/* Validation status indicator */}
                    <div className={`p-2.5 rounded-lg text-xs font-semibold text-center border mt-2 ${
                      isSplitValid 
                        ? 'bg-green-500/10 text-green-500 border-green-500/20' 
                        : 'bg-red-500/10 text-red-500 border-red-500/20'
                    }`}>
                      {validationMessage}
                    </div>
                  </div>
                )}
              </div>

              {/* Pinned Footer with Action Button */}
              <div className="px-6 pb-6 pt-3 border-t border-border/30 bg-background shrink-0">
                <button
                  onClick={handleAddExpense}
                  disabled={addingExpense || !isSplitValid || !expTitle || !expAmount}
                  className="w-full h-12 rounded-xl bg-foreground text-background text-sm font-semibold disabled:opacity-50 transition-all flex items-center justify-center cursor-pointer"
                >
                  {addingExpense ? 'adding...' : `add expense (${expSplitType} split)`}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      {/* Edit Expense Amount Modal */}
      <AnimatePresence>
        {showEditExpense && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setShowEditExpense(null); setEditAmount(''); }}
              aria-hidden="true"
              className="fixed inset-0 bg-black/40 dark:bg-black/60 z-50 backdrop-blur-sm"
            />
            <motion.div
              ref={editExpenseDialogRef}
              initial={{ opacity: 0, scale: 0.95, y: '-45%', x: '-50%' }}
              animate={{ opacity: 1, scale: 1, y: '-50%', x: '-50%' }}
              exit={{ opacity: 0, scale: 0.95, y: '-45%', x: '-50%' }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] max-w-sm bg-background rounded-3xl border border-border/50 shadow-2xl overflow-hidden outline-none"
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-expense-title"
              tabIndex={-1}
            >
              <div className="flex justify-between items-center px-6 py-4 border-b border-border/30">
                <div>
                  <h2 id="edit-expense-title" className="text-base font-bold text-foreground">Edit Amount</h2>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[200px]">{showEditExpense.title}</p>
                </div>
                <button
                  onClick={() => { setShowEditExpense(null); setEditAmount(''); }}
                  aria-label="Close edit amount dialog"
                  className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="px-6 py-5 space-y-4">
                <div className="p-3.5 rounded-2xl bg-secondary/60 border border-border/30 text-xs text-muted-foreground">
                  <p>Current amount: <span className="font-bold text-foreground">{formatCurrency(showEditExpense.amount)}</span></p>
                  <p className="mt-1 text-[11px] opacity-80">All member splits will be scaled proportionally. All members must vote to approve.</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="edit-expense-amount-input" className="text-[10px] text-muted-foreground font-semibold px-1 uppercase tracking-wider">new amount</label>
                  <input
                    id="edit-expense-amount-input"
                    type="number"
                    min="0.01"
                    step="any"
                    placeholder="0.00"
                    value={editAmount}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === '-' || e.key === '+' || e.key === 'e' || e.key === 'E') e.preventDefault();
                      if (e.key === 'Enter') handleProposeExpenseEdit();
                    }}
                    onChange={(e) => { if (parseFloat(e.target.value) >= 0 || e.target.value === '') setEditAmount(e.target.value); }}
                    className="w-full h-12 px-4 rounded-xl bg-secondary text-base font-bold outline-none border border-transparent focus:border-foreground/20 transition-all"
                  />
                </div>
              </div>
              <div className="px-6 pb-6 pt-2 border-t border-border/30 flex gap-3">
                <button
                  onClick={() => { setShowEditExpense(null); setEditAmount(''); }}
                  className="flex-1 h-11 rounded-xl bg-secondary hover:bg-muted border border-border/40 font-semibold text-xs transition-all cursor-pointer"
                >
                  cancel
                </button>
                <button
                  id="edit-expense-submit"
                  onClick={handleProposeExpenseEdit}
                  disabled={proposingEdit || !editAmount || parseFloat(editAmount) <= 0}
                  className="flex-1 h-11 rounded-xl bg-blue-600 text-white font-semibold text-xs hover:bg-blue-700 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {proposingEdit ? 'proposing...' : 'propose edit'}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      </>
      )}
    </div>
  );
}
