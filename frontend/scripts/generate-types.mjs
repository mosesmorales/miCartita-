// Writes the TypeScript types of the API, the letters and the themes from the files in contracts/.
import { readFile, writeFile } from 'node:fs/promises'
import { compile } from 'json-schema-to-typescript'
import openapiTS, { astToString } from 'openapi-typescript'

const contracts = new URL('../../contracts/', import.meta.url)
const shared = new URL('../src/shared/', import.meta.url)
const banner = '// Generated from contracts/ by scripts/sync-contracts.sh. Do not edit it by hand.\n'

const api = await openapiTS(new URL('openapi.json', contracts))
await writeFile(new URL('api/schema.generated.ts', shared), `${banner}\n${astToString(api)}`)

for (const name of ['letter', 'theme']) {
  const schema = JSON.parse(await readFile(new URL(`${name}.schema.json`, contracts), 'utf8'))
  const types = await compile(schema, name, {
    bannerComment: banner,
    style: { semi: false, singleQuote: true, printWidth: 100 },
  })
  await writeFile(new URL(`contracts/${name}.generated.ts`, shared), types)
}
