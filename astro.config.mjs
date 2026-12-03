import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://exploration-lab.github.io',
  server: {
    port: 3000,
    host: true,
  },
});
