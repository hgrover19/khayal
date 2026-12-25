import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { APP_NAME, APP_TAGLINE } from './app.config.ts'

// `--mode preview` builds one self-contained page filled with sample data, for showing the design.
export default defineConfig(({ mode }) => {
  const isPreview = mode === 'preview'
  return {
    // Only these reach the browser. Secret keys never start this way.
    envPrefix: ['VITE_', 'NEXT_PUBLIC_SUPABASE_'],
    plugins: [
      react(),
      tailwindcss(),
      { name: 'app-name', transformIndexHtml: (html: string) => html.replaceAll('%APP_NAME%', APP_NAME) },
      isPreview && { name: 'preview-head', transformIndexHtml: (html: string) => html.replace(/\s*<link rel="(icon|apple-touch-icon)"[^>]*>/g, '').replace('</title>', `</title>\n    <meta name="claude:search" content="A gentle daily health tracker for a vegetarian Indian kitchen. Tap foods to fill a protein ring, slide a glass of water, note sleep, and follow short treadmill and Pilates sessions with animated drawings. Marigold, green and cream, with a garland of flowers for the week.">`) },
      isPreview
        ? viteSingleFile()
        : VitePWA({
            registerType: 'autoUpdate',
            manifest: {
              name: APP_NAME,
              short_name: APP_NAME,
              description: APP_TAGLINE,
              display: 'standalone',
              start_url: '/',
              background_color: '#fff5df',
              theme_color: '#fff5df',
              icons: [
                { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
                { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
                { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
              ],
            },
            workbox: { globPatterns: ['**/*.{js,css,html,png,svg,woff2}'] },
          }),
    ],
    build: isPreview ? { outDir: 'dist-preview', copyPublicDir: false } : {},
    test: { include: ['tests/unit/**/*.test.ts'] },
  }
})
