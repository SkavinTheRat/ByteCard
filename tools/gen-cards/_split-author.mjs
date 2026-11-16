import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const authorDir = join(root, 'tools/gen-cards/author');
const outDir = join(root, 'tools/gen-cards/out');
const syllabus = JSON.parse(
  await readFile(join(root, 'tools/gen-cards/syllabus.json'), 'utf8'),
);

const targets = new Map();
for (const deck of Object.values(syllabus.decks)) {
  for (const topic of deck.topics) {
    targets.set(topic.id, { target: topic.target, points: topic.points });
  }
}

const counters = new Map();
const written = [];
let total = 0;
for (const file of (await readdir(authorDir)).filter((name) => name.endsWith('.json'))) {
  const cards = JSON.parse(await readFile(join(authorDir, file), 'utf8'));
  for (const card of cards) {
    const { topicId, ...rest } = card;
    const meta = targets.get(topicId);
    if (!meta) {
      throw new Error(`未知 topicId: ${topicId}`);
    }
    if (!meta.points.includes(card.sourcePoint)) {
      throw new Error(`sourcePoint 不在 topic.points 内: ${topicId} / ${card.sourcePoint}`);
    }
    const deckId = topicId.split('-').slice(0, 2).join('-');
    const index = (counters.get(topicId) ?? 0) + 1;
    counters.set(topicId, index);
    const dir = join(outDir, deckId);
    await mkdir(dir, { recursive: true });
    const target = join(dir, `${topicId}-${index}.json`);
    await writeFile(target, `${JSON.stringify({ ...rest, confidence: 0.9 }, null, 2)}\n`);
    written.push(target);
    total += 1;
  }
}

let mismatch = 0;
for (const [topicId, meta] of targets) {
  if (!topicId.startsWith('py-')) continue;
  const actual = counters.get(topicId) ?? 0;
  if (actual !== meta.target) {
    console.error(`数量不符 ${topicId}: 实际 ${actual} / 目标 ${meta.target}`);
    mismatch += 1;
  }
}
console.log(`写入 ${total} 张卡片，${counters.size} 个 topic，不符项 ${mismatch}`);
if (mismatch > 0) process.exit(1);
