import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/theme';

export type GlyphName =
  | 'home'
  | 'transactions'
  | 'reports'
  | 'goals'
  | 'budgets'
  | 'categories'
  | 'profile'
  | 'wallet'
  | 'income'
  | 'expense'
  | 'trend'
  | 'calendar'
  | 'search'
  | 'eye'
  | 'plus'
  | 'arrow'
  | 'menu'
  | 'check'
  | 'sparkle'
  | 'mail'
  | 'lock'
  | 'person';

type GlyphProps = {
  name: GlyphName;
  size?: number;
  color?: string;
};

export function Glyph({ name, size = 20, color }: GlyphProps) {
  const { colors } = useTheme();
  const ink = color ?? colors.muted;
  const scale = size / 24;

  const segment = (x1: number, y1: number, x2: number, y2: number, key: string, thickness = 2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy) * scale;

    return (
      <View
        key={key}
        style={{
          position: 'absolute',
          left: ((x1 + x2) / 2) * scale - length / 2,
          top: ((y1 + y2) / 2) * scale - (thickness * scale) / 2,
          width: length,
          height: thickness * scale,
          borderRadius: 2 * scale,
          backgroundColor: ink,
          transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
        }}
      />
    );
  };

  const ring = (
    left: number,
    top: number,
    width: number,
    height: number,
    key: string,
    border = 2,
  ) => (
    <View
      key={key}
      style={{
        position: 'absolute',
        left: left * scale,
        top: top * scale,
        width: width * scale,
        height: height * scale,
        borderRadius: (Math.min(width, height) * scale) / 2,
        borderWidth: border * scale,
        borderColor: ink,
      }}
    />
  );

  const box = (
    left: number,
    top: number,
    width: number,
    height: number,
    key: string,
    radius = 3,
  ) => (
    <View
      key={key}
      style={{
        position: 'absolute',
        left: left * scale,
        top: top * scale,
        width: width * scale,
        height: height * scale,
        borderRadius: radius * scale,
        borderWidth: 2 * scale,
        borderColor: ink,
      }}
    />
  );

  let shapes: ReactNode[] = [];

  switch (name) {
    case 'home':
      shapes = [
        segment(3, 11, 12, 3, 'roof-a'),
        segment(12, 3, 21, 11, 'roof-b'),
        box(6, 10, 12, 11, 'house', 1),
        segment(12, 15, 12, 21, 'door'),
      ];
      break;
    case 'transactions':
      shapes = [
        segment(4, 8, 20, 8, 'line-a'),
        segment(16, 4, 20, 8, 'head-a'),
        segment(16, 12, 20, 8, 'head-b'),
        segment(20, 16, 4, 16, 'line-b'),
        segment(4, 16, 8, 12, 'head-c'),
        segment(4, 16, 8, 20, 'head-d'),
      ];
      break;
    case 'reports':
      shapes = [
        segment(3, 21, 21, 21, 'base'),
        <View
          key="bar-a"
          style={{
            position: 'absolute',
            left: 5 * scale,
            top: 13 * scale,
            width: 4 * scale,
            height: 8 * scale,
            borderRadius: 2 * scale,
            backgroundColor: ink,
          }}
        />,
        <View
          key="bar-b"
          style={{
            position: 'absolute',
            left: 10 * scale,
            top: 8 * scale,
            width: 4 * scale,
            height: 13 * scale,
            borderRadius: 2 * scale,
            backgroundColor: ink,
          }}
        />,
        <View
          key="bar-c"
          style={{
            position: 'absolute',
            left: 15 * scale,
            top: 4 * scale,
            width: 4 * scale,
            height: 17 * scale,
            borderRadius: 2 * scale,
            backgroundColor: ink,
          }}
        />,
      ];
      break;
    case 'goals':
      shapes = [
        ring(3, 3, 18, 18, 'outer'),
        ring(7, 7, 10, 10, 'middle'),
        ring(10, 10, 4, 4, 'center', 1.5),
      ];
      break;
    case 'budgets':
      shapes = [
        box(4, 3, 16, 18, 'sheet', 2),
        segment(8, 9, 16, 9, 'row-a', 1.6),
        segment(8, 13, 16, 13, 'row-b', 1.6),
        segment(8, 17, 14, 17, 'row-c', 1.6),
      ];
      break;
    case 'categories':
      shapes = [
        segment(12, 3, 21, 12, 'tag-a'),
        segment(21, 12, 12, 21, 'tag-b'),
        segment(12, 21, 3, 12, 'tag-c'),
        segment(3, 12, 12, 3, 'tag-d'),
        ring(9, 9, 6, 6, 'tag-hole', 1.5),
      ];
      break;
    case 'profile':
    case 'person':
      shapes = [
        ring(8, 3, 8, 8, 'head'),
        <View
          key="body"
          style={{
            position: 'absolute',
            left: 3 * scale,
            top: 13 * scale,
            width: 18 * scale,
            height: 9 * scale,
            borderWidth: 2 * scale,
            borderColor: ink,
            borderBottomWidth: 0,
            borderTopLeftRadius: 12 * scale,
            borderTopRightRadius: 12 * scale,
          }}
        />,
      ];
      break;
    case 'wallet':
      shapes = [
        box(3, 6, 18, 14, 'wallet', 3),
        segment(4, 10, 20, 10, 'wallet-flap', 1.5),
        ring(15, 12, 3, 3, 'wallet-dot', 1.5),
      ];
      break;
    case 'income':
      shapes = [
        segment(12, 20, 12, 4, 'shaft'),
        segment(12, 4, 6, 10, 'head-a'),
        segment(12, 4, 18, 10, 'head-b'),
        segment(5, 20, 19, 20, 'baseline', 1.5),
      ];
      break;
    case 'expense':
      shapes = [
        segment(12, 4, 12, 20, 'shaft'),
        segment(12, 20, 6, 14, 'head-a'),
        segment(12, 20, 18, 14, 'head-b'),
        segment(5, 4, 19, 4, 'baseline', 1.5),
      ];
      break;
    case 'trend':
      shapes = [
        segment(3, 19, 9, 13, 'trend-a'),
        segment(9, 13, 13, 16, 'trend-b'),
        segment(13, 16, 21, 6, 'trend-c'),
        segment(15, 6, 21, 6, 'head-a'),
        segment(21, 6, 21, 12, 'head-b'),
      ];
      break;
    case 'calendar':
      shapes = [
        box(3, 5, 18, 16, 'calendar'),
        segment(3, 10, 21, 10, 'top', 1.5),
        segment(8, 3, 8, 7, 'bind-a'),
        segment(16, 3, 16, 7, 'bind-b'),
        ring(7, 13, 2, 2, 'dot-a', 1),
        ring(12, 13, 2, 2, 'dot-b', 1),
        ring(7, 17, 2, 2, 'dot-c', 1),
      ];
      break;
    case 'search':
      shapes = [ring(3, 3, 14, 14, 'lens'), segment(15, 15, 22, 22, 'handle', 2.5)];
      break;
    case 'eye':
      shapes = [
        <View
          key="eye-shape"
          style={{
            position: 'absolute',
            left: 2 * scale,
            top: 6 * scale,
            width: 20 * scale,
            height: 12 * scale,
            borderWidth: 2 * scale,
            borderColor: ink,
            borderRadius: 12 * scale,
          }}
        />,
        ring(9, 9, 6, 6, 'pupil', 1.5),
      ];
      break;
    case 'plus':
      shapes = [segment(12, 4, 12, 20, 'vertical', 2.5), segment(4, 12, 20, 12, 'horizontal', 2.5)];
      break;
    case 'arrow':
      shapes = [
        segment(3, 12, 20, 12, 'shaft'),
        segment(14, 6, 20, 12, 'head-a'),
        segment(14, 18, 20, 12, 'head-b'),
      ];
      break;
    case 'menu':
      shapes = [
        segment(4, 6, 20, 6, 'menu-a'),
        segment(4, 12, 20, 12, 'menu-b'),
        segment(4, 18, 20, 18, 'menu-c'),
      ];
      break;
    case 'check':
      shapes = [segment(4, 13, 10, 19, 'check-a', 2.5), segment(10, 19, 21, 5, 'check-b', 2.5)];
      break;
    case 'sparkle':
      shapes = [
        segment(12, 3, 12, 21, 'spark-a'),
        segment(3, 12, 21, 12, 'spark-b'),
        segment(6, 6, 18, 18, 'spark-c', 1.5),
        segment(18, 6, 6, 18, 'spark-d', 1.5),
      ];
      break;
    case 'mail':
      shapes = [
        box(3, 5, 18, 14, 'mail', 2),
        segment(4, 7, 12, 13, 'flap-a'),
        segment(20, 7, 12, 13, 'flap-b'),
      ];
      break;
    case 'lock':
      shapes = [
        box(5, 11, 14, 11, 'lock-body', 2),
        segment(8, 11, 8, 8, 'shackle-a'),
        segment(8, 8, 16, 8, 'shackle-b'),
        segment(16, 8, 16, 11, 'shackle-c'),
        ring(10, 14, 4, 4, 'keyhole', 1.4),
      ];
      break;
  }

  return (
    <View accessible={false} style={{ width: size, height: size, position: 'relative' }}>
      {shapes}
    </View>
  );
}

