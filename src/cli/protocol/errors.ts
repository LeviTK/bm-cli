import type { AgentError } from './types.ts'

export enum ErrorCode {
  E_PARSE_HEADER = 'E_PARSE_HEADER',
  E_PARSE_SYNTAX = 'E_PARSE_SYNTAX',
  E_SYNTAX_UNSUPPORTED_DIAGRAM = 'E_SYNTAX_UNSUPPORTED_DIAGRAM',
  E_SYNTAX_FORBIDDEN_DIRECTIVE = 'E_SYNTAX_FORBIDDEN_DIRECTIVE',
  E_SYNTAX_PROFILE_MISMATCH = 'E_SYNTAX_PROFILE_MISMATCH',
  E_UNSUPPORTED_TYPE = 'E_UNSUPPORTED_TYPE',
  E_INVALID_OPTION = 'E_INVALID_OPTION',
  E_TIMEOUT = 'E_TIMEOUT',
  E_LIMIT_EXCEEDED = 'E_LIMIT_EXCEEDED',
  E_INTERNAL = 'E_INTERNAL',
}

export const ERROR_MESSAGES: Record<ErrorCode, { zh: string; en: string; category: AgentError['category']; retryable: boolean }> = {
  [ErrorCode.E_PARSE_HEADER]: {
    zh: '无法解析 Mermaid 图头',
    en: 'Failed to parse Mermaid diagram header',
    category: 'syntax',
    retryable: false,
  },
  [ErrorCode.E_PARSE_SYNTAX]: {
    zh: 'Mermaid 语法错误',
    en: 'Mermaid syntax error',
    category: 'syntax',
    retryable: false,
  },
  [ErrorCode.E_SYNTAX_UNSUPPORTED_DIAGRAM]: {
    zh: '不支持的图表类型',
    en: 'Unsupported diagram type',
    category: 'syntax',
    retryable: false,
  },
  [ErrorCode.E_SYNTAX_FORBIDDEN_DIRECTIVE]: {
    zh: '使用了禁用的指令',
    en: 'Forbidden directive used',
    category: 'syntax',
    retryable: false,
  },
  [ErrorCode.E_SYNTAX_PROFILE_MISMATCH]: {
    zh: '语法不符合 Profile 要求',
    en: 'Syntax does not match the required Profile',
    category: 'syntax',
    retryable: false,
  },
  [ErrorCode.E_UNSUPPORTED_TYPE]: {
    zh: '不支持的输出格式',
    en: 'Unsupported output format',
    category: 'validation',
    retryable: false,
  },
  [ErrorCode.E_INVALID_OPTION]: {
    zh: '无效的选项参数',
    en: 'Invalid option parameter',
    category: 'validation',
    retryable: false,
  },
  [ErrorCode.E_TIMEOUT]: {
    zh: '执行超时',
    en: 'Execution timed out',
    category: 'runtime',
    retryable: true,
  },
  [ErrorCode.E_LIMIT_EXCEEDED]: {
    zh: '输入/输出超出限制',
    en: 'Input/output limit exceeded',
    category: 'runtime',
    retryable: false,
  },
  [ErrorCode.E_INTERNAL]: {
    zh: '内部错误',
    en: 'Internal error',
    category: 'internal',
    retryable: true,
  },
}

export class CliError extends Error {
  readonly code: ErrorCode
  readonly details?: Record<string, unknown>
  readonly range?: { line: number; col: number }
  readonly suggestedAction?: string

  constructor(code: ErrorCode, details?: Record<string, unknown>, range?: { line: number; col: number }, suggestedAction?: string) {
    const msg = ERROR_MESSAGES[code]
    super(msg.en)
    this.name = 'CliError'
    this.code = code
    this.details = details
    this.range = range
    this.suggestedAction = suggestedAction
  }

  toAgentError(): AgentError {
    const msg = ERROR_MESSAGES[this.code]
    return {
      code: this.code,
      category: msg.category,
      retryable: msg.retryable,
      messageZh: msg.zh,
      messageEn: msg.en,
      details: this.details,
      range: this.range || null,
      suggestedAction: this.suggestedAction,
    }
  }
}
