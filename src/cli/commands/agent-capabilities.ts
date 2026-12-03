import { THEMES } from '../../index.ts'
import type { AgentResponse, CapabilitiesResponse } from '../protocol/types.ts'
import { VERSION } from '../version.ts'

const CAPABILITIES: CapabilitiesResponse = {
  schemaVersion: '1.1',
  engine: {
    name: 'beautiful-mermaid',
    version: VERSION,
  },
  diagrams: [
    'flowchart',
    'sequence',
    'class',
    'state',
    'er',
  ],
  formats: [
    'terminal-unicode',
    'terminal-ascii',
    'svg',
  ],
  themes: Object.keys(THEMES),
  limits: {
    defaultTimeoutMs: 10000,
    maxInputBytes: 1024 * 1024,
  },
  renderModes: [
    'unicode',
    'ascii',
  ],
  syntaxProfiles: [
    'normalized-v2',
  ],
  defaultSyntaxProfile: 'normalized-v2',
}

export async function runAgentCapabilities(_args: { json?: boolean }) {
  const response: AgentResponse<CapabilitiesResponse> = {
    id: 'capabilities',
    ok: true,
    data: CAPABILITIES,
    error: null,
    meta: {
      durationMs: 0,
      engine: 'beautiful-mermaid',
      version: VERSION,
    },
  }
  process.stdout.write(JSON.stringify(response) + '\n')
}
