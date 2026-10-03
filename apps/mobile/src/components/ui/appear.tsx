import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { enter } from './animations';

export interface AppearProps {
  children: ReactNode;
  /** Listedeki sırası: her öğe 40 ms sonra gelir (ilk 12 öğe) */
  index?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Ekran ilk açıldığında içerik 12 px aşağıdan kayarak belirir.
 * Liste ve ızgaralarda her öğeyi index ile sarın: <Appear index={i}>…</Appear>
 * Yalnızca ilk çizimde oynar; kaydırırken veya yeniden çizimde tekrar etmez.
 */
export function Appear({ children, index = 0, style }: AppearProps) {
  return (
    <Animated.View entering={enter.rise(index)} style={style}>
      {children}
    </Animated.View>
  );
}
