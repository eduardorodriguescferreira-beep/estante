// Senha única compartilhada (APP_PASSWORD) para que só vocês usem o app.
// O cookie guarda um hash da senha, nunca a senha em si.
// Funciona tanto no proxy quanto nas rotas (usa Web Crypto).

export const AUTH_COOKIE = "estante_auth";

export async function passwordToken(password: string) {
  const bytes = new TextEncoder().encode(`estante:${password}`);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function isValidToken(token: string | undefined) {
  const password = process.env.APP_PASSWORD;
  if (!password) return true; // sem senha configurada = app aberto (bom para desenvolvimento local)
  if (!token) return false;
  return token === (await passwordToken(password));
}
