// Copia arquivos usados no navegador para a pasta public:
// - o "worker" do pdf.js (importador de PDF)
// - o schema do banco (botão "Copiar o SQL" no guia de configuração)
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/vendor", { recursive: true });
copyFileSync("node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "public/vendor/pdf.worker.min.mjs");
copyFileSync("supabase/schema.sql", "public/vendor/schema.sql");
