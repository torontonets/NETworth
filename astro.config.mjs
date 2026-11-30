// @ts-check
import { defineConfig } from 'astro/config';

// Site address. While NET Worth is on GitHub Pages without its own domain,
// pages live under /NETworth. When a custom domain is added (see
// docs/02-architecture.md), set `site` to the domain and remove `base`.
export default defineConfig({
  site: 'https://torontonets.github.io',
  base: '/NETworth',
});
