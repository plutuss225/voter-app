import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const projectRoot = process.cwd()

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'next/server') {
      return nextResolve('next/server.js', context)
    }

    if (specifier.startsWith('@/')) {
      const targetPath = path.resolve(projectRoot, `${specifier.slice(2)}.ts`)
      return nextResolve(pathToFileURL(targetPath).href, context)
    }

    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      !path.extname(specifier) &&
      context.parentURL?.startsWith('file:')
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL))
      const candidateTs = path.resolve(parentDir, `${specifier}.ts`)
      if (existsSync(candidateTs)) {
        return nextResolve(pathToFileURL(candidateTs).href, context)
      }
    }

    return nextResolve(specifier, context)
  },
})
