-- =========================================================================
-- Meu RH — Políticas de Row Level Security
-- Execute este script no SQL Editor do Supabase APÓS rodar `npm run db:push`
-- (ou `npm run db:migrate`) para criar as tabelas.
-- =========================================================================

-- Habilita RLS em todas as tabelas do app
alter table profiles            enable row level security;
alter table candidate_tags      enable row level security;
alter table candidates          enable row level security;
alter table resume_analyses     enable row level security;
alter table jobs                enable row level security;
alter table applications       enable row level security;
alter table application_events enable row level security;
alter table ai_usage_log        enable row level security;

-- Helper: retorna true se o usuário autenticado tem um profile ativo
create or replace function public.is_active_user() returns boolean
language sql stable security definer as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and active = true
  );
$$;

-- Helper: retorna true se o usuário é admin ativo
create or replace function public.is_admin() returns boolean
language sql stable security definer as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and active = true and role = 'admin'
  );
$$;

-- -----------------------------------------------------------------------
-- profiles: todo usuário ativo lê. Admin escreve. Cada usuário pode
-- atualizar o próprio full_name.
-- -----------------------------------------------------------------------
create policy "profiles read"   on profiles for select using (public.is_active_user());
create policy "profiles update self" on profiles for update using (id = auth.uid());
create policy "profiles admin write" on profiles for all
  using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------
-- Demais tabelas: usuários ativos têm acesso total (single-tenant).
-- -----------------------------------------------------------------------
create policy "candidate_tags rw" on candidate_tags for all
  using (public.is_active_user()) with check (public.is_active_user());

create policy "candidates rw" on candidates for all
  using (public.is_active_user()) with check (public.is_active_user());

create policy "resume_analyses rw" on resume_analyses for all
  using (public.is_active_user()) with check (public.is_active_user());

create policy "jobs rw" on jobs for all
  using (public.is_active_user()) with check (public.is_active_user());

create policy "applications rw" on applications for all
  using (public.is_active_user()) with check (public.is_active_user());

create policy "application_events rw" on application_events for all
  using (public.is_active_user()) with check (public.is_active_user());

create policy "ai_usage_log read" on ai_usage_log for select
  using (public.is_active_user());
create policy "ai_usage_log insert" on ai_usage_log for insert
  with check (public.is_active_user());

-- -----------------------------------------------------------------------
-- Storage: bucket "resumes" — apenas usuários ativos leem/escrevem.
-- Crie o bucket primeiro em Storage -> New bucket -> "resumes" (private).
-- -----------------------------------------------------------------------
create policy "resumes read"
on storage.objects for select to authenticated
using (bucket_id = 'resumes' and public.is_active_user());

create policy "resumes write"
on storage.objects for insert to authenticated
with check (bucket_id = 'resumes' and public.is_active_user());

create policy "resumes update"
on storage.objects for update to authenticated
using (bucket_id = 'resumes' and public.is_active_user());

create policy "resumes delete"
on storage.objects for delete to authenticated
using (bucket_id = 'resumes' and public.is_active_user());
