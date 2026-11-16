import { parseLearnedDecks } from '@/utils/settings';

describe('parseLearnedDecks', () => {
  test('parses a valid deck id array', () => {
    expect(parseLearnedDecks('["py-basic","ds"]')).toEqual(
      new Set(['py-basic', 'ds']),
    );
  });

  test('drops non-string items', () => {
    expect(parseLearnedDecks('["ds",1,null,{},true]')).toEqual(new Set(['ds']));
  });

  test('falls back to empty set on null, invalid JSON, or non-array', () => {
    expect(parseLearnedDecks(null)).toEqual(new Set());
    expect(parseLearnedDecks('not-json')).toEqual(new Set());
    expect(parseLearnedDecks('{"ds":true}')).toEqual(new Set());
    expect(parseLearnedDecks('"ds"')).toEqual(new Set());
  });
});