export function CategoryMark({
  icon,
  color,
  size = 18,
}: {
  icon: string;
  color: string;
  size?: number;
}) {
  const aliases: Record<string, GlyphName> = {
    tag: 'categories',
    category: 'categories',
    home: 'home',
    house: 'home',
    car: 'transactions',
    transport: 'transactions',
    food: 'wallet',
    restaurant: 'wallet',
    salary: 'income',
    income: 'income',
    expense: 'expense',
    health: 'sparkle',
    heart: 'sparkle',
    travel: 'arrow',
    education: 'reports',
    shopping: 'wallet',
    leisure: 'sparkle',
  };

  return (
    <Glyph name={aliases[icon.toLocaleLowerCase()] ?? 'categories'} size={size} color={color} />
  );
}

export function Screen({ children, style }: { children: ReactNode; style?: object }) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }, style]}>
      {children}
    </SafeAreaView>
  );
}

export function Label({
  children,
  muted = false,
  style,
  onPress,
  accessibilityLabel,
  numberOfLines,
}: {
  children: ReactNode;
  muted?: boolean;
  style?: object;
  onPress?: () => void;
  accessibilityLabel?: string;
  numberOfLines?: number;
}) {
  const { colors } = useTheme();
  return (
    <Text
      onPress={onPress}
      numberOfLines={numberOfLines}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
      style={[{ color: muted ? colors.muted : colors.text, fontSize: 15, lineHeight: 22 }, style]}
    >
      {children}
    </Text>
  );
}

