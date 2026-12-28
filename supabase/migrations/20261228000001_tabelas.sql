-- Cashwear: tabelas.
-- Dinheiro sempre em centavos (inteiro). Datas de cobrança no fuso de São Paulo.

create table public.configuracao (
  chave text primary key,
  valor text not null,                      -- segredos chegam aqui já cifrados pelo servidor
  atualizado_em timestamptz not null default now()
);

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now()
);

create table public.lojistas (
  id uuid primary key references auth.users (id) on delete restrict,
  email text not null,
  tipo text not null check (tipo in ('cpf', 'cnpj')),
  nome text not null check (char_length(nome) between 3 and 120),
  cpf text not null check (cpf ~ '^\d{11}$'),
  cnpj text check (cnpj ~ '^[0-9A-Z]{12}\d{2}$'),
  razao text,
  nascimento date not null,
  telefone text not null check (telefone ~ '^\d{10,11}$'),
  cep text not null check (cep ~ '^\d{8}$'),
  rua text not null, numero text not null, complemento text not null default '',
  bairro text not null, cidade text not null, uf text not null check (uf ~ '^[A-Z]{2}$'),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (tipo = 'cpf' or (cnpj is not null and razao is not null))
);

create table public.lojas (
  id uuid primary key default gen_random_uuid(),
  lojista_id uuid not null unique references public.lojistas (id) on delete restrict,
  nome text not null check (char_length(nome) between 1 and 40),
  slug text not null unique check (slug ~ '^[a-z0-9]{3,30}$'),
  -- cadastro: falta assinar; aguardando: falta pagar; ativa: no ar
  status text not null default 'cadastro' check (status in ('cadastro', 'aguardando', 'ativa', 'suspensa', 'cancelada')),
  rascunho jsonb not null,
  publicado jsonb,
  publicado_em timestamptz,
  contato jsonb not null default '{}',       -- email, whatsapp, instagram
  politica_troca text not null default '',
  regras jsonb not null default '{"gratis":0,"pix":0}',
  frete jsonb not null default '{"proprios":[],"retirada":false,"servicos":["1","2","17"]}',
  recebimento jsonb not null default '{}',   -- chave Pix e o que está conectado (sem segredos)
  proximo_pedido integer not null default 1001,
  inicio date,                               -- dia do primeiro pagamento
  criado_em timestamptz not null default now(),
  suspensa_em timestamptz,
  cancelada_em timestamptz
);

create table public.lojas_segredos (
  loja_id uuid primary key references public.lojas (id) on delete cascade,
  superfrete text, mercadopago text
);

create table public.produtos (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  slug text not null check (char_length(slug) between 1 and 80),
  nome text not null check (char_length(nome) between 1 and 80),
  categoria text not null check (char_length(categoria) between 1 and 40),
  descricao text not null default '' check (char_length(descricao) <= 4000),
  preco integer not null check (preco > 0 and preco < 100000000),
  preco_antigo integer check (preco_antigo > preco),
  peso integer not null check (peso between 1 and 30000),       -- gramas, com embalagem
  comprimento integer not null check (comprimento between 1 and 100),
  largura integer not null check (largura between 1 and 100),
  altura integer not null check (altura between 1 and 100),
  nome_cor text not null default 'Cor', nome_tam text not null default 'Tamanho',
  tamanhos text[] not null check (cardinality(tamanhos) between 1 and 20),
  cores jsonb not null check (jsonb_typeof(cores) = 'array' and jsonb_array_length(cores) between 1 and 20),
  peca3d text, estampa3d text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (loja_id, slug)
);
create index produtos_loja on public.produtos (loja_id, criado_em desc);

