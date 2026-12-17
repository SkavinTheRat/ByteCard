/// <reference types="jest" />

import {
  normalizeCodeForDisplay,
  splitTokensByLine,
  tokenizeCode,
} from '@/utils/codeHighlight';

describe('tokenizeCode', () => {
  it('识别关键字、函数名、数字、字符串', () => {
    const tokens = tokenizeCode('function mid(a): return "ok" 42');
    expect(tokens).toContainEqual({ text: 'function', type: 'keyword' });
    expect(tokens).toContainEqual({ text: 'mid', type: 'function' });
    expect(tokens).toContainEqual({ text: 'return', type: 'keyword' });
    expect(tokens).toContainEqual({ text: '"ok"', type: 'string' });
    expect(tokens).toContainEqual({ text: '42', type: 'number' });
  });

  it('行首 // 与 # 是注释', () => {
    const tokens = tokenizeCode('  // 找中点\n# 也是注释');
    expect(tokens).toContainEqual({ text: '  // 找中点', type: 'comment' });
    expect(tokens).toContainEqual({ text: '# 也是注释', type: 'comment' });
  });

  it('Python 整除 // 与自减 -- 不会被当成注释', () => {
    const tokens = tokenizeCode('x = n // 2\ni--');
    expect(tokens.some((token) => token.type === 'comment')).toBe(false);
  });

  it('未命中的标识符与中文按普通文本处理', () => {
    const tokens = tokenizeCode('交换 a 和 b');
    expect(tokens.every((token) => token.type === 'plain')).toBe(true);
    expect(tokens.map((token) => token.text).join('')).toBe('交换 a 和 b');
  });
});

describe('splitTokensByLine', () => {
  it('按换行拆行且保留 token 类型', () => {
    const lines = splitTokensByLine(tokenizeCode('int a = 1;\nreturn a;'));
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContainEqual({ text: 'int', type: 'keyword' });
    expect(lines[1]).toContainEqual({ text: 'return', type: 'keyword' });
  });

  it('跨行块注释拆到多行，且每行都是 comment', () => {
    const lines = splitTokensByLine(tokenizeCode('a\n/* x\ny */\nb'));
    expect(lines).toHaveLength(4);
    expect(lines[1]).toContainEqual({ text: '/* x', type: 'comment' });
    expect(lines[2]).toContainEqual({ text: 'y */', type: 'comment' });
  });
});


describe('代码内容保真', () => {
  it('Duck 示例保留缩进、续行、空行和实例调用', () => {
    const code = [
      'class Flyable:',
      '    def fly(self):',
      '        print("Flying...")',
      '',
      'class Swimmable:',
      '    def swim(self):',
      '        print("Swimming...")',
      '',
      'class Duck(Animal, Flyable, \\',
      '            Swimmable):',
      '    pass',
      '',
      'd = Duck("Donald")',
      'd.speak();  d.fly();  d.swim();',
    ].join('\n');
    const lines = splitTokensByLine(tokenizeCode(code));
    expect(lines.map((line) => line.map((token) => token.text).join(''))).toEqual(
      code.split('\n'),
    );
    expect(lines[1]?.[0]?.text).toBe('    ');
    expect(lines[2]?.[0]?.text).toBe('        ');
    expect(lines[8]?.map((token) => token.text).join('')).toContain('\\');
    expect(lines[13]?.map((token) => token.text).join('')).toContain('  d.fly()');
  });

  it('CRLF 与 tab 仅规范化显示，连续空格不压缩', () => {
    const normalized = normalizeCodeForDisplay('a\r\n\tb  c\r d');
    expect(normalized).toBe('a\n    b  c\n d');
    expect(tokenizeCode(normalized).map((token) => token.text).join('')).toBe(
      normalized,
    );
  });

  it('C 行注释与 Python 整除分别处理，预处理指令不误判', () => {
    expect(tokenizeCode('int a = 1; // 中点')).toContainEqual({
      text: '// 中点',
      type: 'comment',
    });
    expect(tokenizeCode('a // b').some((token) => token.type === 'comment')).toBe(
      false,
    );
    expect(tokenizeCode('#define SIZE 4').some((token) => token.type === 'comment')).toBe(
      false,
    );
  });

  it('字符串中的关键字不着色，三引号不吞后续代码', () => {
    expect(tokenizeCode('name = "return"')).toContainEqual({
      text: '"return"',
      type: 'string',
    });
    expect(tokenizeCode('"""doc\nreturn 1\n"""')).toContainEqual({
      text: '"""doc\nreturn 1\n"""',
      type: 'string',
    });
    expect(tokenizeCode('"""open\nreturn 1')).toContainEqual({
      text: 'return',
      type: 'keyword',
    });
  });
});
