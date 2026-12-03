import wcwidth from 'wcwidth'

/**
 * Get the display width of a string in terminal columns.
 * Handles CJK characters, emojis, and combining marks correctly (mostly).
 * Emojis are typically 2 columns.
 * 
 * @param text The input string
 * @returns The width in columns (integer)
 */
export function getDisplayWidth(text: string): number {
  // wcwidth returns -1 for non-printable characters, we treat them as 0 width or handle them?
  // beautiful-mermaid context usually has clean input, but safety check:
  // wcwidth("a") -> 1, wcwidth("中") -> 2
  // Note: npm 'wcwidth' package API might differ from python. 
  // Let's verify usage. The popular npm 'wcwidth' exports a function.
  // Actually, 'wcwidth' npm package:
  // const wcwidth = require('wcwidth');
  // wcwidth('abc');
  
  // However, modern terminals and emojis are tricky. 
  // For P0, we trust wcwidth for CJK. 
  
  return wcwidth(text)
}

/**
 * Pad a string to a target display width with spaces.
 * 
 * @param text Input string
 * @param targetWidth Target display width
 * @param padChar Character to pad with (must be width 1)
 * @param align 'left' | 'right' | 'center'
 */
export function padToDisplayWidth(text: string, targetWidth: number, padChar = ' ', align: 'left' | 'right' | 'center' = 'left'): string {
  const currentWidth = getDisplayWidth(text)
  if (currentWidth >= targetWidth) return text

  const padding = targetWidth - currentWidth
  
  if (align === 'left') {
    return text + padChar.repeat(padding)
  }
  
  if (align === 'right') {
    return padChar.repeat(padding) + text
  }
  
  // center
  const leftPad = Math.floor(padding / 2)
  const rightPad = padding - leftPad
  return padChar.repeat(leftPad) + text + padChar.repeat(rightPad)
}

/**
 * Slice a string to fit within a max display width.
 * 
 * @param text Input string
 * @param maxWidth Max display width
 * @param ellipsis Optional ellipsis string (e.g. "...")
 */
export function sliceByDisplayWidth(text: string, maxWidth: number, ellipsis = ''): string {
  const textWidth = getDisplayWidth(text)
  if (textWidth <= maxWidth) return text

  const ellipsisWidth = getDisplayWidth(ellipsis)
  const availableWidth = maxWidth - ellipsisWidth
  
  if (availableWidth <= 0) return ellipsis.slice(0, maxWidth) // Fallback if too small

  let currentWidth = 0
  let result = ''
  
  for (const char of text) {
    const charWidth = getDisplayWidth(char)
    if (currentWidth + charWidth > availableWidth) {
      break
    }
    result += char
    currentWidth += charWidth
  }
  
  return result + ellipsis
}
