import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Aplicação totalmente dinâmica (todas as páginas dependem da sessão por
  // cookies): sem pré-renderização estática.
  poweredByHeader: false,
  // Opcional: acessa o Supabase pela mesma origem do site (NEXT_PUBLIC_SUPABASE_URL
  // relativo + SUPABASE_PROXY_TARGET). Sem essas variáveis, nada muda.
  rewrites: async () =>
    process.env.SUPABASE_PROXY_TARGET
      ? [{ source: "/supabase/:path*", destination: `${process.env.SUPABASE_PROXY_TARGET.replace(/\/$/, "")}/:path*` }]
      : [],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
