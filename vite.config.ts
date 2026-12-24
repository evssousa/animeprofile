import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), reactRouter()],
  build: {
    rolldownOptions: {
      output: {
        // cada ícone virava um arquivo (97); juntos, a página pede dezenas de arquivos a menos no celular
        codeSplitting: { groups: [{ name: "icones", test: /node_modules[\\/]lucide-react/ }] },
      },
    },
  },
  resolve: {
    tsconfigPaths: true,
  },
});
