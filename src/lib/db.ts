import "server-only";
import postgres from "postgres";
import type { Book, BookInput } from "./types";

// Conexão com o Postgres (Neon pela Vercel, ou qualquer Postgres local).
// A variável DATABASE_URL é criada automaticamente quando você conecta
// o Neon ao projeto na Vercel.

const globalForDb = globalThis as unknown as { sql?: postgres.Sql; schemaReady?: Promise<void> };

function getSql() {
  if (!globalForDb.sql) {
    const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
    if (!url) {
      throw new Error("DATABASE_URL não configurada. Veja o README (seção Banco de dados).");
    }
    globalForDb.sql = postgres(url, {
      max: 3,
      idle_timeout: 20,
      // O pooler do Neon (pgbouncer) não aceita prepared statements.
      prepare: false,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? false : "require",
    });
  }
  return globalForDb.sql;
}

/** Cria a tabela na primeira vez. Seguro de rodar várias vezes. */
async function ensureSchema() {
  if (!globalForDb.schemaReady) {
    const sql = getSql();
    globalForDb.schemaReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS books (
          id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          title       text NOT NULL,
          subtitle    text,
          authors     text[] NOT NULL DEFAULT '{}',
          publisher   text,
          year        integer,
          isbn        text,
          language    text,
          genre       text,
          tags        text[] NOT NULL DEFAULT '{}',
          series      text,
          pages       integer,
          synopsis    text,
          notes       text,
          shelf       text,
          position    integer,
          status      text NOT NULL DEFAULT 'pendente',
          added_by    text,
          reviewed_by text,
          cover_thumb text,
          created_at  timestamptz NOT NULL DEFAULT now(),
          updated_at  timestamptz NOT NULL DEFAULT now()
        )`;
      await sql`CREATE INDEX IF NOT EXISTS books_isbn_idx ON books (isbn)`;
    })().catch((err) => {
      globalForDb.schemaReady = undefined;
      throw err;
    });
  }
  return globalForDb.schemaReady;
}

export async function db() {
  await ensureSchema();
  return getSql();
}

// Colunas devolvidas nas listagens (sem a imagem, que é pesada).
const COLS = `id, title, subtitle, authors, publisher, year, isbn, language, genre, tags,
  series, pages, synopsis, notes, shelf, position, status, added_by, reviewed_by,
  (cover_thumb IS NOT NULL) AS has_cover, created_at, updated_at`;

export async function listBooks(): Promise<Book[]> {
  const sql = await db();
  return (await sql.unsafe(`SELECT ${COLS} FROM books ORDER BY created_at DESC`)) as unknown as Book[];
}

export async function getBook(id: string): Promise<Book | null> {
  const sql = await db();
  const rows = await sql.unsafe(`SELECT ${COLS} FROM books WHERE id = $1`, [id]);
  return (rows[0] as unknown as Book) ?? null;
}

export async function getCover(id: string): Promise<{ cover: string | null; updated_at: string } | null> {
  const sql = await db();
  const rows = await sql`SELECT cover_thumb AS cover, updated_at FROM books WHERE id = ${id}`;
  return (rows[0] as unknown as { cover: string | null; updated_at: string }) ?? null;
}

const EDITABLE: (keyof BookInput)[] = [
  "title", "subtitle", "authors", "publisher", "year", "isbn", "language", "genre", "tags",
  "series", "pages", "synopsis", "notes", "shelf", "position", "status", "added_by",
  "reviewed_by", "cover_thumb",
];

function pickEditable(input: Partial<BookInput>) {
  const out: Record<string, unknown> = {};
  for (const key of EDITABLE) {
    if (key in input && input[key] !== undefined) out[key] = input[key];
  }
  return out;
}

export async function createBook(input: BookInput): Promise<Book> {
  const sql = await db();
  const data = pickEditable(input);
  const rows = await sql`INSERT INTO books ${sql(data)} RETURNING id`;
  return (await getBook(rows[0].id as string))!;
}

export async function updateBook(id: string, input: Partial<BookInput>): Promise<Book | null> {
  const sql = await db();
  const data = pickEditable(input);
  if (Object.keys(data).length > 0) {
    await sql`UPDATE books SET ${sql(data)}, updated_at = now() WHERE id = ${id}`;
  }
  return getBook(id);
}

export async function deleteBook(id: string) {
  const sql = await db();
  await sql`DELETE FROM books WHERE id = ${id}`;
}

/** Grava prateleira/posição de vários livros de uma vez (tela Organizar). */
export async function setLocations(items: { id: string; shelf: string | null; position: number | null }[]) {
  const sql = await db();
  await sql.begin(async (tx) => {
    for (const it of items) {
      await tx`UPDATE books SET shelf = ${it.shelf}, position = ${it.position}, updated_at = now() WHERE id = ${it.id}`;
    }
  });
}

/** Procura livros que parecem ser o mesmo (mesmo ISBN ou mesmo título). */
export async function findDuplicates(isbn: string | null, title: string) {
  const sql = await db();
  const cleanIsbn = isbn ? isbn.replace(/[^0-9Xx]/g, "") : "";
  const rows = await sql`
    SELECT id, title, authors, shelf FROM books
    WHERE (${cleanIsbn} <> '' AND regexp_replace(coalesce(isbn, ''), '[^0-9Xx]', '', 'g') = ${cleanIsbn})
       OR lower(trim(title)) = lower(trim(${title}))
    LIMIT 5`;
  return rows as unknown as Pick<Book, "id" | "title" | "authors" | "shelf">[];
}
