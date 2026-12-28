-- Regras que precisam ser atômicas: estoque, pedidos, contrato, cobrança.
-- Só o servidor (service_role) executa.

create function public.hoje() returns date language sql stable set search_path = '' as
$$ select (now() at time zone 'America/Sao_Paulo')::date $$;

-- Freio de uso por chave (tentativas de login, pedidos, consultas de frete)
create function public.consumir_limite(p_chave text, p_max integer, p_segundos integer) returns boolean
language plpgsql set search_path = '' as $$
declare n integer; begin
  insert into public.limites as l (chave, usos, ate) values (p_chave, 1, now() + make_interval(secs => p_segundos))
  on conflict (chave) do update set
    usos = case when l.ate < now() then 1 else l.usos + 1 end,
    ate = case when l.ate < now() then now() + make_interval(secs => p_segundos) else l.ate end
  returning usos into n;
  return n <= p_max;
end $$;

-- Garante que cada rotina rode uma vez por intervalo, mesmo com vários processos
create function public.pegar_rotina(p_nome text, p_segundos integer) returns boolean
language plpgsql set search_path = '' as $$
declare ok boolean; begin
  insert into public.rotinas as r (nome, ultima) values (p_nome, now())
  on conflict (nome) do update set ultima = now() where r.ultima < now() - make_interval(secs => p_segundos)
  returning true into ok;
  return coalesce(ok, false);
end $$;

create function public.registrar_visita(p_loja uuid) returns void language sql set search_path = '' as $$
  insert into public.visitas as v (loja_id, dia, n) values (p_loja, public.hoje(), 1)
  on conflict (loja_id, dia) do update set n = v.n + 1 $$;

