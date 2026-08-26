import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { tokens } from '../theme/tokens';
import { typography } from '../theme/typography';
import type { SwipeDir } from '../types/domain';

const { width: SCREEN_W } = Dimensions.get('window');
const SWIPE_X = SCREEN_W * 0.28;
const SWIPE_Y = 140;
const MAX_VISIBLE = 3;

export type SwipeDeckHandle = { swipe: (direction: SwipeDir) => void };

type SwipeDeckProps<T> = {
  items: T[];
  keyExtractor: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  onSwipe: (item: T, direction: SwipeDir) => void;
  onEmpty: ReactNode;
  // Fires when the deck crosses into / out of the exhausted state so the parent can
  // hide controls that would otherwise sit dead beneath the "caught up" view.
  onExhaustedChange?: (exhausted: boolean) => void;
};

function SwipeDeckInner<T>(
  { items, keyExtractor, renderCard, onSwipe, onEmpty, onExhaustedChange }: SwipeDeckProps<T>,
  ref: Ref<SwipeDeckHandle>,
) {
  const [index, setIndex] = useState(0);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  // Guards against double-committing a card (rapid ActionBar taps, or a tap during
  // the exit animation) which could swipe the same card twice or mis-target it.
  const animatingRef = useRef(false);

  const commit = useCallback(
    (direction: SwipeDir) => {
      const item = items[index];
      if (item) onSwipe(item, direction);
      translateX.value = 0;
      translateY.value = 0;
      setIndex((i) => i + 1);
      animatingRef.current = false;
    },
    [items, index, onSwipe, translateX, translateY],
  );

  const animateOut = useCallback(
    (direction: SwipeDir) => {
      if (animatingRef.current) return;
      animatingRef.current = true;
      const done = (finished?: boolean) => {
        'worklet';
        if (finished) runOnJS(commit)(direction);
      };
      if (direction === 'up') {
        translateX.value = withTiming(0, { duration: 220 });
        translateY.value = withTiming(-SCREEN_W, { duration: 220 }, done);
      } else {
        const toX = direction === 'right' ? SCREEN_W * 1.4 : -SCREEN_W * 1.4;
        translateY.value = withTiming(0, { duration: 220 });
        translateX.value = withTiming(toX, { duration: 220 }, done);
      }
    },
    [commit, translateX, translateY],
  );

  useImperativeHandle(ref, () => ({ swipe: animateOut }), [animateOut]);

  const exhausted = index >= items.length;
  useEffect(() => {
    onExhaustedChange?.(exhausted);
  }, [exhausted, onExhaustedChange]);

  const pan = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY;
    })
    .onEnd(() => {
      if (translateX.value > SWIPE_X) {
        runOnJS(animateOut)('right');
      } else if (translateX.value < -SWIPE_X) {
        runOnJS(animateOut)('left');
      } else if (translateY.value < -SWIPE_Y) {
        runOnJS(animateOut)('up');
      } else {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      }
    });

  const frontStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      {
        rotate: `${interpolate(translateX.value, [-SCREEN_W, SCREEN_W], [-8, 8], Extrapolation.CLAMP)}deg`,
      },
    ],
  }));

  const interestedStamp = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, SWIPE_X], [0, 1], Extrapolation.CLAMP),
  }));
  const passStamp = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [-SWIPE_X, 0], [1, 0], Extrapolation.CLAMP),
  }));
  const priorityStamp = useAnimatedStyle(() => ({
    opacity: interpolate(translateY.value, [-SWIPE_Y, 0], [1, 0], Extrapolation.CLAMP),
  }));

  if (exhausted) {
    return <View style={styles.container}>{onEmpty}</View>;
  }

  // Render back-to-front so the active card sits on top.
  const stack: ReactElement[] = [];
  for (let depth = Math.min(MAX_VISIBLE - 1, items.length - 1 - index); depth >= 0; depth -= 1) {
    const item = items[index + depth];
    if (!item) continue;
    const key = keyExtractor(item);

    if (depth === 0) {
      stack.push(
        <GestureDetector key={key} gesture={pan}>
          <Animated.View style={[styles.cardWrap, frontStyle]}>
            {renderCard(item)}
            <Animated.View style={[styles.stamp, styles.stampRight, interestedStamp]}>
              <Text style={[styles.stampText, { color: tokens.color.success }]}>INTERESTED</Text>
            </Animated.View>
            <Animated.View style={[styles.stamp, styles.stampLeft, passStamp]}>
              <Text style={[styles.stampText, { color: tokens.color.danger }]}>PASS</Text>
            </Animated.View>
            <Animated.View style={[styles.stamp, styles.stampTop, priorityStamp]}>
              <Text style={[styles.stampText, { color: tokens.color.accent }]}>PRIORITY</Text>
            </Animated.View>
          </Animated.View>
        </GestureDetector>,
      );
    } else {
      stack.push(
        <View
          key={key}
          style={[
            styles.cardWrap,
            { transform: [{ scale: 1 - depth * 0.04 }, { translateY: depth * 12 }] },
          ]}
        >
          {renderCard(item)}
        </View>,
      );
    }
  }

  return <View style={styles.container}>{stack}</View>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  cardWrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  stamp: {
    position: 'absolute',
    top: tokens.space.xl,
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.xs,
    borderWidth: 3,
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.bg,
  },
  stampRight: {
    left: tokens.space.xl,
    borderColor: tokens.color.success,
    transform: [{ rotate: '-12deg' }],
  },
  stampLeft: {
    right: tokens.space.xl,
    borderColor: tokens.color.danger,
    transform: [{ rotate: '12deg' }],
  },
  stampTop: {
    alignSelf: 'center',
    top: tokens.space.xxl,
    borderColor: tokens.color.accent,
  },
  stampText: { ...typography.title, fontWeight: '800', letterSpacing: 1 },
});

// Generic forwardRef wrapper (preserves the item type T for callers).
export const SwipeDeck = forwardRef(SwipeDeckInner) as <T>(
  props: SwipeDeckProps<T> & { ref?: Ref<SwipeDeckHandle> },
) => ReactElement;
