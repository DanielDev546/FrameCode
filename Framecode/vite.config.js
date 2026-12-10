import { resolve } from "node:path";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

import { electrobunViteAliases } from "./framecode-studio/.hutch/devkit/api/config/electrobun-vite";

export default defineConfig({
  plugins: [sveltekit(), tailwindcss()],

  resolve: {
    alias: electrobunViteAliases(
      resolve(__dirname, "framecode-studio/.hutch/devkit"),
    ),
  },
});
