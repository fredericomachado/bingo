import react from '@vitejs/plugin-react'
import type { Plugin, Rolldown } from 'vite'
import { defineConfig } from 'vitest/config'

type FileSystem = Rolldown.PluginContext['fs']

/**
 * Serves the files that read a scanned card from the app's own site, under
 * `ocr/`. They come from the installed packages, so they always match the
 * version of Tesseract.js in use. The app loads them on the first scan.
 */
function readingFiles(): Plugin {
  let packages = ''
  let fs: FileSystem

  /** Gives the published name and the installed path of every reading file. */
  async function findFiles(): Promise<Map<string, string>> {
    const workerPath = `${packages}/tesseract.js/dist/worker.min.js`
    const worker = await fs.readFile(workerPath, { encoding: 'utf8' })
    // The worker picks one of these for each device, and names them in its code.
    const cores = new Set(worker.match(/tesseract-core[a-z-]*-lstm\.wasm\.js/g))
    if (cores.size === 0) throw new Error(`${workerPath} names no core files.`)
    return new Map([
      ['worker.min.js', workerPath],
      ['worker.min.js.LICENSE.txt', `${workerPath}.LICENSE.txt`],
      // Covers the core files and Tesseract.js itself; both are Apache-2.0.
      ['tesseract-core.LICENSE.txt', `${packages}/tesseract.js-core/LICENSE`],
      ...[...cores].map((name): [string, string] => [name, `${packages}/tesseract.js-core/${name}`]),
      [
        'eng.traineddata.gz',
        `${packages}/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz`,
      ],
    ])
  }

  return {
    name: 'bingo-reading-files',
    configResolved(config) {
      packages = `${config.root}/node_modules`
    },
    buildStart() {
      fs = this.fs
    },
    configureServer(server) {
      server.middlewares.use('/ocr', async (request, response, next) => {
        try {
          const name = String(request.originalUrl).split('?')[0].replace(/^.*\//, '')
          const path = (await findFiles()).get(name)
          if (!path) return next()
          response.setHeader(
            'Content-Type',
            name.endsWith('.js') ? 'text/javascript' : 'application/octet-stream',
          )
          response.end(await fs.readFile(path))
        } catch (error) {
          next(error)
        }
      })
    },
    async generateBundle() {
      try {
        for (const [name, path] of await findFiles()) {
          this.emitFile({
            type: 'asset',
            fileName: `ocr/${name}`,
            source: await fs.readFile(path),
          })
        }
      } catch (error) {
        this.error(
          `The files that read scanned cards could not be published: ${error}. Run "npm install" and build again.`,
        )
      }
    },
  }
}

export default defineConfig({
  // Relative paths, so the built files work from any folder of any static host.
  base: './',
  plugins: [react(), readingFiles()],
  build: {
    // The polyfill would add a fetch() call when the app opens. The only files the
    // app asks for by itself are the reading files, when a card is first scanned,
    // and Google's script, once the visitor has accepted being counted.
    modulePreload: false,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
