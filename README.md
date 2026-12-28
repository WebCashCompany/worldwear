# Cashwear

Plataforma de lojas virtuais: cada cliente cria a sua loja, assina o contrato, paga a mensalidade e vende em `nome.cashwear.com.br` ou no próprio domínio.

Feita com TypeScript, Node.js, Next.js, Supabase (dados e login) e Cloudflare R2 (fotos das lojas).

## O que cada parte faz

| Endereço | Para quem | O que tem |
|---|---|---|
| `/` | Visitante | Site da Cashwear, modelos, preço e criação de conta |
| `/primeiro-acesso` | Cliente novo | Dados, escolha da loja, contrato e pagamento |
| `/painel` | Lojista | Pedidos, produtos, clientes, frete, domínio e assinatura |
| `/editor` | Lojista | Aparência da loja, com prévia na hora |
| `/admin` | Cashwear | Lojas, mensalidades, domínios e configurações |
| `nome.cashwear.com.br` | Comprador | A loja: produtos, sacola, frete, pagamento e rastreio |

## Colocar no ar na Hostinger

1. **Supabase.** Crie o projeto na região São Paulo e aplique os arquivos de `supabase/migrations`, na ordem.
2. **VPS.** Contrate uma VPS com Docker e baixe este repositório nela.
3. **Domínio.** No DNS de `cashwear.com.br`, crie três registros do tipo A apontando para o IP da VPS: `@`, `www` e `*`. O `*` faz todas as lojas funcionarem.
4. **Configuração.** Copie `.env.example` para `.env` e preencha.
5. **Ligar.** Rode:

   ```bash
   docker compose up -d --build
   ```

6. **Administração.** Crie a sua conta em `/criar-conta`, abra `/admin/ativar` e digite o `CODIGO_ADMIN`. Em **Configurações**, preencha empresa, Pix, e-mail e R2.

Para atualizar depois, baixe a versão nova e rode o mesmo comando do passo 5.

## Cuidados

- O arquivo `.env` tem as chaves do sistema. Ele nunca vai para o GitHub.
- Guarde uma cópia da `CHAVE_SEGREDOS`. Sem ela, os tokens de Mercado Pago e SuperFrete das lojas precisam ser colados de novo.
- Os certificados são criados na primeira visita de cada loja. O Let's Encrypt limita quantos domínios novos recebem certificado por semana. Se a Cashwear crescer rápido, troque por um certificado único para `*.cashwear.com.br`.
- O texto do contrato fica em `src/servidor/contrato.ts` e precisa de revisão de um advogado. Ao mudar o texto, mude a `VERSAO`. Os contratos já assinados não mudam.
- Os valores do plano ficam em `PLANO`, em `src/lib/regras.ts`. Cada loja guarda os valores do contrato que assinou.

## Rodar no computador

Precisa de Node.js 22, Docker e da CLI do Supabase.

```bash
npm install
```

```bash
supabase start
```

Copie `.env.example` para `.env.local`, use os endereços e chaves que o comando acima mostrou, coloque `ENDERECO=http://localhost:3000` e ligue:

```bash
npm run dev
```

## Testes

`npm run teste` confere valores, documentos e Pix. Os testes de navegador percorrem o sistema inteiro com serviços de mentira, sem gastar nada: ligue `node testes/servicos-falsos.mjs`, suba o sistema e rode `node testes/cadastro.mjs`, `venda.mjs`, `cartao.mjs`, `painel.mjs`, `servidor.mjs`, `telas.mjs` e, sozinho, `asaas.mjs`.
