import { Pressable, Text, View } from 'react-native';
import type { GradeResult, RawAnswer } from '@/cards';
import { getCardDef } from '@/cards';
import { zh } from '@/i18n/zh';
import { useThemedStyles } from '@/theme';
import type { Card } from '@/types';
import { aiCardStyles } from './AICardStyles';
import { KnowledgeCard } from './KnowledgeCard';
import { PrimaryButton } from './PrimaryButton';

type AICardPreviewProps = {
  card: Card;
  definition: NonNullable<ReturnType<typeof getCardDef>>;
  draft: unknown;
  phase: 'answering' | 'revealed';
  grade: GradeResult | null;
  explain: string;
  usageText: string;
  saving: boolean;
  onDraftChange: (draft: unknown) => void;
  onSubmit: (raw: RawAnswer) => void;
  onInputFocus: () => void;
  onSave: () => void;
  onDiscard: () => void;
};

export function AICardPreview(props: AICardPreviewProps) {
  const { styles, colors } = useThemedStyles(aiCardStyles);
  return (
    <>
      <KnowledgeCard badge={zh.aiCard.badge} card={props.card} />
      <props.definition.AnswerView
        card={props.card}
        draft={props.draft}
        phase={props.phase}
        result={props.grade}
        onDraftChange={props.onDraftChange}
        onSubmit={props.onSubmit}
        onInputFocus={props.onInputFocus}
      />
      {props.phase === 'revealed' && props.grade ? (
        <View style={styles.explainPanel}>
          <Text style={[styles.result, { color: props.grade.isCorrect ? colors.success : colors.danger }]}>
            {props.grade.isCorrect ? zh.study.correct : zh.study.incorrect}
          </Text>
          <Text style={styles.explain}>{props.explain}</Text>
          <Text style={styles.hint}>{props.usageText}</Text>
          <View style={styles.confirm}>
            <Text style={styles.confirmTitle}>{zh.aiCard.confirmTitle}</Text>
            <Text style={styles.confirmBody}>{zh.aiCard.confirmBody}</Text>
            <PrimaryButton disabled={props.saving} label={zh.aiCard.save} onPress={props.onSave} />
            <Pressable accessibilityRole="button" onPress={props.onDiscard} style={styles.secondary}>
              <Text style={styles.secondaryText}>{zh.aiCard.discard}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </>
  );
}
