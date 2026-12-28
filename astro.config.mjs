import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://jsancheznicolas.github.io",
  vite: { plugins: [tailwindcss()] },
});
