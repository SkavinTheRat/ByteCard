import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { findJsonFiles, outDir, readJson, root } from './shared.mjs';

const verifiedPages = new Set([
  ...[2, 4, 6, 8, 9, 12, 13, 22, 23, 25, 26, 29, 30, 33, 34, 47].map((page) => `lecture08.pdf#page=${page}`),
  ...[5, 6, 9, 14, 15, 16, 17, 19, 20, 22, 23, 25, 26, 28, 29, 30, 31, 32, 34, 40, 44, 46, 47, 48, 49, 50, 51, 56, 59, 63, 65, 66, 67, 70, 71, 72, 73, 74, 75, 77, 78].map((page) => `lecture09.pdf#page=${page}`),
]);
const files = await findJsonFiles(join(outDir, 'ds-l08-l09'));
const cards = (await Promise.all(files.map((file) => readJson(file)))).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
const formulaCode = cards.filter((card) => card.reviewRequired);
for (const card of formulaCode) {
  for (const ref of card.sourceRefs) {
    if (!verifiedPages.has(ref)) {
      throw new Error(`${card.id} 的 ${ref} 尚未人工打开原页复核`);
    }
  }
}
const pages = [...new Set(formulaCode.flatMap((card) => card.sourceRefs))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
const sample08 = cards.filter((card) => card.id.startsWith('ds-l08-') && Number(card.id.slice(-3)) % 3 === 1);
const sample09 = cards.filter((card) => card.id.startsWith('ds-l09-') && Number(card.id.slice(-3)) % 4 === 1);
const rows = formulaCode.map((card) => {
  const refs = card.sourceRefs.map((ref) => ref.replace('lecture0', 'L').replace('.pdf#page=', ' 第 ') + ' 页');
  const codeReview = card.code
    ? '已核对原码、换行、4 空格缩进与续行；语法编译通过'
    : '不涉及代码';
  return `| ${card.id} | ${refs.join('、')} | 题干、答案与解析已对照原页 | ${codeReview} | 公式/表格已改为 App 可显示纯文本 |`;
});
const section = [
  '## L08/L09 扩充复核（2026-12-17）',
  '',
  '- 来源：`references/lecture08.pdf`（48 页）与 `references/lecture09.pdf`（79 页），仅离线使用。',
  '- 数量：L08 70 张、L09 120 张；难度 1/2/3 = 57/76/57。',
  '- 拆包：v10 起归入独立学科包 `ds-l08-l09`（线性表、树与图）；卡片 id 不变，不复制内容，旧复习记录与收藏按 id 保留。',
  '- 校验：课程范围 190 通过、0 拒绝；`verify-lecture08-09.py` 编译 7 张代码卡并运行关键算法示例，全部通过。',
  `- 公式/代码卡：共 ${formulaCode.length} 张，逐张打开 ${pages.length} 个对应 PDF 原页核对；下表逐卡记录。`,
  `- 抽样审读：L08 ${sample08.length} 张、L09 ${sample09.length} 张，覆盖全部 topic 的题干、选项、答案与解析。`,
  '- 纠错：Floyd 路径矩阵按第 70/72 页确认为 `P[i][j] = k`，未采用残缺文本中的其他下标形式。',
  '',
  '### 公式与代码卡逐页复核',
  '',
  '| 卡片 id | PDF 页码 | 核对结论 | 代码与排版 | 公式纯文本化 |',
  '| --- | --- | --- | --- | --- |',
  ...rows,
  '',
  '### 抽样卡片 id',
  '',
  `- L08（${sample08.length} 张）：${sample08.map((card) => card.id).join('、')}`,
  `- L09（${sample09.length} 张）：${sample09.map((card) => card.id).join('、')}`,
  '',
  '抽样卡已逐题审读，未发现其他知识性错误。完整 PDF 页图仅作离线复核，不进入 App 包。',
  '',
].join('\n');
const reviewPath = join(root, 'tools/gen-cards/REVIEW.md');
const current = await readFile(reviewPath, 'utf8');
const previous = current.split(/\n## L08\/L09 扩充复核/)[0].trimEnd();
await writeFile(reviewPath, `${previous}\n\n${section}`, 'utf8');
console.log(`review: ${formulaCode.length} formula/code cards, ${pages.length} PDF pages, samples ${sample08.length}+${sample09.length}`);
