// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { expect, it } from 'vitest'

// A wrong pattern in eslint.config.js would switch the module rules off without a word.
const eslint = new ESLint({ cwd: fileURLToPath(new URL('..', import.meta.url)) })

async function breaksTheRules(file: string, imported: string): Promise<boolean> {
  const [result] = await eslint.lintText(`import '${imported}'\n`, { filePath: file })
  return result!.messages.some((message) => message.ruleId === 'boundaries/dependencies')
}

it.each([
  ['a feature', 'src/features/editor/index.ts', '@/features/reader'],
  ['a feature', 'src/features/editor/index.ts', '@/shared/themes'],
  ['the app', 'src/app/router.ts', '@/features/reader'],
  ['a feature with its own files', 'src/features/reader/index.ts', './LetterPage.vue'],
])('lets %s use what is public: %s → %s', async (_, file, imported) => {
  expect(await breaksTheRules(file, imported)).toBe(false)
})

it.each([
  ['inside another feature', 'src/features/editor/index.ts', '@/features/reader/LetterPage.vue'],
  ['inside it by a relative path', 'src/features/editor/index.ts', '../reader/LetterPage.vue'],
  ['inside a feature from the app', 'src/app/router.ts', '@/features/reader/LetterPage.vue'],
  ['the app from a feature', 'src/features/editor/index.ts', '@/app/router'],
  ['a feature from shared', 'src/shared/themes/index.ts', '@/features/reader'],
])('stops an import %s: %s → %s', async (_, file, imported) => {
  expect(await breaksTheRules(file, imported)).toBe(true)
})
