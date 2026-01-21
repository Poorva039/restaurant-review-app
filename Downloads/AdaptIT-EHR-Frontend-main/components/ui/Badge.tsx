// components/ui/Badge.tsx
import React from 'react';
import { View, ViewStyle } from 'react-native';
import { useThemeColor } from '@/hooks/useThemeColor';
import ThemedText from './ThemedText';

interface Props {
  label: string;
  tone?: 'success' | 'info' | 'warning' | 'danger';
  style?: ViewStyle;
}

export default function Badge({ label, tone = 'success', style }: Props) {
  const bg = {
    success: useThemeColor('successSoft'),
    info: useThemeColor('primarySoft'),
    warning: '#FFF6E6',
    danger: '#FCE8E8',
  }[tone];
  const fg = {
    success: useThemeColor('success'),
    info: useThemeColor('info'),
    warning: useThemeColor('warning'),
    danger: useThemeColor('danger'),
  }[tone];

  return (
    <View style={[{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: bg }, style]}>
      <ThemedText style={{ color: fg, fontWeight: '600', fontSize: 12 }}> {label} </ThemedText>
    </View>
  );
}
