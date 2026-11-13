// components/ui/app-toast.tsx — ekranın üstünde birkaç saniye görünüp kaybolan kısa bildirim.
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CheckIcon } from '../../lib/icons';
import { useTheme } from '../../lib/theme';
import { Text } from './text';

export type ToastAction = { label: string; onPress: () => void };

export type ToastOptions = {
  message: string;
  action?: ToastAction;
};

type Props = {
  toast: (ToastOptions & { key: number }) | null;
  onHide: () => void;
};

const VISIBLE_MS = 2600;
const ACTION_VISIBLE_MS = 3600;

export function AppToast({ toast, onHide }: Props) {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return;
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    const timer = setTimeout(
      () => {
        Animated.timing(anim, { toValue: 0, duration: 180, useNativeDriver: true }).start(({ finished }) => {
          if (finished) onHide();
        });
      },
      toast.action ? ACTION_VISIBLE_MS : VISIBLE_MS,
    );
    return () => clearTimeout(timer);
  }, [toast, anim, onHide]);

  if (!toast) return null;

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] });

  return (
    <View pointerEvents="box-none" style={[styles.host, { top: insets.top + 8 }]}>
      <Animated.View
        style={[
          styles.toast,
          { backgroundColor: c.elevated, borderColor: c.border, opacity: anim, transform: [{ translateY }] },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: c.brandSoft }]}>
          <CheckIcon color={c.brand} size={16} strokeWidth={2.4} />
        </View>
        <Text style={[styles.message, { color: c.text, fontFamily: theme.font.medium }]} numberOfLines={2}>
          {toast.message}
        </Text>
        {toast.action ? (
          <Pressable
            hitSlop={10}
            onPress={() => {
              toast.action!.onPress();
              onHide();
            }}
          >
            <Text style={[styles.action, { color: c.brand, fontFamily: theme.font.bold }]}>
              {toast.action.label}
            </Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'stretch',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  iconWrap: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  message: { flex: 1, fontSize: 14, lineHeight: 19 },
  action: { fontSize: 14 },
});
