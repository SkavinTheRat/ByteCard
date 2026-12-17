import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  Text,
  View,
} from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RawAnswer } from '@/cards';
import type { Card, Deck } from '@/types';
import { zh } from '@/i18n/zh';
import { useSessionStore } from '@/store/sessionStore';
import { space, useTheme } from '@/theme';
import { GradientBackground } from './GradientBackground';
import { useSingleOptionOrder } from '@/hooks/useSingleOptionOrder';
import { useCardBookmarks } from '@/hooks/useCardBookmarks';
import { EndSessionSheet } from './EndSessionSheet';
import { KnowledgeCard } from './KnowledgeCard';
import { StudyFooter } from './StudyFooter';
import { StudyHeader } from './StudyHeader';
import { StudyAnswer } from './StudyAnswer';
import { studySessionStyles as styles } from './StudySessionStyles';

type StudySessionProps = {
  deck: Deck;
  onFinish: () => void;
  onExit: () => void;
};

export function StudySession({ deck, onFinish, onExit }: StudySessionProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const queue = useSessionStore((state) => state.queue);
  const index = useSessionStore((state) => state.index);
  const phase = useSessionStore((state) => state.phase);
  const result = useSessionStore((state) => state.result);
  const doneCount = useSessionStore((state) => state.doneCount);
  const submitting = useSessionStore((state) => state.submitting);
  const optionOrder = useSessionStore((state) => state.optionOrder);
  const selfRatingPending = useSessionStore((state) => state.selfRatingPending);
  const submit = useSessionStore((state) => state.submit);
  const setOptionOrder = useSessionStore((state) => state.setOptionOrder);
  const previous = useSessionStore((state) => state.previous);
  const next = useSessionStore((state) => state.next);
  const endSession = useSessionStore((state) => state.end);
  const [closeOpen, setCloseOpen] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [animating, setAnimating] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const cardX = useSharedValue(0);
  const cardY = useSharedValue(0);
  const cardOpacity = useSharedValue(1);
  const currentCard = queue[index];
  const {
    order: singleOrder,
    displayCard: orderedCard,
    originalIndexForDisplay,
  } = useSingleOptionOrder(currentCard, optionOrder);
  const bookmark = useCardBookmarks(queue, currentCard);

  useEffect(() => {
    if (currentCard?.type === 'single' && singleOrder && !optionOrder) {
      setOptionOrder(singleOrder);
    }
  }, [currentCard, optionOrder, setOptionOrder, singleOrder]);

  useEffect(() => {
    if (phase !== 'revealed') {
      return;
    }
    const session = useSessionStore.getState();
    setElapsedMs(session.pendingElapsedMs || Date.now() - session.startedAt);
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 220);
    return () => clearTimeout(timer);
  }, [index, phase]);

  const advance = useCallback(() => {
    if (index + 1 >= queue.length) {
      endSession();
      onFinish();
    } else {
      next();
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
    cardX.value = 0;
    cardY.value = 8;
    cardOpacity.value = 0;
    cardY.value = withTiming(0, { duration: 180 });
    cardOpacity.value = withTiming(1, { duration: 180 });
    setAnimating(false);
  }, [cardOpacity, cardX, cardY, endSession, index, next, onFinish, queue.length]);

  function moveNext() {
    if (animating || phase !== 'revealed' || selfRatingPending || submitting) {
      return;
    }
    setAnimating(true);
    if (result?.isCorrect) {
      cardY.value = withTiming(-12, { duration: 260 });
      cardOpacity.value = withTiming(0, { duration: 260 }, (finished) => {
        if (finished) {
          runOnJS(advance)();
        }
});
      return;
    }
    cardX.value = withSequence(
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(0, { duration: 60 }),
    );
    cardOpacity.value = withDelay(
      180,
      withTiming(0, { duration: 140 }, (finished) => {
        if (finished) {
          runOnJS(advance)();
        }
      }),
    );
  }

  function requestClose() {
    if (doneCount > 0) {
      setCloseOpen(true);
    } else {
      endSession();
      onExit();
    }
  }

  const animatedCardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ translateX: cardX.value }, { translateY: cardY.value }],
  }));

  if (!currentCard) {
    return null;
  }
  const originalCard = currentCard;
  const displayCard: Card = orderedCard ?? originalCard;
  const isLast = index + 1 >= queue.length;

  function submitFromDisplay(raw: RawAnswer) {
    if (originalCard.type === 'single' && singleOrder && raw.kind === 'index') {
      const originalIndex = originalIndexForDisplay(raw.value);
      if (originalIndex === undefined) {
        return;
      }
      void submit({ kind: 'index', value: originalIndex });
      return;
    }
    void submit(raw);
  }

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.bg }]}
      edges={['top', 'left', 'right']}
    >
      <GradientBackground />
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <View style={styles.headerWrap}>
          <StudyHeader
            deck={deck}
            done={doneCount}
            remaining={Math.max(queue.length - doneCount, 0)}
            previousDisabled={
              index <= 0 || submitting || selfRatingPending || animating
            }
            marked={bookmark.marked}
            onPrevious={() => {
              previous();
              scrollRef.current?.scrollTo({ y: 0, animated: false });
            }}
            onToggleBookmark={() => void bookmark.toggle()}
            onClose={requestClose}
          />
        </View>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + space.xxxl },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View style={animatedCardStyle}>
            <KnowledgeCard card={displayCard} />
          </Animated.View>
          <StudyAnswer
            card={currentCard}
            displayCard={displayCard}
            elapsedMs={elapsedMs}
            onSubmit={submitFromDisplay}
            onInputFocus={() => {
              setTimeout(() => {
                scrollRef.current?.scrollToEnd({ animated: true });
              }, 180);
            }}
            onSkip={() => {
              if (isLast) {
                endSession();
                onFinish();
              } else {
                next();
              }
            }}
          />
        </ScrollView>
        {phase === 'revealed' ? (
          <StudyFooter
            bottom={insets.bottom}
            last={isLast}
            pending={selfRatingPending}
            submitting={submitting}
            onPress={moveNext}
          />
        ) : null}
      </KeyboardAvoidingView>
      <EndSessionSheet
        doneCount={doneCount}
        visible={closeOpen}
        onEnd={() => {
          setCloseOpen(false);
          endSession();
          onFinish();
        }}
        onKeepLearning={() => setCloseOpen(false)}
      />
    </SafeAreaView>
  );
}
