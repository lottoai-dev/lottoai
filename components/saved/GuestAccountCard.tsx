// components/saved/GuestAccountCard.tsx — Kolonlarım'da misafire hesap önerisi (kapatılabilir).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton } from '../ui/app-button';
import { Surface } from '../ui/surface';
import { Text } from '../ui/text';
import { STORAGE_KEYS } from '../../constants/storage-keys';
import type { AppTheme } from '../../constants/theme';
import { track } from '../../lib/analytics';
import { softHaptic } from '../../lib/haptics';
import { CloseIcon, LotaMark } from '../../lib/icons';
import { useTheme } from '../../lib/theme';

/** Yalnızca misafir ve en az bir kayıtlı kolon varken gösterilir. */
export function GuestAccountCard({ visible }: { visible: boolean }) {
  const theme = useTheme();
  const c = theme.colors;
  const s = useMemo(() => makeStyles(theme), [theme]);
  const router = useRouter();
  const [dismissed, setDismissed] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.GUEST_ACCOUNT_CARD_DISMISSED)
      .then((v) => setDismissed(v === '1'))
      .catch(() => setDismissed(false));
  }, []);

  const show = visible && dismissed === false;

  useEffect(() => {
    if (show) track({ name: 'account_card', props: { action: 'shown' } });
  }, [show]);

  if (!show) return null;

  const onCreate = () => {
    track({ name: 'account_card', props: { action: 'tapped' } });
    track({ name: 'login_prompted', props: { from: 'account_card' } });
    router.push('/login?mode=register' as never);
  };

  const onDismiss = () => {
    softHaptic();
    track({ name: 'account_card', props: { action: 'dismissed' } });
    setDismissed(true);
    AsyncStorage.setItem(STORAGE_KEYS.GUEST_ACCOUNT_CARD_DISMISSED, '1').catch(() => {});
  };

  return (
    <Surface style={s.card}>
      <View style={s.row}>
        <View style={[s.icon, { backgroundColor: c.brandSoft }]}>
          <LotaMark color={c.brand} size={22} />
        </View>
        <View style={s.texts}>
          <Text style={s.title}>Ücretsiz hesap oluştur</Text>
          <Text style={s.desc}>
            Lota AI, filtreli kolon ve geçmiş performans hesapla açılır. Kaydettiğin kolonlar bu telefonda kalır.
          </Text>
        </View>
        <Pressable onPress={onDismiss} hitSlop={10} accessibilityLabel="Kapat" style={s.close}>
          <CloseIcon color={c.text3} size={18} />
        </Pressable>
      </View>
      <AppButton label="Hesap oluştur" size="sm" onPress={onCreate} />
    </Surface>
  );
}

function makeStyles(theme: AppTheme) {
  const { colors: c, spacing, typography: ty } = theme;
  return StyleSheet.create({
    card: { marginHorizontal: spacing.xl, marginBottom: spacing.lg, padding: spacing.lg, gap: spacing.md },
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
    icon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
    texts: { flex: 1, gap: 2 },
    title: { ...ty.title, color: c.text },
    desc: { ...ty.caption, color: c.text2, lineHeight: 17 },
    close: { paddingTop: 2 },
  });
}
