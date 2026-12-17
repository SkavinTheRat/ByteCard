import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { jaccard } from './similarity.mjs';
import { decksDir, readDeckCards, readJson, root } from './shared.mjs';

function nextId(deckId, cards) {
  let maximum = 0;
  for (const card of cards) {
    const match = String(card.id ?? '').match(new RegExp(`^${deckId}-(\\d+)$`));
    if (match) maximum = Math.max(maximum, Number(match[1]));
  }
  return () => {
    maximum += 1;
    return `${deckId}-${String(maximum).padStart(3, '0')}`;
  };
}

export function cleanCard(card, deckId, preserveId = false) {
  const result = { ...card, deckId };
  if (!preserveId) delete result.id;
  if (!preserveId) delete result.sortOrder;
  delete result.confidence;
  delete result.skip;
  delete result.reason;
  delete result.error;
  delete result.usage;
  delete result.verified_at;
  delete result.verifiedAt;
  delete result.source;
  delete result.sourceFile;
  delete result.sourcePoint;
  delete result.sourceRefs;
  delete result.reviewRequired;
  return result;
}

export async function mergeCardsIntoDeck({
  deckId,
  cards,
  removeIds = [],
  dryRun = false,
}) {
  const cardsPath = join(decksDir, `${deckId}.json`);
  const decksPath = join(root, 'assets/data/decks.json');
  const decksData = await readJson(decksPath);
  const existing = await readDeckCards(deckId);
  const accepted = [];
  let skipped = 0;
  for (const input of cards) {
    const question = String(input?.question ?? '');
    if (
      !question ||
      existing.some(
        (card) =>
          card.id !== input.id && jaccard(card.question, question) > 0.75,
      ) ||
      accepted.some((card) => jaccard(card.question, question) > 0.75)
    ) {
      skipped += 1;
      continue;
    }
    const preserveId =
      typeof input.id === 'string' &&
      new RegExp(`^${deckId}-l\\d{2}-\\d{3}$`).test(input.id);
    accepted.push(cleanCard(input, deckId, preserveId));
  }
  const removeSet = new Set(removeIds);
  const removedExisting = existing.filter((card) => removeSet.has(card.id)).length;
  const makeId = nextId(deckId, existing);
  const addedCards = accepted.map((card) =>
    card.id ? card : { id: makeId(), ...card },
  );
  const acceptedIds = new Set(addedCards.map((card) => card.id));
  const nextCards = existing
    .filter((card) => !removeSet.has(card.id) && !acceptedIds.has(card.id))
    .concat(addedCards)
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  const removed = new Set([
    ...(Array.isArray(decksData.removed) ? decksData.removed : []),
    ...removeIds,
  ]);
  const nextDecks = {
    ...decksData,
    version: Number(decksData.version ?? 0) + (accepted.length || removedExisting ? 1 : 0),
    removed: [...removed],
  };
  if (!dryRun && (accepted.length > 0 || removedExisting > 0)) {
    const lecturePattern = new RegExp(`^${deckId}-l(\\d{2})-`);
    const baseCards = nextCards.filter((card) => !lecturePattern.test(card.id));
    await writeFile(
      cardsPath,
      `${JSON.stringify({ cards: baseCards }, null, 2)}\n`,
      'utf8',
    );
    const lectureIds = new Set(
      [...existing, ...nextCards]
        .map((card) => card.id.match(lecturePattern)?.[1])
        .filter(Boolean),
    );
    for (const lecture of [...lectureIds].sort()) {
      const lectureCards = nextCards.filter((card) =>
        card.id.startsWith(`${deckId}-l${lecture}-`),
      );
      await writeFile(
        join(decksDir, `${deckId}-lecture${lecture}.json`),
        `${JSON.stringify({ cards: lectureCards }, null, 2)}\n`,
        'utf8',
      );
    }
    await writeFile(decksPath, `${JSON.stringify(nextDecks, null, 2)}\n`, 'utf8');
  }
  return {
    added: accepted.length,
    skipped,
    removed: removedExisting,
    version: nextDecks.version,
  };
}

export async function readAllDeckCards() {
  const decks = await readJson(join(root, 'assets/data/decks.json'));
  const groups = [];
  for (const deck of decks.decks) {
    groups.push(...(await readDeckCards(deck.id)));
  }
  return groups;
}
