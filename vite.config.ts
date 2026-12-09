import { defineConfig, type Plugin, type PreviewServer, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { EXPERIENCES } from './src/experiences/types';

// Print a directly accessible URL for each experience after Vite starts.
function experienceUrls(): Plugin {
  function attach(server: ViteDevServer | PreviewServer) {
    const printUrls = server.printUrls.bind(server);
    server.printUrls = () => {
      printUrls();
      const base = server.resolvedUrls?.local[0];
      if (!base) return;
      server.config.logger.info('\n  Santa Christmas Exhibition — 8 independent experiences\n');
      for (const { schemeNumber, title, id } of EXPERIENCES) {
        const url = `${base.replace(/\/$/, '')}/#/${id}`;
        server.config.logger.info(`  ➜  ${schemeNumber}  ${title.padEnd(30)} ${url}`);
      }
      server.config.logger.info('');
    };
  }
  return { name: 'santa-experience-urls', configureServer: attach, configurePreviewServer: attach };
}

export default defineConfig({
  plugins: [react(), experienceUrls()],
  server: {
    port: 5173,
    host: true,
  },
});
