import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { AppText } from './app-text';

export interface SnackbarOptions {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface SnackbarApi {
  show: (options: SnackbarOptions | string) => void;
}

const SnackbarContext = createContext<SnackbarApi>({ show: () => undefined });

const HIDE_AFTER = 3000;
/** Alt menünün üstünde durması için alttan boşluk (menü 64 px + 16 px) */
const BOTTOM_OFFSET = 80;

const slideIn = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 72 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }], easing: Easing.bezier(0.05, 0.7, 0.1, 1) },
}).duration(400);
const slideOut = new Keyframe({
  0: { opacity: 1, transform: [{ translateY: 0 }] },
  100: { opacity: 0, transform: [{ translateY: 72 }], easing: Easing.bezier(0.3, 0, 0.8, 0.15) },
}).duration(250);

/**
 * Kısa bildirim: alttan kayarak gelir, 3 sn sonra kayıp gider.
 * Kök yerleşimde bir kez kurulur; ekranlarda: const snackbar = useSnackbar(); snackbar.show('Kaydedildi');
 */
export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<(SnackbarOptions & { id: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  const show = useCallback((options: SnackbarOptions | string) => {
    const o = typeof options === 'string' ? { message: options } : options;
    seq.current += 1;
    setCurrent({ ...o, id: seq.current });
  }, []);

  useEffect(() => {
    if (!current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCurrent(null), HIDE_AFTER);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [current]);

  const api = useMemo(() => ({ show }), [show]);

  return (
    <SnackbarContext.Provider value={api}>
      {children}
      {current ? (
        <SnackbarView key={current.id} options={current} onDismiss={() => setCurrent(null)} />
      ) : null}
    </SnackbarContext.Provider>
  );
}

export const useSnackbar = () => useContext(SnackbarContext);

function SnackbarView({ options, onDismiss }: { options: SnackbarOptions; onDismiss: () => void }) {
  const { colors, spacing, radius, shadow } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.host, { bottom: insets.bottom + BOTTOM_OFFSET }]}>
      <Animated.View
        entering={slideIn}
        exiting={slideOut}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.bar,
          {
            backgroundColor: colors.inverseSurface,
            borderRadius: radius.md,
            paddingLeft: spacing.lg,
            marginHorizontal: spacing.lg,
          },
          shadow.float ? { boxShadow: shadow.float } : null,
        ]}
      >
        <AppText style={[styles.text, { color: colors.inverseText }]}>{options.message}</AppText>
        {options.actionLabel ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              options.onAction?.();
              onDismiss();
            }}
            style={[styles.action, { paddingHorizontal: spacing.md }]}
          >
            <AppText variant="label" style={{ color: colors.primaryContainer }}>
              {options.actionLabel}
            </AppText>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0 },
  bar: { minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingRight: 4 },
  text: { flex: 1, paddingVertical: 12 },
  action: { height: 48, justifyContent: 'center' },
});
