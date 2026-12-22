import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { WORKSPACE_COOKIE } from "@/lib/i18n/config";
import { getSupabaseEnvStatus } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Locale, MemberRole, Profile, WorkspaceWithRole } from "@/types/database";

export interface AuthenticatedContext {
  userId: string;
  userEmail: string;
  profile: Profile | null;
  workspaces: WorkspaceWithRole[];
  activeWorkspace: WorkspaceWithRole;
}

export async function getAuthAndWorkspaces(locale: Locale) {
  const env = getSupabaseEnvStatus();
  if (!env.configured) {
    return {
      envError: env.error ?? "Supabase is not configured.",
      user: null,
      profile: null,
      workspaces: [] as WorkspaceWithRole[],
      activeWorkspace: null as WorkspaceWithRole | null,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect(`/${locale}/login`);
  }

  const [profileRes, membershipsRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("workspace_members")
      .select("role, workspace:workspaces(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
  ]);

  const rawMemberships = (membershipsRes.data ?? []) as unknown as Array<{
    role: MemberRole;
    workspace: WorkspaceWithRole | null;
  }>;

  const workspaces: WorkspaceWithRole[] = rawMemberships
    .filter((m) => m.workspace !== null)
    .map((m) => ({
      ...(m.workspace as WorkspaceWithRole),
      role: m.role,
    }));

  const cookieStore = await cookies();
  const preferredId = cookieStore.get(WORKSPACE_COOKIE)?.value;
  const activeWorkspace =
    workspaces.find((w) => w.id === preferredId) ?? workspaces[0] ?? null;

  return {
    envError: null as string | null,
    user,
    profile: (profileRes.data as Profile | null) ?? null,
    workspaces,
    activeWorkspace,
  };
}

export async function requireWorkspaceContext(
  locale: Locale
): Promise<
  | { envError: string; ctx: null }
  | { envError: null; ctx: AuthenticatedContext }
> {
  const state = await getAuthAndWorkspaces(locale);
  if (state.envError) {
    return { envError: state.envError, ctx: null };
  }
  if (!state.user) {
    redirect(`/${locale}/login`);
  }
  if (!state.activeWorkspace) {
    redirect(`/${locale}/onboarding`);
  }

  return {
    envError: null,
    ctx: {
      userId: state.user.id,
      userEmail: state.user.email ?? "",
      profile: state.profile,
      workspaces: state.workspaces,
      activeWorkspace: state.activeWorkspace,
    },
  };
}
