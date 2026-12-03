import { parseArgs } from 'node:util'
import { runAgentCapabilities } from './commands/agent-capabilities.ts'
import { runAgentExec } from './commands/agent-exec.ts'
import { runTerm } from './commands/term.ts'

async function main() {
  const args = process.argv.slice(2)

  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    showHelp()
    return
  }

  const cmd = args[0]

  if (cmd === 'agent') {
    const subCmd = args[1]

    if (subCmd === 'capabilities') {
      try {
        const parsed = parseArgs({ args: args.slice(2), options: { json: { type: 'boolean' } }, strict: true })
        await runAgentCapabilities(parsed.values as { json?: boolean })
      } catch (e: any) {
        console.error(`Error: ${e.message}`)
        process.exit(2)
      }
      return
    }

    if (subCmd === 'exec') {
      try {
        const parsed = parseArgs({ args: args.slice(2), options: { json: { type: 'boolean' } }, strict: true })
        await runAgentExec(parsed.values as { json?: boolean })
      } catch (e: any) {
        console.error(`Error: ${e.message}`)
        process.exit(2)
      }
      return
    }

    console.error('Unknown agent command. Available: capabilities, exec')
    process.exit(2)
  }

  if (cmd === 'term') {
    try {
      const parsed = parseArgs({ args: args.slice(1), options: { renderer: { type: 'string' } }, strict: true })
      await runTerm(parsed.values as { renderer?: string })
    } catch (e: any) {
      console.error(`Error: ${e.message}`)
      process.exit(2)
    }
    return
  }

  console.error(`Unknown command: ${cmd}`)
  showHelp()
  process.exit(2)
}

function showHelp() {
  console.log(`
bm-cli - Agent-First Mermaid CLI

Usage:
  bm agent capabilities [--json]   Show agent capabilities
  bm agent exec [--json]           Execute render request (stdin JSON -> stdout JSON)
  bm term [--renderer <type>]      Render input from stdin directly to terminal

Examples:
  echo 'graph LR; A-->B' | bm term
  echo '{"id":"r1","op":"render","input":{"text":"graph LR; A-->B"},"output":{"format":"terminal-unicode"}}' | bm agent exec --json
  bm agent capabilities --json
`)
}

main().catch(err => {
  console.error('Fatal error:', err)
  process.exit(4)
})