create table public.estoques (
  produto_id uuid not null references public.produtos (id) on delete cascade,
  cor text not null, tam text not null,
  qtd integer not null default 0 check (qtd >= 0),
  primary key (produto_id, cor, tam)
);

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete restrict,
  numero integer not null,
  token uuid not null unique default gen_random_uuid(),         -- endereço secreto de acompanhamento
  status text not null default 'aguardando' check (status in ('aguardando', 'pago', 'etiqueta', 'enviado', 'entregue', 'cancelado')),
  cliente jsonb not null,                    -- nome, email, telefone, cpf
  email text not null,
  endereco jsonb not null,
  itens jsonb not null,
  subtotal integer not null, desconto integer not null default 0, frete integer not null default 0, total integer not null check (total > 0),
  envio jsonb not null,                      -- nome, tipo, servico, prazo, pacote
  pagamento text not null check (pagamento in ('pix', 'cartao', 'pix_chave')),
  mp_id text, mp_link text, pix_copia text, expira_em timestamptz,
  etiqueta_id text, etiqueta_url text, rastreio text,
  estoque_baixado boolean not null default true,
  aviso text,
  criado_em timestamptz not null default now(),
  pago_em timestamptz, enviado_em timestamptz, entregue_em timestamptz, cancelado_em timestamptz,
  unique (loja_id, numero)
);
create index pedidos_loja on public.pedidos (loja_id, criado_em desc);
create index pedidos_expira on public.pedidos (expira_em) where status = 'aguardando';

create table public.contratos (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete restrict,
  lojista_id uuid not null references public.lojistas (id) on delete restrict,
  versao text not null,
  texto text not null,
  valores jsonb not null,
  hash text not null,
  nome_assinado text not null,
  ip text, navegador text,
  assinado_em timestamptz not null default now()
);
create index contratos_loja on public.contratos (loja_id, assinado_em desc);

create table public.dominios (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null unique references public.lojas (id) on delete cascade,
  nome text not null unique check (nome ~ '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$'),
  tipo text not null check (tipo in ('proprio', 'novo')),
  -- pagar: falta pagar a taxa; registrar: a Cashwear registra no nome do cliente; dns: falta apontar; ativo
  status text not null default 'pagar' check (status in ('pagar', 'registrar', 'dns', 'ativo')),
  renova_em date,
  criado_em timestamptz not null default now(),
  ativo_em timestamptz
);

create table public.cobrancas (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete restrict,
  tipo text not null check (tipo in ('mensalidade', 'dominio', 'saida')),
  numero integer,
  descricao text not null,
  valor integer not null check (valor > 0),
  vencimento date not null,
  status text not null default 'aberta' check (status in ('aberta', 'paga', 'cancelada')),
  asaas_id text unique, link text, pix_copia text,
  pago_em timestamptz, valor_pago integer, forma text,
  avisos jsonb not null default '{}',
  criado_em timestamptz not null default now(),
  check (tipo <> 'mensalidade' or numero is not null)
);
create unique index cobrancas_mensalidade on public.cobrancas (loja_id, numero) where tipo = 'mensalidade' and status <> 'cancelada';
create index cobrancas_abertas on public.cobrancas (vencimento) where status = 'aberta';

create table public.visitas (
  loja_id uuid not null references public.lojas (id) on delete cascade,
  dia date not null, n integer not null default 0,
  primary key (loja_id, dia)
);

create table public.assinantes (
  loja_id uuid not null references public.lojas (id) on delete cascade,
  email text not null check (char_length(email) <= 254),
  criado_em timestamptz not null default now(),
  primary key (loja_id, email)
);

create table public.imagens (
  chave text primary key,                    -- caminho do arquivo no Cloudflare R2
  loja_id uuid not null references public.lojas (id) on delete cascade,
  bytes integer not null,
  criado_em timestamptz not null default now()
);
create index imagens_loja on public.imagens (loja_id);

create table public.limites (chave text primary key, usos integer not null, ate timestamptz not null);
create table public.rotinas (nome text primary key, ultima timestamptz not null);

-- Contrato assinado não muda nem some
create function public.contrato_imutavel() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'Contrato assinado não pode ser alterado'; end $$;
create trigger contratos_imutaveis before update or delete on public.contratos for each row execute function public.contrato_imutavel();

-- Clientes: resumo dos pedidos pagos. Respeita a segurança de quem consulta.
create view public.clientes with (security_invoker = on) as
  select loja_id, lower(email) as email,
    (array_agg(cliente ->> 'nome' order by criado_em desc))[1] as nome,
    (array_agg(cliente ->> 'telefone' order by criado_em desc))[1] as telefone,
    (array_agg(concat_ws(', ', endereco ->> 'cidade', endereco ->> 'uf') order by criado_em desc))[1] as cidade,
    count(*)::int as pedidos, sum(total)::bigint as total, max(criado_em) as ultima
  from public.pedidos where status not in ('aguardando', 'cancelado')
  group by loja_id, lower(email);
