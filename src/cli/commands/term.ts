import { executeRender, type RenderInput } from '../core/execute.ts'
import { CliError, ErrorCode } from '../protocol/errors.ts'

const VALID_RENDERERS = ['auto', 'text', 'image'] as const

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

export async function runTerm(args: { renderer?: string }) {
  const chunks: Buffer[] = []
  
  try {
    // Read stdin (pipe or heredoc)
    for await (const chunk of process.stdin) {
      chunks.push(Buffer.from(chunk))
    }
    const buffer = Buffer.concat(chunks)
    const inputStr = buffer.toString('utf-8')
    
    if (!inputStr.trim()) {
        // Just silent exit or help? Spec says "echo ... | bm term"
        // If empty, maybe show help or nothing. 
        // Let's throw error for now to be explicit.
        throw new CliError(ErrorCode.E_INVALID_OPTION, { message: 'Empty input' })
    }

    // Defaults for term:
    // format: terminal-unicode (unless renderer=image, then we need to handle that path in executeRender or here)
    // renderer: auto (passed to executeRender)
    
    // Validate renderer parameter
    const renderer = args.renderer || 'auto'
    if (!(VALID_RENDERERS as readonly string[]).includes(renderer)) {
      throw new CliError(ErrorCode.E_INVALID_OPTION, {
        message: `Invalid renderer: "${renderer}". Valid values: ${VALID_RENDERERS.join(', ')}`,
        renderer,
        validValues: VALID_RENDERERS,
      })
    }

    // For Batch 1, only 'text' renderer is actually implemented
    // 'image' requires image-kitty support (Batch 9)
    if (renderer === 'image') {
      throw new CliError(ErrorCode.E_INVALID_OPTION, {
        message: 'renderer "image" not yet implemented (Batch 9)',
        renderer,
      })
    }

    let format: RenderInput['format'] = 'terminal-unicode'

    const renderInput: RenderInput = {
      text: inputStr,
      format: format,
      renderer: renderer as RenderInput['renderer'],
    }

    const result = await executeRender(renderInput)
    
    // Output directly to stdout (raw string)
    process.stdout.write(result.data.content + '\n')

  } catch (err) {
    if (err instanceof CliError) {
      console.error(`Error: ${err.message}`)
      if (err.details) {
        console.error(JSON.stringify(err.details, null, 2))
      }
      process.exit(exitCodeFromError(err.code))
    } else {
      console.error('Unexpected error:', err)
      process.exit(4)
    }
  }
}
