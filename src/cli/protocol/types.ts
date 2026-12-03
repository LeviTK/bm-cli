export interface AgentRequest {
  id: string
  schemaVersion?: string
  op: 'render'
  input: {
    text: string
  }
  output: {
    format: 'terminal-unicode' | 'terminal-ascii' | 'svg'
  }
  options?: {
    renderer?: 'auto' | 'text' | 'image'
    theme?: string
    charset?: 'unicode' | 'ascii'
    font?: string
    syntaxProfile?: string
    syntaxMode?: 'strict' | 'compat' | 'recover'
  }
  limits?: {
    timeoutMs?: number
    maxInputBytes?: number
    maxOutputBytes?: number
  }
  locale?: string
}

export interface AgentResponse<T = unknown> {
  id: string
  ok: boolean
  data: T | null
  error: AgentError | null
  meta: AgentResponseMeta
}

export interface AgentSuccessData {
  format: 'terminal-unicode' | 'terminal-ascii' | 'svg'
  content: string
  warnings: string[]
}

export interface AgentError {
  code: string
  category: 'syntax' | 'validation' | 'runtime' | 'internal'
  retryable: boolean
  messageZh: string
  messageEn: string
  details?: Record<string, unknown>
  range?: {
    line: number
    col: number
  } | null
  suggestedAction?: string
}

export interface AgentResponseMeta {
  durationMs: number
  engine: 'beautiful-mermaid'
  version: string
  renderMeta?: {
    requestedRenderer: string
    actualRenderer: string
    fallbackReason?: string | null
  }
  trace?: {
    parseMs?: number
    layoutMs?: number
    renderMs?: number
    serializeMs?: number
  }
}

export interface CapabilitiesResponse {
  schemaVersion: string
  engine: {
    name: 'beautiful-mermaid'
    version: string
  }
  diagrams: string[]
  formats: string[]
  themes: string[]
  limits: {
    defaultTimeoutMs: number
    maxInputBytes: number
  }
  renderModes: string[]
  syntaxProfiles: string[]
  defaultSyntaxProfile: string
}
