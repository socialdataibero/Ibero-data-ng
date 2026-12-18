import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

// Pruebas en Node, sin navegador: lógica pura (`*.spec.ts`) y componentes dibujados a HTML con
// `react-dom/server` (`*.spec.tsx`). No hay jsdom: nada de clics ni de layout.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    // `sectei-library` llega por `npm link` y su carpeta trae su propio React: una sola copia.
    dedupe: ['react', 'react-dom'],
  },
  test: {
    include: ['src/**/*.spec.{ts,tsx}'],
    environment: 'node',
    // El CSS se cambia por un módulo vacío, salvo el que leen las pruebas: el de la librería, los
    // tokens de la app y los colores de los badges (contraste en claro y oscuro).
    css: { include: [/sectei-styles\.css/, /src\/styles\.css/, /status-badge\.css/] },
    server: { deps: { inline: ['sectei-library'] } },
  },
});
