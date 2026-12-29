-- Sinal de vida. O Supabase grátis pausa o projeto com pouca atividade em 7 dias,
-- então o GitHub chama esta função algumas vezes por dia (.github/workflows/sinal-supabase.yml).
-- É a única função aberta para visitantes: só lê uma linha e responde "true".
create function public.sinal() returns boolean language sql volatile security definer set search_path = '' as
$$ select count(*) >= 0 from public.rotinas $$;

revoke execute on function public.sinal() from public;
grant execute on function public.sinal() to anon, authenticated, service_role;
