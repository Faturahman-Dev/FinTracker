-- ============================================================================
-- FinTracker Initial Database Schema, Integrity Triggers, RLS, RPCs & Storage
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Utility Trigger: updated_at
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Tables
-- ----------------------------------------------------------------------------

-- 2.1 Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT,
  preferred_locale TEXT NOT NULL DEFAULT 'id' CHECK (preferred_locale IN ('id', 'en')),
  date_format TEXT NOT NULL DEFAULT 'dd MMM yyyy' CHECK (date_format IN ('dd MMM yyyy', 'dd/MM/yyyy', 'yyyy-MM-dd')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    lower(NEW.email)
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = CASE WHEN public.profiles.full_name = '' THEN EXCLUDED.full_name ELSE public.profiles.full_name END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.handle_user_email_updated()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET email = lower(NEW.email), updated_at = now()
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_updated ON auth.users;
CREATE TRIGGER on_auth_user_email_updated
  AFTER UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_user_email_updated();

-- 2.2 Workspaces
CREATE TABLE IF NOT EXISTS public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  type TEXT NOT NULL DEFAULT 'personal' CHECK (type IN ('personal', 'business', 'project', 'other')),
  currency TEXT NOT NULL DEFAULT 'IDR' CHECK (currency IN ('IDR', 'USD', 'SGD', 'EUR')),
  timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_workspaces_updated_at
  BEFORE UPDATE ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2.3 Workspace Members
CREATE TABLE IF NOT EXISTS public.workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON public.workspace_members (user_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_ws ON public.workspace_members (workspace_id);

-- 2.4 Workspace Invitations (MVP multi-member collaboration)
CREATE TABLE IF NOT EXISTS public.workspace_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  email TEXT NOT NULL CHECK (char_length(trim(email)) BETWEEN 3 AND 255),
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  token UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  invited_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_workspace_invitations_ws ON public.workspace_invitations (workspace_id, status);
CREATE INDEX IF NOT EXISTS idx_workspace_invitations_email ON public.workspace_invitations (lower(email), status);

-- 2.5 Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 60),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  icon TEXT NOT NULL DEFAULT 'tag',
  is_archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_unique_name
  ON public.categories (workspace_id, type, lower(trim(name)));
CREATE INDEX IF NOT EXISTS idx_categories_ws_type
  ON public.categories (workspace_id, type, is_archived);

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2.6 Accounts / Wallets
CREATE TABLE IF NOT EXISTS public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 60),
  type TEXT NOT NULL DEFAULT 'cash' CHECK (type IN ('cash', 'bank', 'ewallet', 'business_account', 'other')),
  opening_balance NUMERIC(18, 2) NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_unique_name
  ON public.accounts (workspace_id, lower(trim(name)));
CREATE INDEX IF NOT EXISTS idx_accounts_ws_active
  ON public.accounts (workspace_id, is_active);

