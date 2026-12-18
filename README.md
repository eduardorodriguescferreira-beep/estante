# 📚 Estante

App (feito para o celular) para catalogar a biblioteca de casa e ajudar a arrumar a estante.

**Fluxo:** tira foto da capa → tira foto da contracapa → a IA lê título, autor, editora, ano, ISBN, idioma e gênero → você confere em segundos (campos duvidosos aparecem em amarelo) → salva e já vai para o próximo livro.

## O que o app faz

| Tela | Para quê |
|---|---|
| **Adicionar** | Câmera ou galeria, leitura automática com IA, revisão rápida, aviso de livro repetido. Dá para “salvar para revisar depois”. |
| **Biblioteca** | Busca (sem se preocupar com acentos), filtros por gênero, autor, idioma, editora, prateleira e status, e agrupamento por qualquer um deles. |
| **Revisar** | Fila de livros que ainda precisam ser conferidos. Quem confirma fica registrado. |
| **Organizar** | Escolhe a ordem (ex.: gênero → autor → título), quantos livros cabem por prateleira, e o app monta o plano de cada prateleira. Dá para ir marcando os livros conforme coloca na estante e depois gravar a prateleira/posição em cada livro. |

## Tecnologia

- **Next.js 16** (React, TypeScript) + **Tailwind CSS 4**, hospedado na **Vercel**
- **Postgres** (Neon, pela Vercel) para guardar os livros — a tabela é criada sozinha no primeiro acesso
- **Claude** (API da Anthropic) para ler as fotos
- **Google Books** (grátis, sem chave) para completar editora/ano/páginas quando a IA acha o ISBN

## Colocando no ar (uma vez só)

1. **Vercel → Add New → Project →** importe este repositório do GitHub. Pode aceitar as configurações padrão.
2. No projeto da Vercel, aba **Storage → Create Database → Neon (Postgres)** e conecte ao projeto. Isso cria a variável `DATABASE_URL` sozinho.
3. Aba **Settings → Environment Variables**, adicione:
   - `ANTHROPIC_API_KEY` — crie em <https://platform.claude.com> (Settings → API Keys).
   - `APP_PASSWORD` — uma senha que só vocês dois sabem (protege o app e os créditos da IA).
4. **Deployments → Redeploy.** Pronto: abra a URL no celular e use **“Adicionar à tela de início”** para ele virar um ícone de app.

Cada push na branch `main` publica de novo automaticamente. Cada branch/PR ganha uma URL de pré-visualização.

**Custo da IA:** cada livro lido custa por volta de US$ 0,01–0,02. Para usar outro modelo, defina `ANTHROPIC_MODEL` na Vercel.

## Rodando no seu computador

Precisa de Node 20+.

```bash
npm install
npx vercel link        # liga a pasta ao projeto da Vercel (uma vez)
npx vercel env pull .env.local   # baixa DATABASE_URL, ANTHROPIC_API_KEY etc.
npm run dev            # abre em http://localhost:3000
```

Sem a Vercel, copie `.env.example` para `.env.local` e preencha à mão (qualquer Postgres serve).
Para testar no celular na mesma rede Wi-Fi: `npm run dev -- -H 0.0.0.0` e abra `http://IP-DO-COMPUTADOR:3000`.

> ⚠️ O `.env.local` tem segredos — ele já está no `.gitignore`, nunca faça commit dele.

## Trabalhando em dupla (vibe coding)

O `CLAUDE.md` explica o projeto para o Claude Code (e o `AGENTS.md` para outras ferramentas, como Cursor/Codex). Assim qualquer um dos dois pode pedir mudanças para a própria IA.

Combinado sugerido:

1. Antes de começar: `git pull` na `main`.
2. Crie uma branch por mudança: `git checkout -b ajuste-tela-revisar`.
3. Peça a mudança ao Claude, teste com `npm run dev` e rode `npm run check` (tipos + lint + build).
4. `git push` e abra um Pull Request. A Vercel gera um link de pré-visualização — o outro testa no celular e aprova.
5. Merge na `main` = app atualizado.

Mudanças pequenas e frequentes evitam conflitos.

## Ideias para o futuro

- Leitura da **lombada** de vários livros numa foto só (cadastro em lote)
- Estimar a **largura** de cada livro pelas páginas para planejar prateleiras por centímetro
- Controle de **empréstimos** (para quem, desde quando)
- Exportar o catálogo em planilha (CSV)
- Marcar livros **lidos / quero ler**
