import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const repoRoot = fileURLToPath(new URL("../", import.meta.url))

const runServer = (preload?: string) =>
  new Promise<{ code: number | null; stdout: string; stderr: string }>((resolve, reject) => {
    const args = ["--import", "tsx"]
    if (preload) {
      args.push("--import", `data:text/javascript,${encodeURIComponent(preload)}`)
    }

    const child = spawn(process.execPath, [...args, "./server/mcp/index.ts"], {
      cwd: repoRoot,
      timeout: 30_000,
    })
    let stdout = ""
    let stderr = ""
    child.stdout.on("data", (chunk) => {
      stdout += chunk
    })
    child.stderr.on("data", (chunk) => {
      stderr += chunk
    })
    child.on("error", reject)
    child.on("close", (code) => resolve({ code, stdout, stderr }))
    // With no client input the server logs its startup and exits.
    child.stdin.end()
  })

test("MCP server keeps stdout free for the protocol and logs startup to stderr", async () => {
  const { stdout, stderr } = await runServer()

  assert.equal(stdout, "")
  assert.match(stderr, /chen-mcp.*mcp_server_started/)
})

test("MCP server reports the original error when startup fails", async () => {
  const { code, stdout, stderr } = await runServer(
    "process.stdin.on = () => { throw new Error('stdin unavailable') }",
  )

  assert.equal(code, 1)
  assert.equal(stdout, "")
  assert.match(stderr, /mcp_server_fatal/)
  assert.match(stderr, /stdin unavailable/)
})