CREATE TRIGGER trg_accounts_updated_at
  BEFORE UPDATE ON public.accounts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2.7 Transactions
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
  amount NUMERIC(18, 2) NOT NULL CHECK (amount > 0),
  category_id UUID NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE RESTRICT,
  destination_account_id UUID NULL REFERENCES public.accounts(id) ON DELETE RESTRICT,
  transaction_date DATE NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  attachment_path TEXT NULL,
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('posted', 'voided')),
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_tx_transfer_rules CHECK (
    (type = 'transfer' AND destination_account_id IS NOT NULL AND destination_account_id <> account_id AND category_id IS NULL)
    OR
    (type IN ('income', 'expense') AND destination_account_id IS NULL AND category_id IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_transactions_ws_date_status
  ON public.transactions (workspace_id, transaction_date DESC, status);
CREATE INDEX IF NOT EXISTS idx_transactions_ws_account
  ON public.transactions (workspace_id, account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_ws_dest_account
  ON public.transactions (workspace_id, destination_account_id)
  WHERE destination_account_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_transactions_ws_category
  ON public.transactions (workspace_id, category_id)
  WHERE category_id IS NOT NULL;

CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2.8 Budgets
CREATE TABLE IF NOT EXISTS public.budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  category_id UUID NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  amount NUMERIC(18, 2) NOT NULL CHECK (amount > 0),
  period_type TEXT NOT NULL DEFAULT 'monthly' CHECK (period_type IN ('monthly', 'custom')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_budget_dates CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_budgets_ws_dates
  ON public.budgets (workspace_id, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_budgets_ws_category
  ON public.budgets (workspace_id, category_id)
  WHERE category_id IS NOT NULL;

CREATE TRIGGER trg_budgets_updated_at
  BEFORE UPDATE ON public.budgets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Cross-Workspace & Domain Integrity Triggers
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.validate_transaction_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_account_ws UUID;
  v_dest_ws UUID;
  v_cat_ws UUID;
  v_cat_type TEXT;
BEGIN
  SELECT workspace_id INTO v_account_ws FROM public.accounts WHERE id = NEW.account_id;
  IF v_account_ws IS NULL OR v_account_ws <> NEW.workspace_id THEN
    RAISE EXCEPTION 'Source account does not belong to the active workspace';
  END IF;

  IF NEW.type = 'transfer' THEN
    SELECT workspace_id INTO v_dest_ws FROM public.accounts WHERE id = NEW.destination_account_id;
    IF v_dest_ws IS NULL OR v_dest_ws <> NEW.workspace_id THEN
      RAISE EXCEPTION 'Destination account does not belong to the active workspace';
    END IF;
  ELSE
    SELECT workspace_id, type INTO v_cat_ws, v_cat_type FROM public.categories WHERE id = NEW.category_id;
    IF v_cat_ws IS NULL OR v_cat_ws <> NEW.workspace_id THEN
      RAISE EXCEPTION 'Category does not belong to the active workspace';
    END IF;
    IF v_cat_type <> NEW.type THEN
      RAISE EXCEPTION 'Category type (%) does not match transaction type (%)', v_cat_type, NEW.type;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_transaction_integrity ON public.transactions;
CREATE TRIGGER trg_validate_transaction_integrity
  BEFORE INSERT OR UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.validate_transaction_integrity();

CREATE OR REPLACE FUNCTION public.validate_budget_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_cat_ws UUID;
  v_cat_type TEXT;
BEGIN
  IF NEW.category_id IS NOT NULL THEN
    SELECT workspace_id, type INTO v_cat_ws, v_cat_type FROM public.categories WHERE id = NEW.category_id;
    IF v_cat_ws IS NULL OR v_cat_ws <> NEW.workspace_id THEN
      RAISE EXCEPTION 'Budget category does not belong to the active workspace';
    END IF;
    IF v_cat_type <> 'expense' THEN
      RAISE EXCEPTION 'Budgets can only target expense categories';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_budget_integrity ON public.budgets;
CREATE TRIGGER trg_validate_budget_integrity
  BEFORE INSERT OR UPDATE ON public.budgets
  FOR EACH ROW EXECUTE FUNCTION public.validate_budget_integrity();

CREATE OR REPLACE FUNCTION public.prevent_last_owner_removal()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_remaining_owners INTEGER;
  v_workspace_exists BOOLEAN;
BEGIN
  IF OLD.role = 'owner' AND (TG_OP = 'DELETE' OR NEW.role <> 'owner') THEN
    SELECT EXISTS (SELECT 1 FROM public.workspaces WHERE id = OLD.workspace_id)
      INTO v_workspace_exists;

    IF NOT v_workspace_exists THEN
      RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
    END IF;

    SELECT count(*) INTO v_remaining_owners
    FROM public.workspace_members
    WHERE workspace_id = OLD.workspace_id
      AND role = 'owner'
      AND id <> OLD.id;

    IF v_remaining_owners = 0 THEN
      RAISE EXCEPTION 'Workspace must have at least one owner';
    END IF;
  END IF;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_last_owner_removal ON public.workspace_members;
CREATE TRIGGER trg_prevent_last_owner_removal
  BEFORE UPDATE OR DELETE ON public.workspace_members
  FOR EACH ROW EXECUTE FUNCTION public.prevent_last_owner_removal();

-- ----------------------------------------------------------------------------
-- 4. RLS Helper Functions (SECURITY DEFINER to avoid recursive RLS)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_workspace_member(p_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members
    WHERE workspace_id = p_workspace_id
      AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_workspace_owner(p_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members
    WHERE workspace_id = p_workspace_id
      AND user_id = auth.uid()
      AND role = 'owner'
  );
$$;

-- ----------------------------------------------------------------------------
-- 5. Row Level Security Policies
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Workspaces
CREATE POLICY "workspaces_select_member"
  ON public.workspaces FOR SELECT
  USING (public.is_workspace_member(id));

CREATE POLICY "workspaces_insert_authenticated"
  ON public.workspaces FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());

CREATE POLICY "workspaces_update_owner"
  ON public.workspaces FOR UPDATE
  USING (public.is_workspace_owner(id))
  WITH CHECK (public.is_workspace_owner(id));

CREATE POLICY "workspaces_delete_owner"
  ON public.workspaces FOR DELETE
  USING (public.is_workspace_owner(id));

-- Workspace Members
CREATE POLICY "workspace_members_select_member"
  ON public.workspace_members FOR SELECT
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "workspace_members_insert_owner"
  ON public.workspace_members FOR INSERT
  WITH CHECK (public.is_workspace_owner(workspace_id));

CREATE POLICY "workspace_members_update_owner"
  ON public.workspace_members FOR UPDATE
  USING (public.is_workspace_owner(workspace_id))
  WITH CHECK (public.is_workspace_owner(workspace_id));

CREATE POLICY "workspace_members_delete_owner_or_self"
  ON public.workspace_members FOR DELETE
  USING (public.is_workspace_owner(workspace_id) OR user_id = auth.uid());

-- Workspace Invitations
CREATE POLICY "workspace_invitations_select_owner_or_invitee"
  ON public.workspace_invitations FOR SELECT
  USING (
    public.is_workspace_owner(workspace_id)
    OR lower(email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );

CREATE POLICY "workspace_invitations_insert_owner"
  ON public.workspace_invitations FOR INSERT
  WITH CHECK (public.is_workspace_owner(workspace_id) AND invited_by = auth.uid());

CREATE POLICY "workspace_invitations_update_owner"
  ON public.workspace_invitations FOR UPDATE
  USING (public.is_workspace_owner(workspace_id))
  WITH CHECK (public.is_workspace_owner(workspace_id));

CREATE POLICY "workspace_invitations_delete_owner"
  ON public.workspace_invitations FOR DELETE
  USING (public.is_workspace_owner(workspace_id));

-- Categories
CREATE POLICY "categories_select_member"
  ON public.categories FOR SELECT
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "categories_insert_member"
  ON public.categories FOR INSERT
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "categories_update_member"
  ON public.categories FOR UPDATE
  USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "categories_delete_member"
  ON public.categories FOR DELETE
  USING (public.is_workspace_member(workspace_id));

-- Accounts
CREATE POLICY "accounts_select_member"
  ON public.accounts FOR SELECT
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "accounts_insert_member"
  ON public.accounts FOR INSERT
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "accounts_update_member"
  ON public.accounts FOR UPDATE
  USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "accounts_delete_member"
  ON public.accounts FOR DELETE
  USING (public.is_workspace_member(workspace_id));

-- Transactions
CREATE POLICY "transactions_select_member"
  ON public.transactions FOR SELECT
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "transactions_insert_member"
  ON public.transactions FOR INSERT
  WITH CHECK (public.is_workspace_member(workspace_id) AND created_by = auth.uid());

CREATE POLICY "transactions_update_member"
  ON public.transactions FOR UPDATE
  USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "transactions_delete_member"
  ON public.transactions FOR DELETE
  USING (public.is_workspace_member(workspace_id));

-- Budgets
CREATE POLICY "budgets_select_member"
  ON public.budgets FOR SELECT
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "budgets_insert_member"
  ON public.budgets FOR INSERT
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "budgets_update_member"
  ON public.budgets FOR UPDATE
  USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "budgets_delete_member"
  ON public.budgets FOR DELETE
  USING (public.is_workspace_member(workspace_id));

-- ----------------------------------------------------------------------------
-- 6. Domain RPC Functions (Atomic Workspace Creation & Member Invitations)
-- ----------------------------------------------------------------------------

-- 6.1 Create workspace + owner membership + default categories + optional account
CREATE OR REPLACE FUNCTION public.create_workspace_with_defaults(
  p_name TEXT,
  p_type TEXT DEFAULT 'personal',
  p_currency TEXT DEFAULT 'IDR',
  p_timezone TEXT DEFAULT 'Asia/Jakarta',
  p_initial_account_name TEXT DEFAULT NULL,
  p_initial_account_type TEXT DEFAULT 'cash',
  p_initial_balance NUMERIC DEFAULT 0
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_workspace_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  INSERT INTO public.workspaces (name, type, currency, timezone, created_by)
  VALUES (trim(p_name), p_type, p_currency, p_timezone, v_user_id)
  RETURNING id INTO v_workspace_id;

  INSERT INTO public.workspace_members (workspace_id, user_id, role)
  VALUES (v_workspace_id, v_user_id, 'owner');

  -- Default Income Categories
  INSERT INTO public.categories (workspace_id, name, type, icon) VALUES
    (v_workspace_id, 'Gaji', 'income', 'briefcase'),
    (v_workspace_id, 'Penjualan', 'income', 'store'),
    (v_workspace_id, 'Freelance', 'income', 'laptop'),
    (v_workspace_id, 'Bonus', 'income', 'gift'),
    (v_workspace_id, 'Lainnya', 'income', 'circle-dollar-sign');

  -- Default Expense Categories
  INSERT INTO public.categories (workspace_id, name, type, icon) VALUES
    (v_workspace_id, 'Makanan', 'expense', 'utensils'),
    (v_workspace_id, 'Transportasi', 'expense', 'car'),
    (v_workspace_id, 'Belanja', 'expense', 'shopping-bag'),
    (v_workspace_id, 'Tagihan', 'expense', 'receipt'),
    (v_workspace_id, 'Pendidikan', 'expense', 'graduation-cap'),
    (v_workspace_id, 'Operasional', 'expense', 'building-2'),
    (v_workspace_id, 'Peralatan', 'expense', 'wrench'),
    (v_workspace_id, 'Lainnya', 'expense', 'tag');

  -- Optional Initial Account
  IF p_initial_account_name IS NOT NULL AND char_length(trim(p_initial_account_name)) > 0 THEN
    INSERT INTO public.accounts (workspace_id, name, type, opening_balance)
    VALUES (v_workspace_id, trim(p_initial_account_name), COALESCE(p_initial_account_type, 'cash'), COALESCE(p_initial_balance, 0));
  END IF;

  RETURN v_workspace_id;
END;
$$;

-- 6.2 List members with profile info (safe member-only view)
CREATE OR REPLACE FUNCTION public.get_workspace_members_with_profiles(p_workspace_id UUID)
RETURNS TABLE (
  member_id UUID,
  user_id UUID,
  role TEXT,
  full_name TEXT,
  email TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_workspace_member(p_workspace_id) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  RETURN QUERY
  SELECT
    wm.id AS member_id,
    wm.user_id,
    wm.role,
    COALESCE(NULLIF(p.full_name, ''), split_part(COALESCE(p.email, ''), '@', 1), 'User') AS full_name,
    COALESCE(p.email, '') AS email,
    wm.created_at
  FROM public.workspace_members wm
  LEFT JOIN public.profiles p ON p.id = wm.user_id
  WHERE wm.workspace_id = p_workspace_id
  ORDER BY CASE WHEN wm.role = 'owner' THEN 0 ELSE 1 END, wm.created_at ASC;
END;
$$;

-- 6.3 Invite workspace member (owner-only)
CREATE OR REPLACE FUNCTION public.invite_workspace_member(
  p_workspace_id UUID,
  p_email TEXT,
  p_role TEXT DEFAULT 'member'
)
RETURNS TABLE (
  invitation_id UUID,
  token UUID,
  email TEXT,
  role TEXT,
  expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_norm_email TEXT := lower(trim(p_email));
  v_existing_member BOOLEAN;
  v_inv_id UUID;
  v_token UUID;
  v_expires TIMESTAMPTZ;
BEGIN
  IF NOT public.is_workspace_owner(p_workspace_id) THEN
    RAISE EXCEPTION 'Only workspace owners can invite members';
  END IF;

  IF p_role NOT IN ('owner', 'member') THEN
    RAISE EXCEPTION 'Invalid role';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    JOIN public.profiles p ON p.id = wm.user_id
    WHERE wm.workspace_id = p_workspace_id
      AND lower(p.email) = v_norm_email
  ) INTO v_existing_member;

  IF v_existing_member THEN
    RAISE EXCEPTION 'This email is already a member of the workspace';
  END IF;

  -- Revoke previous pending invites for same email/workspace
  UPDATE public.workspace_invitations
  SET status = 'revoked'
  WHERE workspace_id = p_workspace_id
    AND lower(workspace_invitations.email) = v_norm_email
    AND status = 'pending';

  INSERT INTO public.workspace_invitations (workspace_id, email, role, invited_by)
  VALUES (p_workspace_id, v_norm_email, p_role, auth.uid())
  RETURNING id, workspace_invitations.token, workspace_invitations.expires_at
  INTO v_inv_id, v_token, v_expires;

  RETURN QUERY SELECT v_inv_id, v_token, v_norm_email, p_role, v_expires;
END;
$$;

-- 6.4 Get invitation preview by token
CREATE OR REPLACE FUNCTION public.get_invitation_by_token(p_token UUID)
RETURNS TABLE (
  invitation_id UUID,
  workspace_id UUID,
  workspace_name TEXT,
  workspace_type TEXT,
  email TEXT,
  role TEXT,
  status TEXT,
  expires_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    wi.id AS invitation_id,
    wi.workspace_id,
    w.name AS workspace_name,
    w.type AS workspace_type,
    wi.email,
    wi.role,
    CASE
      WHEN wi.status = 'pending' AND wi.expires_at < now() THEN 'expired'
      ELSE wi.status
    END AS status,
    wi.expires_at
  FROM public.workspace_invitations wi
  JOIN public.workspaces w ON w.id = wi.workspace_id
  WHERE wi.token = p_token
  LIMIT 1;
$$;

-- 6.5 List pending invitations for the signed-in user
CREATE OR REPLACE FUNCTION public.get_my_pending_invitations()
RETURNS TABLE (
  invitation_id UUID,
  workspace_id UUID,
  workspace_name TEXT,
  workspace_type TEXT,
  role TEXT,
  token UUID,
  expires_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    wi.id AS invitation_id,
    wi.workspace_id,
    w.name AS workspace_name,
    w.type AS workspace_type,
    wi.role,
    wi.token,
    wi.expires_at
  FROM public.workspace_invitations wi
  JOIN public.workspaces w ON w.id = wi.workspace_id
  WHERE lower(wi.email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
    AND wi.status = 'pending'
    AND wi.expires_at > now()
  ORDER BY wi.created_at DESC;
$$;

-- 6.6 Accept workspace invitation
CREATE OR REPLACE FUNCTION public.accept_workspace_invitation(p_token UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_user_email TEXT := lower(COALESCE(auth.jwt() ->> 'email', ''));
  v_inv RECORD;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_inv
  FROM public.workspace_invitations
  WHERE token = p_token
  LIMIT 1;

  IF v_inv IS NULL THEN
    RAISE EXCEPTION 'Invitation not found';
  END IF;

  IF v_inv.status <> 'pending' THEN
    RAISE EXCEPTION 'Invitation is no longer valid';
  END IF;

  IF v_inv.expires_at < now() THEN
    UPDATE public.workspace_invitations SET status = 'expired' WHERE id = v_inv.id;
    RAISE EXCEPTION 'Invitation has expired';
  END IF;

  IF lower(v_inv.email) <> v_user_email THEN
    RAISE EXCEPTION 'This invitation was sent to a different email address';
  END IF;

  INSERT INTO public.workspace_members (workspace_id, user_id, role)
  VALUES (v_inv.workspace_id, v_user_id, v_inv.role)
  ON CONFLICT (workspace_id, user_id) DO NOTHING;

  UPDATE public.workspace_invitations
  SET status = 'accepted', accepted_at = now()
  WHERE id = v_inv.id;

  RETURN v_inv.workspace_id;
END;
$$;

-- ----------------------------------------------------------------------------
-- 7. Supabase Storage: Private Receipts Bucket & RLS Policies
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'receipts',
  'receipts',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE
  SET public = false,
      file_size_limit = 5242880,
      allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

-- Helper to safely cast first folder segment to UUID
CREATE OR REPLACE FUNCTION public.try_cast_uuid(p_text TEXT)
RETURNS UUID
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  RETURN p_text::UUID;
EXCEPTION WHEN invalid_text_representation THEN
  RETURN NULL;
END;
$$;

DROP POLICY IF EXISTS "receipts_select_member" ON storage.objects;
CREATE POLICY "receipts_select_member"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'receipts'
    AND public.is_workspace_member(public.try_cast_uuid((storage.foldername(name))[1]))
  );

DROP POLICY IF EXISTS "receipts_insert_member" ON storage.objects;
CREATE POLICY "receipts_insert_member"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'receipts'
    AND public.is_workspace_member(public.try_cast_uuid((storage.foldername(name))[1]))
  );

DROP POLICY IF EXISTS "receipts_delete_member" ON storage.objects;
CREATE POLICY "receipts_delete_member"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'receipts'
    AND public.is_workspace_member(public.try_cast_uuid((storage.foldername(name))[1]))
  );
