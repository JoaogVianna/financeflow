import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { useTheme } from '../theme/theme';
import { BrandMark, BrandWordmark } from './BrandMark';
import { Label, Screen, Title } from './ui';

export function AuthLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 900;
  if (!desktop)
    return (
      <Screen style={{ paddingHorizontal: 22, paddingTop: 10 }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'center',
              gap: 25,
              paddingVertical: 24,
              width: '100%',
              maxWidth: 480,
              alignSelf: 'center',
            }}
            keyboardShouldPersistTaps="handled"
          >
            <BrandWordmark />
            <View style={{ gap: 7 }}>
              <Title>{title}</Title>
              <Label muted>{description}</Label>
            </View>
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </Screen>
    );
  return (
    <Screen style={{ padding: 0 }}>
      <View style={{ flex: 1, flexDirection: 'row', padding: 24, gap: 24 }}>
        <View
          style={{
            flex: 1,
            minWidth: 360,
            maxWidth: 770,
            borderRadius: 26,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.line,
            padding: width > 1400 ? 56 : 38,
            justifyContent: 'space-between',
            overflow: 'hidden',
          }}
        >
          <BrandWordmark />
          <View style={{ gap: 22, maxWidth: 560 }}>
            <View
              style={{ width: 54, height: 4, borderRadius: 3, backgroundColor: colors.green }}
            />
            <Title>Mais clareza para cada escolha.</Title>
            <Label muted style={{ fontSize: 18, lineHeight: 28 }}>
              Organize sua vida financeira com uma visão simples, cuidadosa e feita para acompanhar
              seus planos.
            </Label>
          </View>
          <View
            style={{
              height: 170,
              justifyContent: 'flex-end',
              flexDirection: 'row',
              alignItems: 'flex-end',
              gap: 10,
              paddingHorizontal: 8,
            }}
            accessible={false}
          >
            {[34, 58, 46, 86, 68, 112, 94, 136].map((height, index) => (
              <View
                key={index}
                style={{
                  flex: 1,
                  maxWidth: 38,
                  height,
                  borderRadius: 8,
                  backgroundColor: index === 7 ? colors.green : colors.soft,
                  borderWidth: 1,
                  borderColor: colors.line,
                }}
              />
            ))}
            <View
              style={{
                position: 'absolute',
                left: '8%',
                right: '8%',
                top: 50,
                height: 1,
                backgroundColor: colors.line,
              }}
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            <BrandMark size={30} />
            <Label muted style={{ fontSize: 13 }}>
              Finanças em equilíbrio, no seu ritmo.
            </Label>
          </View>
        </View>
        <View
          style={{
            flex: 1,
            minWidth: 360,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 24,
          }}
        >
          <View style={{ width: '100%', maxWidth: 480, gap: 28 }}>
            <View style={{ gap: 7 }}>
              <Label
                style={{
                  color: colors.accent,
                  fontWeight: '700',
                  fontSize: 12,
                  letterSpacing: 1,
                  textTransform: 'uppercase',
                }}
              >
                Bem-vindo ao FinanceFlow
              </Label>
              <Title>{title}</Title>
              <Label muted>{description}</Label>
            </View>
            {children}
          </View>
        </View>
      </View>
    </Screen>
  );
}