export function Title({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <Text
      style={{
        fontSize: 30,
        fontWeight: '800',
        color: colors.text,
        letterSpacing: -0.8,
        lineHeight: 38,
      }}
    >
      {children}
    </Text>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }, style]}>
      {children}
    </View>
  );
}

export function Field({
  label,
  leadingIcon,
  ...props
}: TextInputProps & { label: string; leadingIcon?: GlyphName }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Label style={{ fontSize: 13, fontWeight: '600' }} muted>
        {label}
      </Label>
      <View
        style={{
          height: 54,
          borderWidth: 1,
          borderRadius: 12,
          borderColor: colors.line,
          backgroundColor: colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 14,
          gap: 10,
        }}
      >
        {leadingIcon ? <Glyph name={leadingIcon} size={18} /> : null}
        <TextInput
          placeholderTextColor={colors.muted}
          selectionColor={colors.green}
          {...props}
          style={[
            {
              flex: 1,
              height: 52,
              paddingHorizontal: leadingIcon ? 0 : 1,
              fontSize: 16,
              color: colors.text,
            },
            props.style,
          ]}
        />
      </View>
    </View>
  );
}

export function Action({
  title,
  onPress,
  secondary = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const primaryText = colors.green === '#047857' ? '#FFFFFF' : '#07120D';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.action,
        {
          backgroundColor: secondary ? colors.surface : colors.green,
          borderColor: secondary ? colors.line : colors.green,
          opacity: disabled ? 0.55 : pressed ? 0.82 : 1,
          transform: [{ scale: pressed && !disabled ? 0.99 : 1 }],
        },
      ]}
    >
      <Text
        style={{ color: secondary ? colors.text : primaryText, fontWeight: '700', fontSize: 15 }}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export function PageHeading({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 20,
        flexWrap: 'wrap',
        marginBottom: 8,
      }}
    >
      <View style={{ gap: 4, flexShrink: 1 }}>
        {eyebrow ? (
          <Label
            style={{
              color: colors.accent,
              fontWeight: '700',
              fontSize: 12,
              letterSpacing: 1.1,
              textTransform: 'uppercase',
            }}
          >
            {eyebrow}
          </Label>
        ) : null}
        <Title>{title}</Title>
        {subtitle ? <Label muted>{subtitle}</Label> : null}
      </View>
      {children}
    </View>
  );
}

export function Busy() {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="progressbar" style={{ padding: 28, alignItems: 'center' }}>
      <ActivityIndicator color={colors.green} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20, paddingTop: 18 },
  card: { borderRadius: 18, borderWidth: 1, padding: 20, gap: 14 },
  input: { height: 54, borderWidth: 1, borderRadius: 12, paddingHorizontal: 15, fontSize: 16 },
  action: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
