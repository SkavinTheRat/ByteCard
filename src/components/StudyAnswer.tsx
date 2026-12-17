import { StyleSheet, Text } from 'react-native';
import { getCardDef, type RawAnswer } from '@/cards';
import { zh } from '@/i18n/zh';
import { useSessionStore } from '@/store/sessionStore';
import { colors, space, type, useThemedStyles } from '@/theme';
import type { Card } from '@/types';
import { formatUserAnswer } from '@/utils/formatUserAnswer';
import { AnswerPanel } from './AnswerPanel';
import { UnsupportedCard } from './UnsupportedCard';

type StudyAnswerProps = {
  card: Card;
  displayCard: Card;
  elapsedMs: number;
  onSubmit: (raw: RawAnswer) => void;
  onInputFocus: () => void;
  onSkip: () => void;
};

export function StudyAnswer({
  card,
  displayCard,
  elapsedMs,
  onSubmit,
  onInputFocus,
  onSkip,
}: StudyAnswerProps) {
  const { styles } = useThemedStyles(staticStyles);
  const phase = useSessionStore((state) => state.phase);
  const draft = useSessionStore((state) => state.draft);
  const result = useSessionStore((state) => state.result);
  const selfRating = useSessionStore((state) => state.selfRating);
  const persisted = useSessionStore((state) => state.currentPersisted);
  const history = useSessionStore((state) => state.index < state.maxIndex);
  const setDraft = useSessionStore((state) => state.setDraft);
  const setSelfRating = useSessionStore((state) => state.setSelfRating);
  const definition = getCardDef(card.type);

  return (
    <>
      {history ? <Text style={styles.history}>{zh.study.historyNotice}</Text> : null}
      {definition ? (
        <definition.AnswerView
          card={displayCard}
          phase={phase}
          draft={draft}
          result={result}
          onDraftChange={setDraft}
          onSubmit={onSubmit}
          onInputFocus={onInputFocus}
        />
      ) : (
        <UnsupportedCard card={card} onSkip={onSkip} />
      )}
      {phase === 'revealed' && result ? (
        <AnswerPanel
          card={card}
          elapsedMs={elapsedMs}
          explain={card.explain}
          onSelfRating={setSelfRating}
          readOnly={history || persisted}
          result={result}
          selfRating={selfRating}
          tags={card.tags}
          userAnswer={formatUserAnswer(displayCard, draft)}
        />
      ) : null}
    </>
  );
}

const staticStyles = StyleSheet.create({
  history: {
    ...type.caption,
    color: colors.textDim,
    textAlign: 'center',
    paddingVertical: space.xs,
  },
});
