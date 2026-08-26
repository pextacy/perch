import { StyleSheet, View, type ColorValue } from 'react-native';

import { tokens } from '../theme/tokens';

export type TabName = 'discover' | 'matches' | 'chats' | 'activity' | 'profile';

type TabIconProps = {
  name: TabName;
  color: ColorValue;
  focused: boolean;
};

// Tab bar iconography, hand-built from primitives (no icon font / SVG dependency).
// One consistent 2px outline language; the active state is carried by tint + a
// slightly heavier stroke. Each glyph encodes its surface: a deck of cards, two
// linked rings, a chat bubble, an activity histogram, a person.
export function TabIcon({ name, color, focused }: TabIconProps) {
  const sw = focused ? 2.4 : 2;
  switch (name) {
    case 'discover':
      return (
        <View style={styles.box}>
          <View
            style={[
              styles.card,
              { borderColor: color, borderWidth: sw, opacity: 0.45 },
              styles.cardBack,
            ]}
          />
          <View style={[styles.card, { borderColor: color, borderWidth: sw }, styles.cardFront]} />
        </View>
      );
    case 'matches':
      return (
        <View style={styles.box}>
          <View style={[styles.ring, { borderColor: color, borderWidth: sw, left: 1 }]} />
          <View style={[styles.ring, { borderColor: color, borderWidth: sw, right: 1 }]} />
        </View>
      );
    case 'chats':
      return (
        <View style={styles.box}>
          <View style={[styles.bubble, { borderColor: color, borderWidth: sw }]} />
          <View
            style={[
              styles.tail,
              { borderColor: color, borderLeftWidth: sw, borderBottomWidth: sw },
            ]}
          />
        </View>
      );
    case 'activity':
      return (
        <View style={[styles.box, styles.bars]}>
          <View style={[styles.bar, { backgroundColor: color, height: 8 }]} />
          <View style={[styles.bar, { backgroundColor: color, height: 14 }]} />
          <View style={[styles.bar, { backgroundColor: color, height: 19 }]} />
        </View>
      );
    case 'profile':
    default:
      return (
        <View style={[styles.box, styles.person]}>
          <View style={[styles.head, { borderColor: color, borderWidth: sw }]} />
          <View style={[styles.shoulders, { borderColor: color, borderWidth: sw }]} />
        </View>
      );
  }
}

const styles = StyleSheet.create({
  box: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  // discover — deck of cards
  card: { position: 'absolute', borderRadius: 3 },
  cardBack: { width: 11, height: 15, right: 3, top: 1, transform: [{ rotate: '11deg' }] },
  cardFront: { width: 13, height: 17, left: 3, bottom: 1 },
  // matches — two linked rings
  ring: { position: 'absolute', width: 13, height: 13, borderRadius: tokens.radius.pill, top: 5 },
  // chats — speech bubble with a tail
  bubble: { width: 20, height: 15, borderRadius: 6, marginBottom: 5 },
  tail: {
    position: 'absolute',
    width: 7,
    height: 7,
    left: 5,
    bottom: 2,
    transform: [{ rotate: '45deg' }],
  },
  // activity — histogram
  bars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3 },
  bar: { width: 4, borderRadius: 2 },
  // profile — person
  person: { overflow: 'hidden' },
  head: { width: 9, height: 9, borderRadius: tokens.radius.pill, marginTop: 1 },
  shoulders: {
    width: 18,
    height: 13,
    borderTopLeftRadius: tokens.radius.pill,
    borderTopRightRadius: tokens.radius.pill,
    marginTop: 1,
    marginBottom: -3,
  },
});
