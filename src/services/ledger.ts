import { createClient } from "@/lib/supabase/server";
import type {
  Account,
  Budget,
  Category,
  PendingInvitationSummary,
  Transaction,
  WorkspaceInvitation,
  WorkspaceMemberProfile,
} from "@/types/database";

export interface WorkspaceLedgerData {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
}

export async function fetchWorkspaceLedger(
  workspaceId: string
): Promise<{ data: WorkspaceLedgerData | null; error: string | null }> {
  const supabase = await createClient();

  const [accRes, catRes, txRes, budgetRes] = await Promise.all([
    supabase
      .from("accounts")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: true }),
    supabase
      .from("categories")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("type", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("transactions")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("budgets")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("start_date", { ascending: false }),
  ]);

  const firstError =
    accRes.error ?? catRes.error ?? txRes.error ?? budgetRes.error;

  if (firstError) {
    return { data: null, error: firstError.message };
  }

  return {
    data: {
      accounts: (accRes.data ?? []) as Account[],
      categories: (catRes.data ?? []) as Category[],
      transactions: (txRes.data ?? []) as Transaction[],
      budgets: (budgetRes.data ?? []) as Budget[],
    },
    error: null,
  };
}

export async function fetchWorkspaceMembersAndInvites(workspaceId: string): Promise<{
  members: WorkspaceMemberProfile[];
  invitations: WorkspaceInvitation[];
  error: string | null;
}> {
  const supabase = await createClient();

  const [membersRes, invitesRes] = await Promise.all([
    supabase.rpc("get_workspace_members_with_profiles", {
      p_workspace_id: workspaceId,
    }),
    supabase
      .from("workspace_invitations")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
  ]);

  if (membersRes.error) {
    return { members: [], invitations: [], error: membersRes.error.message };
  }

  return {
    members: (membersRes.data ?? []) as WorkspaceMemberProfile[],
    invitations: (invitesRes.data ?? []) as WorkspaceInvitation[],
    error: null,
  };
}

export async function fetchMyPendingInvitations(): Promise<PendingInvitationSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_pending_invitations");
  if (error || !data) return [];
  return data as PendingInvitationSummary[];
}
