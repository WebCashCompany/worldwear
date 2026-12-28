-- Segurança por linha.
-- Regra única: quem está logado só LÊ o que é seu. Toda escrita passa pelo servidor do sistema.
-- Visitantes (anon) não leem nem escrevem nada direto no banco.

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;
grant select on public.lojistas, public.lojas, public.produtos, public.estoques, public.pedidos, public.contratos,
  public.dominios, public.cobrancas, public.visitas, public.assinantes, public.clientes to authenticated;

create policy "lojista lê o próprio cadastro" on public.lojistas for select to authenticated using (id = (select auth.uid()));
create policy "lojista lê a própria loja" on public.lojas for select to authenticated using (lojista_id = (select auth.uid()));

create function public.minha_loja() returns uuid language sql stable security definer set search_path = '' as
$$ select id from public.lojas where lojista_id = (select auth.uid()) $$;

create policy "lê os próprios produtos" on public.produtos for select to authenticated using (loja_id = (select public.minha_loja()));
create policy "lê os próprios estoques" on public.estoques for select to authenticated using (exists (select 1 from public.produtos p where p.id = produto_id and p.loja_id = (select public.minha_loja())));
create policy "lê os próprios pedidos" on public.pedidos for select to authenticated using (loja_id = (select public.minha_loja()));
create policy "lê os próprios contratos" on public.contratos for select to authenticated using (loja_id = (select public.minha_loja()));
create policy "lê os próprios domínios" on public.dominios for select to authenticated using (loja_id = (select public.minha_loja()));
create policy "lê as próprias cobranças" on public.cobrancas for select to authenticated using (loja_id = (select public.minha_loja()));
create policy "lê as próprias visitas" on public.visitas for select to authenticated using (loja_id = (select public.minha_loja()));
create policy "lê os próprios assinantes" on public.assinantes for select to authenticated using (loja_id = (select public.minha_loja()));

-- O que for criado depois também nasce fechado
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
