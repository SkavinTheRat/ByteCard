import { StyleSheet, View } from 'react-native';
import type { JudgeCard } from '@/types';
import { zh } from '@/i18n/zh';
import { OptionButton, type OptionState } from '@/components/OptionButton';
import { space } from '@/theme';
import { draftToIndices, type AnswerViewProps } from '../../registry';

export function JudgeAnswerView({
  card,
  phase,
  draft,
  onDraftChange,
  onSubmit,
}: AnswerViewProps<JudgeCard>) {
  const selected = draftToIndices(draft)[0];
  const answered = phase === 'revealed';

  function stateFor(index: number): OptionState {
    if (!answered) {
      return selected === index ? 'selected' : 'default';
    }
    if (selected === index) {
      return index === (card.answer.value ? 0 : 1) ? 'correct' : 'wrong';
    }
    return index === (card.answer.value ? 0 : 1) ? 'correct' : 'dimmed';
  }

  function choose(index: number) {
    if (answered) {
      return;
    }
    onDraftChange([index]);
    onSubmit({ kind: 'index', value: index });
  }

  return (
    <View style={styles.list}>
      {[zh.judge.true, zh.judge.false].map((label, index) => (
        <OptionButton
          key={label}
          index={index}
          label={label}
          state={stateFor(index)}
          variant="single"
          onPress={() => choose(index)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
});