-- Salva produto e estoque juntos. O estoque entra como diferença, para não apagar uma venda feita durante a edição.
create function public.salvar_produto(p_loja uuid, p_id uuid, p jsonb, p_estoque jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare v_id uuid; e jsonb; begin
  if p_id is null then
    insert into public.produtos (loja_id, slug, nome, categoria, descricao, preco, preco_antigo, peso, comprimento, largura, altura, nome_cor, nome_tam, tamanhos, cores, peca3d, estampa3d)
    values (p_loja, p ->> 'slug', p ->> 'nome', p ->> 'categoria', p ->> 'descricao', (p ->> 'preco')::int, (p ->> 'preco_antigo')::int, (p ->> 'peso')::int,
      (p ->> 'comprimento')::int, (p ->> 'largura')::int, (p ->> 'altura')::int, p ->> 'nome_cor', p ->> 'nome_tam',
      array(select jsonb_array_elements_text(p -> 'tamanhos')), p -> 'cores', p ->> 'peca3d', p ->> 'estampa3d') returning id into v_id;
  else
    update public.produtos set nome = p ->> 'nome', categoria = p ->> 'categoria', descricao = p ->> 'descricao',
      preco = (p ->> 'preco')::int, preco_antigo = (p ->> 'preco_antigo')::int, peso = (p ->> 'peso')::int,
      comprimento = (p ->> 'comprimento')::int, largura = (p ->> 'largura')::int, altura = (p ->> 'altura')::int,
      nome_cor = p ->> 'nome_cor', nome_tam = p ->> 'nome_tam', tamanhos = array(select jsonb_array_elements_text(p -> 'tamanhos')),
      cores = p -> 'cores', peca3d = p ->> 'peca3d', estampa3d = p ->> 'estampa3d', atualizado_em = now()
    where id = p_id and loja_id = p_loja returning id into v_id;
    if v_id is null then raise exception 'PRODUTO_INEXISTENTE'; end if;
  end if;
  for e in select * from jsonb_array_elements(p_estoque) loop
    insert into public.estoques as s (produto_id, cor, tam, qtd) values (v_id, e ->> 'cor', e ->> 'tam', (e ->> 'qtd')::int)
    on conflict (produto_id, cor, tam) do update set qtd = greatest(0, s.qtd + (e ->> 'qtd')::int - (e ->> 'antes')::int);
  end loop;
  delete from public.estoques s where s.produto_id = v_id
    and not exists (select 1 from jsonb_array_elements(p_estoque) x where x ->> 'cor' = s.cor and x ->> 'tam' = s.tam);
  return v_id;
end $$;

-- Cria o pedido: preço vem do banco, estoque é travado e baixado na mesma transação.
create function public.criar_pedido(p_loja uuid, p_itens jsonb, p_cliente jsonb, p_endereco jsonb, p_envio jsonb, p_frete integer, p_pagamento text, p_expira timestamptz)
returns public.pedidos language plpgsql set search_path = '' as $$
declare i record; pr public.produtos; v_qtd integer; v_itens jsonb := '[]'; v_sub bigint := 0; v_desc integer := 0; v_num integer; v_regras jsonb; v public.pedidos; v_foto text;
begin
  select regras into v_regras from public.lojas where id = p_loja and status = 'ativa';
  if not found then raise exception 'LOJA_FECHADA'; end if;
  if jsonb_array_length(p_itens) not between 1 and 50 then raise exception 'SACOLA_VAZIA'; end if;
  for i in select (x ->> 'produto_id')::uuid as pid, x ->> 'cor' as cor, x ->> 'tam' as tam, sum((x ->> 'qtd')::int)::int as qtd
    from jsonb_array_elements(p_itens) x group by 1, 2, 3 order by 1, 2, 3 loop
    if i.qtd not between 1 and 99 then raise exception 'QUANTIDADE'; end if;
    select * into pr from public.produtos where id = i.pid and loja_id = p_loja and ativo;
    if not found then raise exception 'INDISPONIVEL'; end if;
    select qtd into v_qtd from public.estoques where produto_id = i.pid and cor = i.cor and tam = i.tam for update;
    if coalesce(v_qtd, 0) < i.qtd then raise exception 'ESTOQUE|%|%|%|%', pr.nome, i.cor, i.tam, coalesce(v_qtd, 0); end if;
    update public.estoques set qtd = qtd - i.qtd where produto_id = i.pid and cor = i.cor and tam = i.tam;
    select c -> 'fotos' ->> 0 into v_foto from jsonb_array_elements(pr.cores) c where c ->> 'nome' = i.cor;
    v_itens := v_itens || jsonb_build_object('produto_id', pr.id, 'nome', pr.nome, 'cor', i.cor, 'tam', i.tam, 'qtd', i.qtd, 'preco', pr.preco, 'foto', v_foto);
    v_sub := v_sub + pr.preco::bigint * i.qtd;
  end loop;
  if p_pagamento in ('pix', 'pix_chave') then v_desc := round(v_sub * least(coalesce((v_regras ->> 'pix')::numeric, 0), 50) / 100); end if;
  update public.lojas set proximo_pedido = proximo_pedido + 1 where id = p_loja returning proximo_pedido - 1 into v_num;
  insert into public.pedidos (loja_id, numero, cliente, email, endereco, itens, subtotal, desconto, frete, total, envio, pagamento, expira_em)
  values (p_loja, v_num, p_cliente, lower(p_cliente ->> 'email'), p_endereco, v_itens, v_sub, v_desc, p_frete, v_sub - v_desc + p_frete, p_envio, p_pagamento, p_expira)
  returning * into v;
  return v;
end $$;

-- Muda a situação do pedido. Devolve nada quando já estava assim (aviso repetido não faz efeito duas vezes).
create function public.mudar_pedido(p_id uuid, p_status text) returns setof public.pedidos
language plpgsql set search_path = '' as $$
declare v public.pedidos; i jsonb; v_ok boolean := true; begin
  select * into v from public.pedidos where id = p_id for update;
  if not found then raise exception 'PEDIDO_INEXISTENTE'; end if;
  if v.status = p_status then return; end if;
  if not (case v.status
    when 'aguardando' then p_status in ('pago', 'cancelado')
    when 'pago' then p_status in ('etiqueta', 'enviado', 'entregue', 'cancelado')
    when 'etiqueta' then p_status in ('enviado', 'entregue', 'cancelado')
    when 'enviado' then p_status = 'entregue'
    when 'entregue' then p_status = 'enviado'
    when 'cancelado' then p_status = 'pago' else false end) then
    if p_status = 'pago' then return; end if;   -- pagamento avisado de novo depois do envio
    raise exception 'MUDANCA_INVALIDA';
  end if;
  if p_status = 'cancelado' and v.estoque_baixado then
    for i in select * from jsonb_array_elements(v.itens) loop
      update public.estoques set qtd = qtd + (i ->> 'qtd')::int where produto_id = (i ->> 'produto_id')::uuid and cor = i ->> 'cor' and tam = i ->> 'tam';
    end loop;
    v.estoque_baixado := false;
  elsif v.status = 'cancelado' and p_status = 'pago' then
    -- Pagou depois do prazo: tenta separar de novo; se faltar peça, avisa a loja
    for i in select * from jsonb_array_elements(v.itens) x order by x ->> 'produto_id', x ->> 'cor', x ->> 'tam' loop
      perform 1 from public.estoques where produto_id = (i ->> 'produto_id')::uuid and cor = i ->> 'cor' and tam = i ->> 'tam' and qtd >= (i ->> 'qtd')::int for update;
      if not found then v_ok := false; end if;
    end loop;
    if v_ok then
      for i in select * from jsonb_array_elements(v.itens) loop
        update public.estoques set qtd = qtd - (i ->> 'qtd')::int where produto_id = (i ->> 'produto_id')::uuid and cor = i ->> 'cor' and tam = i ->> 'tam';
      end loop;
      v.estoque_baixado := true;
    else v.aviso := 'Pago depois do prazo e sem estoque suficiente. Fale com o cliente para trocar ou devolver.'; end if;
  end if;
  update public.pedidos set status = p_status, estoque_baixado = v.estoque_baixado, aviso = v.aviso,
    pago_em = case when p_status = 'pago' then coalesce(pago_em, now()) else pago_em end,
    enviado_em = case when p_status = 'enviado' then now() else enviado_em end,
    entregue_em = case when p_status = 'entregue' then now() else entregue_em end,
    cancelado_em = case when p_status = 'cancelado' then now() else null end
  where id = p_id returning * into v;
  return next v;
end $$;

create function public.vendas_por_dia(p_loja uuid, p_dias integer) returns table (dia date, total bigint, pedidos integer)
language sql stable set search_path = '' as $$
  select d::date, coalesce(sum(p.total), 0)::bigint, count(p.id)::int
  from generate_series(public.hoje() - (p_dias - 1), public.hoje(), interval '1 day') d
  left join public.pedidos p on p.loja_id = p_loja and p.status not in ('aguardando', 'cancelado')
    and (p.criado_em at time zone 'America/Sao_Paulo')::date = d::date
  group by 1 order by 1 $$;

-- Assinatura do contrato, liberação do painel e primeira mensalidade, tudo ou nada
create function public.assinar_contrato(p_loja uuid, p_versao text, p_texto text, p_valores jsonb, p_hash text, p_nome text, p_ip text, p_navegador text)
returns uuid language plpgsql set search_path = '' as $$
declare v_lojista uuid; v_id uuid; begin
  update public.lojas set status = 'aguardando' where id = p_loja and status = 'cadastro' returning lojista_id into v_lojista;
  if not found then raise exception 'JA_ASSINADO'; end if;
  insert into public.contratos (loja_id, lojista_id, versao, texto, valores, hash, nome_assinado, ip, navegador)
  values (p_loja, v_lojista, p_versao, p_texto, p_valores, p_hash, p_nome, p_ip, p_navegador) returning id into v_id;
  insert into public.cobrancas (loja_id, tipo, numero, descricao, valor, vencimento)
  values (p_loja, 'mensalidade', 1, 'Mensalidade 1', (p_valores ->> 'entrada')::int, public.hoje() + 2);
  return v_id;
end $$;

-- Valor da mensalidade segundo o contrato assinado pela loja (mudar a oferta não mexe em contrato antigo)
create function public.valor_mensalidade(p_loja uuid, p_numero integer) returns integer language sql stable set search_path = '' as $$
  select (case when p_numero <= (valores ->> 'mesesEntrada')::int then valores ->> 'entrada'
    when p_numero <= (valores ->> 'meses')::int then valores ->> 'cheio' else valores ->> 'depois' end)::int
  from public.contratos where loja_id = p_loja order by assinado_em desc limit 1 $$;

create function public.pagar_cobranca(p_id uuid, p_valor integer, p_forma text) returns setof public.cobrancas
language plpgsql set search_path = '' as $$
declare c public.cobrancas; begin
  update public.cobrancas set status = 'paga', pago_em = now(), valor_pago = p_valor, forma = p_forma where id = p_id and status = 'aberta' returning * into c;
  if not found then return; end if;
  if c.tipo = 'mensalidade' then
    update public.lojas set inicio = coalesce(inicio, public.hoje()),
      publicado = coalesce(publicado, rascunho), publicado_em = coalesce(publicado_em, now()),
      status = case when status = 'aguardando' then 'ativa'
        when status = 'suspensa' and not exists (select 1 from public.cobrancas x where x.loja_id = c.loja_id and x.tipo = 'mensalidade' and x.status = 'aberta' and x.vencimento < public.hoje() - 10) then 'ativa' else status end
    where id = c.loja_id;
    update public.lojas set suspensa_em = null where id = c.loja_id and status = 'ativa';
  elsif c.tipo = 'dominio' then
    update public.dominios set status = case when status = 'pagar' then (case tipo when 'novo' then 'registrar' else 'dns' end) else status end,
      renova_em = case when tipo = 'novo' then coalesce(renova_em, public.hoje()) + interval '1 year' else renova_em end where loja_id = c.loja_id;
  end if;
  return next c;
end $$;

-- Cria as próximas mensalidades (10 dias antes) e a renovação dos domínios registrados pela Cashwear (30 dias antes)
create function public.gerar_cobrancas() returns integer language plpgsql set search_path = '' as $$
declare l record; n integer; venc date; feitas integer := 0; begin
  for l in select id, inicio from public.lojas where status in ('ativa', 'suspensa') and inicio is not null loop
    loop
      select coalesce(max(numero), 0) + 1 into n from public.cobrancas where loja_id = l.id and tipo = 'mensalidade' and status <> 'cancelada';
      venc := (l.inicio + make_interval(months => n - 1))::date;
      exit when venc > public.hoje() + 10;
      insert into public.cobrancas (loja_id, tipo, numero, descricao, valor, vencimento)
      values (l.id, 'mensalidade', n, 'Mensalidade ' || n, public.valor_mensalidade(l.id, n), venc);
      feitas := feitas + 1;
    end loop;
  end loop;
  for l in select d.loja_id, d.nome, d.renova_em, c.valores from public.dominios d join public.lojas j on j.id = d.loja_id and j.status in ('ativa', 'suspensa')
    join lateral (select valores from public.contratos where loja_id = d.loja_id order by assinado_em desc limit 1) c on true
    where d.tipo = 'novo' and d.renova_em <= public.hoje() + 30
      and not exists (select 1 from public.cobrancas x where x.loja_id = d.loja_id and x.tipo = 'dominio' and x.vencimento = d.renova_em) loop
    insert into public.cobrancas (loja_id, tipo, descricao, valor, vencimento) values (l.loja_id, 'dominio', 'Renovação de ' || l.nome, (l.valores ->> 'dominioNovo')::int, l.renova_em);
    feitas := feitas + 1;
  end loop;
  return feitas;
end $$;

-- Suspende só quem passou de 10 dias de atraso E já recebeu o aviso por e-mail há 3 dias ou mais, como diz o contrato
create function public.suspender_atrasadas() returns table (id uuid, nome text) language sql set search_path = '' as $$
  update public.lojas l set status = 'suspensa', suspensa_em = now()
  where l.status = 'ativa' and exists (select 1 from public.cobrancas c where c.loja_id = l.id and c.tipo = 'mensalidade' and c.status = 'aberta'
    and c.vencimento < public.hoje() - 10 and (c.avisos ->> 'atraso')::timestamptz < now() - interval '3 days')
  returning l.id, l.nome $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
grant execute on function public.minha_loja() to authenticated;
