# Estante — guia para assistentes de código

App mobile-first para catalogar a biblioteca de casa. Duas pessoas mantêm o código por "vibe coding";
escreva código simples, legível e comentado em **português**. A interface é toda em português do Brasil.

## Stack

- Next.js 16 (App Router, `src/`), React 19, TypeScript, Tailwind CSS 4. Deploy na Vercel.
- Postgres via driver `postgres` (porsager). `DATABASE_URL` vem do Neon pela Vercel.
- IA: `@anthropic-ai/sdk`, modelo `claude-opus-5-5` (troque com `ANTHROPIC_MODEL`), saída estruturada com Zod.

> Veja também o [AGENTS.md](./AGENTS.md) (avisos do próprio Next.js).
> Next 16 tem mudanças em relação ao que você talvez conheça: o antigo `middleware.ts` agora é `src/proxy.ts`,
> `params` nas rotas é uma Promise (`await ctx.params`). Na dúvida, leia `node_modules/next/dist/docs/`.

## Mapa do código

```
src/
  proxy.ts                 senha única (APP_PASSWORD) via cookie; bloqueia páginas e /api
  lib/
    types.ts               Book, BookInput, Extraction, listas GENEROS e IDIOMAS
    db.ts                  conexão, criação da tabela (automática) e todas as queries
    validate.ts            limpa o JSON que chega nas rotas antes de gravar
    extract.ts             chamada ao Claude com as fotos + complemento pelo Google Books
    organize.ts            ordenação (sobrenome do autor, artigos do título), agrupamento, plano de prateleiras
    image.ts               reduz fotos no navegador (leitura 1568px, miniatura 360px)
    client.ts              fetch das telas (api.*), useBooks, nome do usuário no localStorage
  components/
    Shell.tsx              cabeçalho + barra de navegação inferior
    BookForm.tsx           formulário de revisão/edição (destaca campos de baixa confiança)
    BookCard.tsx           item da lista e miniatura da capa
    NameGate.tsx           pergunta "quem está usando?" uma vez por celular
  app/
    page.tsx               Biblioteca (busca, filtros, agrupar)
    adicionar/page.tsx     fluxo câmera → IA → revisão → salvar e próximo
    revisar/page.tsx       fila de pendentes
    livro/[id]/page.tsx    detalhe/edição/confirmar/excluir
    organizar/page.tsx     plano de arrumação das prateleiras
    login/page.tsx
    api/books/...          CRUD, capa (/cover), gravação em lote de posições (/locations)
    api/extract/route.ts   recebe fotos (data URLs) e devolve a leitura da IA + possíveis duplicados
```

## Regras do projeto

- **Mobile first:** teste sempre numa largura de ~390px. Botões grandes (≥ 44px), nada de hover como única pista.
- **Banco:** para adicionar uma coluna, inclua `ALTER TABLE books ADD COLUMN IF NOT EXISTS ...` em `ensureSchema()`
  (`src/lib/db.ts`), adicione o campo em `types.ts`, em `EDITABLE`/`COLS` do `db.ts` e em `validate.ts`.
  Nunca apague colunas com dados sem combinar com os dois.
- **Imagens** ficam no banco como miniatura pequena (data URL ~25 KB). Não guarde fotos grandes.
- **Segredos** só em variáveis de ambiente (`.env.local` / Vercel). Nunca em código ou commit.
- Novas telas usam `<Shell title=...>` e as classes `campo`, `rotulo`, `btn-primario`, `btn-secundario`, `chip`
  definidas em `src/app/globals.css` (paleta: `papel`, `tinta`, `couro`).
- Antes de terminar uma tarefa rode `npm run check` (typecheck + lint + build) e corrija o que aparecer.

## Fluxo de trabalho da dupla

Uma branch por mudança, Pull Request para a `main`, o outro testa no link de pré-visualização da Vercel.
Não faça push direto na `main` se o pedido não disser isso.
