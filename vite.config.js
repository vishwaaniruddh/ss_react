import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'

function nonBlockingCssPlugin() {
  return {
    name: 'non-blocking-css',
    transformIndexHtml(html) {
      return html.replace(
        /<link rel="stylesheet" crossorigin href="(\/assets\/index-[^"]+\.css)">/,
        '<link rel="preload" href="$1" as="style" onload="this.onload=null;this.rel=\'stylesheet\'">\n    <noscript><link rel="stylesheet" href="$1"></noscript>'
      )
    },
  }
}

export default defineConfig({
  base: '/',
  plugins: [
    react(),
    tailwindcss(),
    nonBlockingCssPlugin(),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules')) {
            if (
              id.includes('react') ||
              id.includes('react-dom') ||
              id.includes('react-router-dom') ||
              id.includes('react-helmet-async') ||
              id.includes('zustand')
            ) {
              return 'vendor-react'
            }
            if (id.includes('swiper')) {
              return 'vendor-swiper'
            }
            if (id.includes('lenis')) {
              return 'vendor-lenis'
            }
            if (id.includes('framer-motion')) {
              return 'vendor-animation'
            }
            if (id.includes('gsap') || id.includes('@gsap')) {
              return 'vendor-gsap'
            }
            if (id.includes('three') || id.includes('@react-three')) {
              return 'vendor-three'
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons'
            }
            return 'vendor-misc'
          }
        },
      },
    },
    cssCodeSplit: true,
    sourcemap: false,
    modulePreload: {
      polyfill: false,
      resolveDependencies(filename, deps, { hostType }) {
        if (hostType === 'html') {
          return deps.filter(
            (dep) =>
              !dep.includes('vendor-animation') &&
              !dep.includes('vendor-lenis') &&
              !dep.includes('vendor-swiper') &&
              !dep.includes('BridalShowcase') &&
              !dep.includes('MarqueeSection') &&
              !dep.includes('SearchOverlay') &&
              !dep.includes('Button')
          )
        }
        return deps
      },
    },
  },
  server: {
    port: 5174,
    host: true,
    // Dev-time proxy to bypass CORS on the legacy PHP API.
    //
    // The browser sees a same-origin request to `/api/v1/...`, Vite then
    // forwards it server-side to https://srishringarr.com/API/v1/... where
    // CORS isn't enforced. Production should hit the API directly via
    // VITE_API_BASE_URL (or share the origin) — see src/utils/api.js.
    proxy: {
      '/API/v1': {
        target: 'http://127.0.0.1/ss',
        changeOrigin: true,
        secure: false,
      },
      // Fallback to live server if local isn't available
      // Uncomment below and comment above to use live server:
      // '/API/v1': {
      //   target: 'https://srishringarr.com',
      //   changeOrigin: true,
      //   secure: true,
      // },
    },
  },
})
