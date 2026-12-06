-- =============================================================
-- 010_varios_donos.sql - Permite mais de um administrador (dono)
--
-- Aplique após a 009 no SQL Editor do Supabase (como administrador).
-- PODE RODAR QUANTAS VEZES PRECISAR.
--
-- Antes: as políticas comparavam auth.uid() com UM único dono
-- (config.dono_email). Agora a lista de administradores fica na
-- tabela public.donos e as políticas usam public.eh_dono().
--
-- Para adicionar outro administrador no futuro:
--   insert into public.donos (email) values ('novo@email.com')
--   on conflict do nothing;
-- e inclua o UUID dele em DONO_USER_ID (separado por vírgula) no
-- .env.local e na hospedagem.
-- =============================================================

begin;

-- 1) Lista de administradores -------------------------------------
create table if not exists public.donos (
  email text primary key check (email = lower(email))
);

-- Dono original (config.dono_email) + Brenno.
insert into public.donos (email)
select lower(valor) from public.config where chave = 'dono_email'
on conflict do nothing;

insert into public.donos (email)
values ('brenno.mancini@gmail.com')
on conflict do nothing;

-- 2) Função que diz se o usuário logado é um administrador ----------
-- Exige e-mail confirmado: uma conta criada com o e-mail de um
-- administrador, mas nunca confirmada, não ganha acesso.
create or replace function public.eh_dono()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    join public.donos d on d.email = lower(u.email)
    where u.id = (select auth.uid())
      and u.email_confirmed_at is not null
  )
$$;

revoke all on function public.eh_dono() from public, anon;
grant execute on function public.eh_dono() to authenticated;

-- 3) Recria as políticas: somente administradores -------------------
do $$
declare
  t text;
  politica record;
begin
  foreach t in array array[
    'alunos', 'aulas', 'aulas_suspensas', 'agendamentos',
    'planos', 'compras', 'cobrancas', 'config', 'donos'
  ] loop
    execute format('alter table public.%I enable row level security', t);

    -- Políticas existentes (mesmo com nomes inesperados) não podem ampliar o acesso.
    for politica in
      select policyname from pg_policies
      where schemaname = 'public' and tablename = t
    loop
      execute format('drop policy %I on public.%I', politica.policyname, t);
    end loop;

    execute format(
      'create policy %I on public.%I for all to authenticated
       using ((select public.eh_dono()))
       with check ((select public.eh_dono()))',
      t || ' - somente dono', t
    );
  end loop;
end $$;

-- A lista de administradores só é alterada pelo SQL Editor.
revoke insert, update, delete on public.donos from anon, authenticated;
revoke all on public.donos from anon;

commit;
