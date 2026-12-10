import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Local Vite dev-server middleware forwarding /api/chat to api/chat.ts
 * so server environment keys remain strictly out of browser bundles.
 */
function localChatProxyPlugin(): Plugin {
  return {
    name: 'local-chat-proxy',
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        const env = loadEnv(server.config.mode, process.cwd(), '');
        process.env.GEMINI_API_KEY =
          process.env.GEMINI_API_KEY || env.GEMINI_API_KEY || '';
        process.env.OPENAI_API_KEY =
          process.env.OPENAI_API_KEY || env.OPENAI_API_KEY || '';

        const resAdapter = {
          status(code: number) {
            res.statusCode = code;
            return this;
          },
          setHeader(name: string, value: string) {
            res.setHeader(name, value);
          },
          write(chunk: string) {
            return res.write(chunk);
          },
          end(data?: string) {
            res.end(data);
          },
          json(payload: unknown) {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(payload));
          },
        };

        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(chunk));
        req.on('end', async () => {
          try {
            const body = JSON.parse(
              Buffer.concat(chunks).toString('utf8') || '{}'
            ) as unknown;
            const { default: handler } = await import('./api/chat.ts');
            await handler({ method: req.method, headers: req.headers, body }, resAdapter);
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                error: err instanceof Error ? err.message : 'Local proxy error',
              })
            );
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localChatProxyPlugin()],
});
