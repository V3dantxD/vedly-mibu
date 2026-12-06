// ============================================
// Expense Tracker - Type Definitions
// ============================================

// --- User ---
export interface IUser {
  _id: string;
  name: string;
  email: string;
  password?: string;
  avatar?: string;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
}

// --- Expense ---
export interface IExpense {
  _id: string;
  userId: string;
  groupId?: string;
  amount: number;
  title: string;
  category: string;
  paidTo?: string;
  reason?: string;
  merchant?: string;
  paymentMethod: string;
  card?: string;
  date: Date;
  notes?: string;
  isRecurring?: boolean;
  recurringFrequency?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  isPaused?: boolean;
  nextDueDate?: Date;
  recurringParentId?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * A row in the unified transaction feed.
 *
 * `getExpenses` merges personal expenses with the caller's share of group
 * splits, so a row may carry the extra group fields the split branch projects.
 */
export interface ITransaction extends IExpense {
  groupName?: string;
  /** The full split amount, of which `amount` is this user's share. */
  totalAmount?: number;
}

export interface ExpenseFormData {
  amount: number;
  title: string;
  category: string;
  paidTo?: string;
  reason?: string;
  merchant?: string;
  paymentMethod: string;
  card?: string;
  date: Date;
  notes?: string;
}

export interface IGroupProposal {
  _id: string;
  type: 'add' | 'remove' | 'close' | 'reopen' | 'edit_expense';
  email?: string;
  phone?: string;
  name?: string;
  // For edit_expense proposals
  expenseId?: string;
  expenseTitle?: string;
  currentAmount?: number;
  newAmount?: number;
  requestedBy: string;
  approvals: string[];
  rejections: string[];
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}

// --- Group ---
export interface IGroup {
  _id: string;
  name: string;
  description?: string;
  image?: string;
  members: IGroupMember[];
  createdBy: string;
  pendingProposals: IGroupProposal[];
  status?: 'active' | 'closed';
  totalExpenses?: number;
  userNetBalance?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IGroupMember {
  userId: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  role: 'admin' | 'member';
}

// --- Split Expense ---
export type SplitType = 'equal' | 'percentage' | 'shares' | 'custom';

export interface ISplitExpense {
  _id: string;
  groupId: string;
  expenseId: string;
  title: string;
  amount: number;
  paidBy: string;
  paidByName: string;
  participants: ISplitParticipant[];
  splitType: SplitType;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISplitParticipant {
  userId: string;
  name: string;
  amount: number;
  percentage?: number;
  shares?: number;
  isPaid: boolean;
}

// --- Settlement ---
export type SettlementStatus = 'pending' | 'completed' | 'cancelled';

export interface ISettlement {
  _id: string;
  fromUser: string;
  fromUserName: string;
  toUser: string;
  toUserName: string;
  groupId: string;
  amount: number;
  paymentMethod: string;
  status: SettlementStatus;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
}

// --- Card ---
export type CardType = 'credit' | 'debit';

export interface ICard {
  _id: string;
  userId: string;
  bankName: string;
  cardType: CardType;
  lastFourDigits: string;
  cardName: string;
  createdAt: Date;
}

// --- User Preferences (Auto-suggest) ---
export interface IUserPreferences {
  _id: string;
  userId: string;
  frequentPeople: string[];
  frequentMerchants: string[];
  frequentReasons: string[];
  frequentCards: string[];
  monthlyBudget?: number;
  currency?: string;
  emailDigest?: 'none' | 'weekly' | 'monthly';
  /** Set by the digest cron; used to keep sends idempotent. */
  lastDigestSentAt?: Date | null;
  defaultPaymentMethod?: string;
}

// --- Friends ---
export type FriendRequestStatus = 'pending' | 'accepted' | 'rejected';

export interface IFriendRequest {
  _id: string;
  fromUser: string;
  fromUserName: string;
  toUser: string;
  toUserName: string;
  status: FriendRequestStatus;
  createdAt: Date;
}

// --- Dashboard Data ---
export interface DashboardData {
  /** Everything ever spent: personal expenses plus this user's share of group splits. */
  totalSpentAllTime: number;
  /** The same figure narrowed to the selected period. */
  totalExpenses: number;
  monthlyData: MonthlyDataPoint[];
  recentTransactions: IExpense[];
}

export interface MonthlyDataPoint {
  month: string;
  amount: number;
  expense: number;
}

// --- Category ---
export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

// --- API Response ---
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// --- Filter ---
export interface ExpenseFilters {
  dateFrom?: string;
  dateTo?: string;
  category?: string;
  person?: string;
  groupId?: string;
  paymentMethod?: string;
  card?: string;
  search?: string;
}

// --- Group Balance ---
export interface GroupBalance {
  userId: string;
  userName: string;
  totalPaid: number;
  totalOwed: number;
  spent: number;
  share: number;
  netBalance: number;
  settlementsPaid?: number;
  settlementsReceived?: number;
}

export interface DebtRelation {
  from: string;
  fromName: string;
  to: string;
  toName: string;
  amount: number;
}
