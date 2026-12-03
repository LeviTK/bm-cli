import { executeRender, type RenderInput } from '../core/execute.ts'
import { CliError, ErrorCode } from '../protocol/errors.ts'
import type { AgentRequest, AgentResponse } from '../protocol/types.ts'
import { VERSION } from '../version.ts'

function exitCodeFromError(code: ErrorCode): number {
  switch (code) {
    case ErrorCode.E_INVALID_OPTION:
    case ErrorCode.E_UNSUPPORTED_TYPE:
      return 2
    case ErrorCode.E_PARSE_HEADER:
    case ErrorCode.E_PARSE_SYNTAX:
    case ErrorCode.E_SYNTAX_UNSUPPORTED_DIAGRAM:
    case ErrorCode.E_SYNTAX_FORBIDDEN_DIRECTIVE:
    case ErrorCode.E_SYNTAX_PROFILE_MISMATCH:
    case ErrorCode.E_TIMEOUT:
    case ErrorCode.E_LIMIT_EXCEEDED:
      return 3
    default:
      return 4
  }
}

const VALID_FORMATS = ['terminal-unicode', 'terminal-ascii', 'svg'] as const
const VALID_RENDERERS = ['auto', 'text', 'image'] as const

/** Check if renderer/format combination is valid per protocol spec */
function validateRendererFormat(renderer: string | undefined, format: string): void {
  // If renderer is explicitly set, validate the combination
  if (renderer === 'image' && !format.startsWith('image-')) {
    throw new CliError(ErrorCode.E_INVALID_OPTION, {
      message: 'Invalid renderer/format combination',
      details: 'renderer: "image" requires format: "image-kitty" or "image-inline"',
      renderer,
      format,
    })
  }
  // 'text' renderer only works with terminal formats
  if (renderer === 'text' && !format.startsWith('terminal-')) {
    throw new CliError(ErrorCode.E_INVALID_OPTION, {
      message: 'Invalid renderer/format combination',
      details: 'renderer: "text" requires terminal-* format',
      renderer,
      format,
    })
  }
}

export async function runAgentExec(args: { json?: boolean }) {
  let requestId: string | null = null

  try {
    const chunks: Buffer[] = []
    for await (const chunk of process.stdin) {
      chunks.push(Buffer.from(chunk))
    }
    const inputStr = Buffer.concat(chunks).toString('utf-8')

    if (!inputStr.trim()) {
      throw new CliError(ErrorCode.E_INVALID_OPTION, { message: 'Empty input' })
    }

    let request: AgentRequest
    try {
      request = JSON.parse(inputStr)
    } catch (e) {
      throw new CliError(ErrorCode.E_INVALID_OPTION, {
        message: 'Invalid JSON input',
        originalError: String(e),
      })
    }

    requestId = request.id ?? null

    if (!request.id) {
      throw new CliError(ErrorCode.E_INVALID_OPTION, { message: 'Missing request id' })
    }
    if (request.op !== 'render') {
      throw new CliError(ErrorCode.E_INVALID_OPTION, { message: 'Unsupported op', op: request.op })
    }
    if (!request.input?.text) {
      throw new CliError(ErrorCode.E_INVALID_OPTION, { message: 'Missing input.text' })
    }

    const format = request.output?.format
    if (!format) {
      throw new CliError(ErrorCode.E_INVALID_OPTION, { message: 'Missing output.format' })
    }
    if (!(VALID_FORMATS as readonly string[]).includes(format)) {
      throw new CliError(ErrorCode.E_UNSUPPORTED_TYPE, { format })
    }

    // Validate renderer parameter
    const renderer = request.options?.renderer
    if (renderer !== undefined && !(VALID_RENDERERS as readonly string[]).includes(renderer)) {
      throw new CliError(ErrorCode.E_INVALID_OPTION, {
        message: 'Invalid renderer value',
        renderer,
        validValues: VALID_RENDERERS,
      })
    }

    // Validate renderer/format combination
    validateRendererFormat(renderer, format)

    const renderInput: RenderInput = {
      text: request.input.text,
      format: format as RenderInput['format'],
      renderer: request.options?.renderer,
      theme: request.options?.theme,
      font: request.options?.font,
    }

    const result = await executeRender(renderInput)

    const response: AgentResponse = {
      id: request.id,
      ok: true,
      data: result.data,
      error: null,
      meta: {
        durationMs: result.meta.durationMs || 0,
        engine: 'beautiful-mermaid',
        version: result.meta.version || VERSION,
        renderMeta: result.meta.renderMeta,
        trace: result.meta.trace,
      },
    }

    process.stdout.write(JSON.stringify(response) + '\n')
    process.exit(0)
  } catch (err) {
    let cliError: CliError
    if (err instanceof CliError) {
      cliError = err
    } else {
      cliError = new CliError(ErrorCode.E_INTERNAL, { message: String(err) })
    }

    const errorResponse: AgentResponse = {
      id: requestId ?? 'unknown',
      ok: false,
      data: null,
      error: cliError.toAgentError(),
      meta: {
        durationMs: 0,
        engine: 'beautiful-mermaid',
        version: VERSION,
      },
    }

    process.stdout.write(JSON.stringify(errorResponse) + '\n')
    process.exit(exitCodeFromError(cliError.code))
  }
}
