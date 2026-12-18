// Tipos e listas compartilhados entre o servidor e as telas.

export const GENEROS = [
  "Romance / Ficção literária",
  "Contos e crônicas",
  "Poesia",
  "Teatro",
  "Clássicos",
  "Fantasia",
  "Ficção científica",
  "Policial / Suspense",
  "Terror",
  "Infantil",
  "Juvenil",
  "Quadrinhos / HQ",
  "Biografia / Memórias",
  "História",
  "Filosofia",
  "Religião / Espiritualidade",
  "Psicologia",
  "Ciências",
  "Política / Sociologia",
  "Economia / Negócios",
  "Autoajuda",
  "Arte / Design / Fotografia",
  "Culinária",
  "Viagem",
  "Educação",
  "Direito",
  "Tecnologia",
  "Referência / Dicionários",
  "Outros",
] as const;

export const IDIOMAS = [
  "Português",
  "Inglês",
  "Espanhol",
  "Francês",
  "Italiano",
  "Alemão",
  "Outro",
] as const;

export type Status = "pendente" | "confirmado";

export type Confianca = "alta" | "media" | "baixa";

/** Um livro como guardado no banco (sem a imagem da capa). */
export interface Book {
  id: string;
  title: string;
  subtitle: string | null;
  authors: string[];
  publisher: string | null;
  year: number | null;
  isbn: string | null;
  language: string | null;
  genre: string | null;
  tags: string[];
  series: string | null;
  pages: number | null;
  synopsis: string | null;
  notes: string | null;
  shelf: string | null;
  position: number | null;
  status: Status;
  added_by: string | null;
  reviewed_by: string | null;
  has_cover: boolean;
  created_at: string;
  updated_at: string;
}

/** Campos que as telas podem enviar para criar/editar um livro. */
export interface BookInput {
  title: string;
  subtitle?: string | null;
  authors?: string[];
  publisher?: string | null;
  year?: number | null;
  isbn?: string | null;
  language?: string | null;
  genre?: string | null;
  tags?: string[];
  series?: string | null;
  pages?: number | null;
  synopsis?: string | null;
  notes?: string | null;
  shelf?: string | null;
  position?: number | null;
  status?: Status;
  added_by?: string | null;
  reviewed_by?: string | null;
  /** data URL (image/jpeg) com a miniatura da capa */
  cover_thumb?: string | null;
}

/** O que a IA devolve depois de ler as fotos. */
export interface Extraction {
  title: string;
  subtitle: string | null;
  authors: string[];
  publisher: string | null;
  year: number | null;
  isbn: string | null;
  language: string | null;
  genre: string | null;
  tags: string[];
  series: string | null;
  pages: number | null;
  synopsis: string | null;
  confidence: {
    title: Confianca;
    authors: Confianca;
    publisher: Confianca;
    genre: Confianca;
  };
  observacoes: string | null;
}

export interface ExtractResponse {
  extraction: Extraction;
  duplicates: Pick<Book, "id" | "title" | "authors" | "shelf">[];
}
