export type Locale = "id" | "en";

export type WorkspaceType = "personal" | "business" | "project" | "other";
export type CurrencyCode = "IDR" | "USD" | "SGD" | "EUR";
export type MemberRole = "owner" | "member";
export type InvitationStatus = "pending" | "accepted" | "revoked" | "expired";
export type CategoryType = "income" | "expense";
export type AccountType = "cash" | "bank" | "ewallet" | "business_account" | "other";
export type TransactionType = "income" | "expense" | "transfer";
export type TransactionStatus = "posted" | "voided";
export type BudgetPeriodType = "monthly" | "custom";
export type DateFormatOption = "dd MMM yyyy" | "dd/MM/yyyy" | "yyyy-MM-dd";

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  preferred_locale: Locale;
  date_format: DateFormatOption;
  created_at: string;
  updated_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  type: WorkspaceType;
  currency: CurrencyCode;
  timezone: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceWithRole extends Workspace {
  role: MemberRole;
}

export interface WorkspaceMemberProfile {
  member_id: string;
  user_id: string;
  role: MemberRole;
  full_name: string;
  email: string;
  created_at: string;
}

export interface WorkspaceInvitation {
  id: string;
  workspace_id: string;
  email: string;
  role: MemberRole;
  token: string;
  invited_by: string;
  status: InvitationStatus;
  expires_at: string;
  created_at: string;
  accepted_at: string | null;
}

export interface PendingInvitationSummary {
  invitation_id: string;
  workspace_id: string;
  workspace_name: string;
  workspace_type: WorkspaceType;
  role: MemberRole;
  token: string;
  expires_at: string;
}

export interface Category {
  id: string;
  workspace_id: string;
  name: string;
  type: CategoryType;
  icon: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Account {
  id: string;
  workspace_id: string;
  name: string;
  type: AccountType;
  opening_balance: string | number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  workspace_id: string;
  type: TransactionType;
  amount: string | number;
  category_id: string | null;
  account_id: string;
  destination_account_id: string | null;
  transaction_date: string; // YYYY-MM-DD
  description: string;
  attachment_path: string | null;
  status: TransactionStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Budget {
  id: string;
  workspace_id: string;
  category_id: string | null;
  amount: string | number;
  period_type: BudgetPeriodType;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  created_at: string;
  updated_at: string;
}
