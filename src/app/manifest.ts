import type { MetadataRoute } from "next";

// Permite "Adicionar à tela de início" no celular e abrir como um app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Estante — biblioteca de casa",
    short_name: "Estante",
    start_url: "/",
    display: "standalone",
    background_color: "#faf7f2",
    theme_color: "#faf7f2",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
