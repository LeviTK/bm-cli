import {
    renderMermaid,
    THEMES,
    type RenderOptions,
    // Import internals from root for SVG tracing and themes
} from '../../index.ts'

import {
    type AsciiRenderOptions,
    // Import internals for granular tracing
    parseMermaid,
    convertToAsciiGraph,
    createMapping,
    drawGraph,
    canvasToString,
    flipCanvasVertically,
    detectDiagramType,
    renderSequenceAscii,
    renderClassAscii,
    renderErAscii
} from '../../ascii/index.ts'
import type { AsciiConfig } from '../../ascii/types.ts'
import { CliError, ErrorCode } from '../protocol/errors.ts'
import type { AgentSuccessData, AgentResponseMeta } from '../protocol/types.ts'
import { VERSION } from '../version.ts'

export interface RenderInput {
  text: string
  format: 'terminal-unicode' | 'terminal-ascii' | 'svg'
  renderer?: 'auto' | 'text' | 'image'
  theme?: string
  font?: string
  // Future: charset, syntaxMode, etc.
}

export interface RenderResult {
  data: AgentSuccessData
  meta: Partial<AgentResponseMeta>
}



export async function executeRender(input: RenderInput): Promise<RenderResult> {
  const startTime = performance.now()
  let parseTime = 0
  let layoutTime = 0
  let renderTime = 0
  let serializeTime = 0

  const meta: Partial<AgentResponseMeta> = {
    engine: 'beautiful-mermaid',
    version: VERSION,
    renderMeta: {
      requestedRenderer: input.renderer || 'text',
      actualRenderer: 'text', // 暂定默认 text，后续 image-kitty 支持时更新
      fallbackReason: null,
    },
    trace: {
        parseMs: 0,
        layoutMs: 0,
        renderMs: 0,
        serializeMs: 0
    }, 
  }

  try {
    let content: string
    const warnings: string[] = []

    if (input.format === 'svg') {
      meta.renderMeta!.actualRenderer = 'svg'
      
      const themeColors = input.theme && THEMES[input.theme] ? THEMES[input.theme] : undefined
      const options: RenderOptions = {
        font: input.font,
        ...themeColors, // Spread theme colors if available
      }
      
      const t0 = performance.now()
      content = await renderMermaid(input.text, options)
      renderTime = performance.now() - t0
      
    } else {
      // Terminal rendering (unicode or ascii)
      meta.renderMeta!.actualRenderer = input.format

      // Unroll renderMermaidAscii to measure steps
      const tStart = performance.now()
      
      const config: AsciiConfig = {
        useAscii: input.format === 'terminal-ascii',
        paddingX: 5,
        paddingY: 5,
        boxBorderPadding: 1,
        graphDirection: 'TD',
      }

      const diagramType = detectDiagramType(input.text)
      
      if (diagramType === 'flowchart') {
          // Flowchart / State Diagram pipeline
          
          // 1. Parse
          const t1 = performance.now()
          const parsed = parseMermaid(input.text)
          parseTime = performance.now() - t1

          // Adjust config based on parsed direction
          if (parsed.direction === 'LR' || parsed.direction === 'RL') {
            config.graphDirection = 'LR'
          } else {
            config.graphDirection = 'TD'
          }

          // 2. Layout (Convert + Mapping)
          const t2 = performance.now()
          const graph = convertToAsciiGraph(parsed, config)
          createMapping(graph)
          layoutTime = performance.now() - t2

          // 3. Render (Draw)
          const t3 = performance.now()
          drawGraph(graph)
          if (parsed.direction === 'BT') {
            flipCanvasVertically(graph.canvas)
          }
          renderTime = performance.now() - t3

          // 4. Serialize
          const t4 = performance.now()
          content = canvasToString(graph.canvas)
          serializeTime = performance.now() - t4
          
      } else {
          // Other diagram types (Sequence, Class, ER) - monolithic renderers for now
          // TODO: Unroll these as well when they expose granular steps
          const tOther = performance.now()
          if (diagramType === 'sequence') {
             content = renderSequenceAscii(input.text, config)
          } else if (diagramType === 'class') {
             content = renderClassAscii(input.text, config)
          } else {
             content = renderErAscii(input.text, config)
          }
          // Attribute all time to render for monolithic renderers
          renderTime = performance.now() - tOther
      }
    }

    const totalDurationMs = Math.round(performance.now() - startTime)
    
    // Populate trace with available data
    if (meta.trace) {
        meta.trace.parseMs = Math.round(parseTime)
        meta.trace.layoutMs = Math.round(layoutTime)
        meta.trace.renderMs = Math.round(renderTime)
        meta.trace.serializeMs = Math.round(serializeTime)
    }

    return {
      data: {
        format: input.format,
        content,
        warnings,
      },
      meta: {
        ...meta,
        durationMs: totalDurationMs,
      },
    }
  } catch (err: unknown) {
    if (err instanceof CliError) {
      throw err
    }
    
    const message = err instanceof Error ? err.message : String(err)
    const lowerMsg = message.toLowerCase()
    
    // Refined error mapping
    let code = ErrorCode.E_INTERNAL
    let category: 'syntax' | 'validation' | 'runtime' | 'internal' = 'internal'
    
    if (lowerMsg.includes('header') && (lowerMsg.includes('parse') || lowerMsg.includes('invalid'))) {
        code = ErrorCode.E_PARSE_HEADER
        category = 'syntax'
    } else if (lowerMsg.includes('syntax') || lowerMsg.includes('parse') || lowerMsg.includes('unexpected token')) {
        code = ErrorCode.E_PARSE_SYNTAX
        category = 'syntax'
    } else if (lowerMsg.includes('unsupported diagram')) {
        code = ErrorCode.E_SYNTAX_UNSUPPORTED_DIAGRAM
        category = 'syntax'
    } else if (lowerMsg.includes('timeout')) {
        code = ErrorCode.E_TIMEOUT
        category = 'runtime'
    } else if (lowerMsg.includes('limit exceeded')) {
        code = ErrorCode.E_LIMIT_EXCEEDED
        category = 'runtime'
    }

    throw new CliError(code, { originalError: message })
  }
}
