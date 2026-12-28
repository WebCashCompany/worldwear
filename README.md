# Cashwear

Plataforma de lojas virtuais. Esta etapa é o protótipo navegável: identidade, cinco modelos de loja, primeiro acesso, painel e editor. Pagamentos, SuperFrete, consulta de CNPJ e domínios são simulados.

- `prototipo/`: páginas, estilos, fotos e peças 3D. Não precisa de instalação nem de compilação.
- `ferramentas/`: gerador das peças 3D (`gen.mjs`), das fotos (`fotos.html`), servidor local e teste do fluxo.

Para abrir no computador: `node ferramentas/srv.mjs` e acesse http://localhost:4173

Para testar o fluxo completo, com o servidor ligado: `node ferramentas/fluxo.cjs`

Regras de preço ficam em `PLANO`, no arquivo `prototipo/js/dados.js`. O contrato em `prototipo/js/contrato.js` é uma minuta e precisa de revisão jurídica.
