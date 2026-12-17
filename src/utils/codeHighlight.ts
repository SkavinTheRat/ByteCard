export type CodeTokenType =
  | 'keyword'
  | 'function'
  | 'string'
  | 'number'
  | 'comment'
  | 'plain';

export type CodeToken = {
  text: string;
  type: CodeTokenType;
};

// 覆盖 408 伪代码（C 风）与 Python/JS 常见关键字；未命中的一律按普通文本渲染。
const KEYWORDS: ReadonlySet<string> = new Set([
  'algorithm', 'begin', 'end', 'procedure', 'function', 'return',
  'if', 'then', 'else', 'elif', 'while', 'do', 'for', 'foreach', 'to',
  'downto', 'step', 'repeat', 'until', 'break', 'continue', 'swap',
  'and', 'or', 'not', 'in', 'of', 'true', 'false', 'null', 'nil',
  'int', 'void', 'char', 'float', 'double', 'long', 'short', 'bool',
  'boolean', 'struct', 'typedef', 'const', 'static', 'public', 'private',
  'class', 'new', 'sizeof', 'switch', 'case', 'default',
  'def', 'print', 'import', 'from', 'as', 'pass', 'lambda',
  'None', 'True', 'False', 'let', 'var',
]);

// 独立 // 与 C 语句后的 // 是注释；Python 的 a // b 仍按运算符保留。
const TOKEN_PATTERN = new RegExp(
  [
    String.raw`^[ \t]*\/\/[^\n]*`,
    String.raw`\/\/[^\n]*`,
    String.raw`\/\*[\s\S]*?\*\/`,
    String.raw`#[^\n]*`,
    String.raw`"""[\s\S]*?"""`,
    String.raw`'''[\s\S]*?'''`,
    String.raw`"(?:\\.|[^"\\\n])*"`,
    String.raw`'(?:\\.|[^'\\\n])*'`,
    String.raw`\d+(?:\.\d+)?`,
    String.raw`[A-Za-z_][A-Za-z0-9_]*`,
  ].join('|'),
  'gm',
);

function classify(
  text: string,
  code: string,
  start: number,
  end: number,
): CodeTokenType {
  const first = text.charAt(0);
  if (first === '#') {
    return /^#\s*(?:define|include|if|ifdef|ifndef|endif|pragma)\b/.test(text)
      ? 'plain'
      : 'comment';
  }
  if (first === '"' || first === "'") {
    return 'string';
  }
  if (text.includes('//')) {
    const lineStart = code.lastIndexOf('\n', start - 1) + 1;
    const before = code.slice(lineStart, start + text.indexOf('//'));
    return before.trim().length === 0 || /[;{}]\s*$/.test(before)
      ? 'comment'
      : 'plain';
  }
  if (text.startsWith('/*')) {
    return 'comment';
  }
  if (/\d/.test(first)) {
    return 'number';
  }
  if (KEYWORDS.has(text)) {
    return 'keyword';
  }
  if (/^\s*\(/.test(code.slice(end))) {
    return 'function';
  }
  return 'plain';
}

export function normalizeCodeForDisplay(code: string): string {
  return code.replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
}

export function tokenizeCode(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let last = 0;
  for (const match of code.matchAll(TOKEN_PATTERN)) {
    const index = match.index ?? 0;
    if (index > last) {
      tokens.push({ text: code.slice(last, index), type: 'plain' });
    }
    const text = match[0];
    tokens.push({ text, type: classify(text, code, index, index + text.length) });
    last = index + text.length;
  }
  if (last < code.length) {
    tokens.push({ text: code.slice(last), type: 'plain' });
  }
  return tokens;
}

export function splitTokensByLine(tokens: CodeToken[]): CodeToken[][] {
  const lines: CodeToken[][] = [[]];
  for (const token of tokens) {
    const parts = token.text.split('\n');
    parts.forEach((part, index) => {
      if (index > 0) {
        lines.push([]);
      }
      if (part.length > 0) {
        lines[lines.length - 1]?.push({ text: part, type: token.type });
      }
    });
  }
  return lines;
}
