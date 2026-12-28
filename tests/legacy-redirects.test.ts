import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import { test } from "node:test"

const root = new URL("../", import.meta.url)
const read = (path: string) => readFile(new URL(path, root), "utf8")

test("legacy treatment URLs redirect permanently to pages in the seeded catalog", async () => {
  const catalog = (await Promise.all([
    read("server/db/migrations/006_2026-10-23_seed_treatment_catalog.sql"),
    read("server/db/migrations/012_2026-11-06_hyperhidrosis_catalog.sql"),
  ])).join("\n")
  const pages = (await readdir(new URL("pages/treatments/", root))).filter((file) => file !== "index.vue")
  const redirects: Record<string, string> = {}

  for (const page of pages) {
    const source = await read(`pages/treatments/${page}`)
    const target = source.match(/navigateTo\("([^"]+)", \{ redirectCode: 301 \}\)/)?.[1]
    assert.ok(target, `${page} must redirect permanently`)
    for (const slug of target.split("/").filter(Boolean)) {
      assert.ok(catalog.includes(`'${slug}'`), `${page} redirects to an unknown page: ${target}`)
    }
    redirects[page] = target
  }

  assert.deepEqual(redirects, {
    "botox.vue": "/botox",
    "hyperhidrosis.vue": "/hyperhidrosis",
    "morpheus.vue": "/technology/morpheus8",
  })
})
