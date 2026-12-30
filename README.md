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

1. **Supabase.** O projeto `cashwear` já existe em São Paulo, com as tabelas criadas. As chaves ficam em **Project Settings > API Keys**. Para montar outro, aplique os arquivos de `supabase/migrations`, na ordem.
2. **VPS.** Contrate uma VPS com Docker e baixe este repositório nela.
3. **Domínio.** No DNS de `cashwear.com.br`, crie três registros do tipo A apontando para o IP da VPS: `@`, `www` e `*`. O `*` faz todas as lojas funcionarem.
4. **Configuração.** Copie `.env.example` para `.env` e preencha.
5. **Ligar.** Rode:

   ```bash
   docker compose up -d --build
   ```

   A primeira vez demora mais: baixa o modelo que tira o fundo das fotos (176 MB). Escolha uma VPS com 4 GB de memória ou mais. Ele usa cerca de 1 GB enquanto recorta e devolve quando fica parado.

6. **Administração.** Crie a sua conta em `/criar-conta`, abra `/admin/ativar` e digite o `CODIGO_ADMIN`. Em **Configurações**, preencha empresa, Pix, e-mail e R2.

Para atualizar depois, baixe a versão nova e rode o mesmo comando do passo 5.

## Para o Supabase grátis não pausar

O Supabase pausa projetos grátis com pouca atividade em 7 dias. Há duas proteções:

- **O próprio sistema**, quando está no ar, consulta o banco a cada minuto.
- **O GitHub** consulta o banco 4 vezes por dia, mesmo com o servidor desligado (`.github/workflows/sinal-supabase.yml`).

A do GitHub já está ligada na branch `main`, com o endereço e a chave pública dentro do arquivo. Sem login, essa chave só consegue chamar o sinal: não lê nem altera nada. Se trocar a chave pública no Supabase, troque também no arquivo.

Para testar, abra **Actions > Sinal para o Supabase** e clique em **Run workflow**. Fica verde só se o banco respondeu.

Em repositório público, o GitHub desliga agendamentos após 60 dias sem atividade no código. Se isso acontecer, ligue de novo na mesma tela. No plano Pro, o Supabase não pausa e este arquivo pode ser apagado.

## Capa viva e recorte das fotos

No modelo **Capa viva**, o nome da loja aparece em letras gigantes atrás da peça sem fundo, e cada peça tem a sua cor.

- **Tirar o fundo** é automático ao enviar a foto. O serviço fica em `recorte/`, separado do sistema: se ele parar, as lojas continuam no ar e só o recorte fica indisponível. Nada sai do seu servidor.
- **Corrigir** é feito em **Produtos > Ajustar**, com pincel para apagar, trazer de volta ou contornar.
- **Lojas que já têm produtos** podem tirar o fundo de todos de uma vez pelo editor.
- O modelo usado é o [ORMBG](https://huggingface.co/onnx-community/ormbg-ONNX), licença Apache 2.0.
- As letras vêm da fonte Anybody (licença OFL) e são geradas por `ferramentas/letras.py`.

As fotos `public/fotos/viva-*` são de exemplo, do Unsplash, e mostram pessoas reais. A [licença](https://unsplash.com/license) permite uso comercial, mas não garante autorização de imagem de quem aparece. Troque por fotos suas antes de anunciar. Originais em `images.unsplash.com/photo-` seguido de 1554412933-514a83d2f3c8 (casaco), 1515886657613-9f3515b0c78f (conjunto), 1495385794356-15371f348c31 (macacão), 1509631179647-0177331693ae (pantalona), 1552374196-1ab2a1c593e8 (blazer) e 1581044777550-4cfa60707c03 (vestido).

## Cuidados

- O arquivo `.env` tem as chaves do sistema. Ele nunca vai para o GitHub.
- Guarde uma cópia da `CHAVE_SEGREDOS`. Sem ela, os tokens de Mercado Pago e SuperFrete das lojas precisam ser colados de novo.
- Os certificados são criados na primeira visita de cada loja. O Let's Encrypt limita quantos domínios novos recebem certificado por semana. Se a Cashwear crescer rápido, troque por um certificado único para `*.cashwear.com.br`.
- O texto do contrato fica em `src/servidor/contrato.ts` e precisa de revisão de um advogado. Ao mudar o texto, mude a `VERSAO`. Os contratos já assinados não mudam.
- Os valores do plano ficam em `PLANO`, em `src/lib/regras.ts`. Cada loja guarda os valores do contrato que assinou.

## Rodar no computador

Precisa de Node.js 22 ou mais novo. Na pasta do projeto:

```bash
npm install
```

```bash
npm run preparar
```

```bash
npm run dev
```

O `preparar` cria o `.env.local` e pede só a chave secreta do Supabase. O `.env.local` nunca vai para o GitHub.

Para o recorte automático das fotos, deixe também este ligado, em outro terminal. Na primeira vez ele baixa 176 MB:

```bash
npm run recorte
```

- Assim o seu computador usa o **banco de verdade**: conta, loja e produto criados aqui ficam lá.
- Ao ir para o servidor, leve a mesma `CHAVE_SEGREDOS` do `.env.local`. Com outra, os tokens guardados daqui não abrem lá.
- Sem o R2 ligado, as fotos enviadas ficam só neste computador, na pasta `dados/`.

Para um banco só de teste, instale o Docker e a CLI do Supabase, rode `supabase start` e coloque no `.env.local` o endereço e as chaves que ele mostrar.

## Testes

`npm run teste` confere valores, documentos e Pix. Os testes de navegador percorrem o sistema inteiro com serviços de mentira, sem gastar nada: ligue `node testes/servicos-falsos.mjs`, suba o sistema e rode `node testes/cadastro.mjs`, `venda.mjs`, `cartao.mjs`, `painel.mjs`, `servidor.mjs`, `telas.mjs`, `viva.mjs` e, sozinho, `asaas.mjs`.

Os testes criam contas e lojas: use sempre o banco de teste, nunca o de verdade. O `viva.mjs` também precisa do recorte ligado (`npm run recorte`).
