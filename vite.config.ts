import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import {transform as lightningTransform} from 'lightningcss';
import path from 'path';
import postcss from 'postcss';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Ensure Android 11 TV Stick WebViews (Chrome 83+) can parse all emitted CSS
      // by unwrapping @layer blocks and down-leveling oklch/modern syntax.
      {
        name: 'android11-webview-compat',
        apply: 'build',
        generateBundle(_options, bundle) {
          for (const item of Object.values(bundle)) {
            if (
              item.type === 'asset' &&
              item.fileName.endsWith('.css') &&
              typeof item.source === 'string'
            ) {
              const root = postcss.parse(item.source);
              root.walkAtRules('layer', (atRule) => {
                if (atRule.nodes && atRule.nodes.length > 0) {
                  atRule.replaceWith(atRule.nodes);
                } else {
                  atRule.remove();
                }
              });
              const unwrapped = root.toString();
              const transformed = lightningTransform({
                filename: item.fileName,
                code: Buffer.from(unwrapped, 'utf8'),
                minify: true,
                targets: {chrome: 61 << 16},
              });
              item.source = Buffer.from(transformed.code).toString('utf8');
            }
          }
        },
        transformIndexHtml(html) {
          return html.replace(/ crossorigin(?=[\s>])/g, '');
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      target: 'chrome67',
      cssTarget: 'chrome67',
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
