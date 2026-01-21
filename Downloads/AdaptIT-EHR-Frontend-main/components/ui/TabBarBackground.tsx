// components/ui/TabBarBackground.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';

type Props = { style?: any };

// 🔧 give a default {} so props is never undefined
export default function TabBarBackground({ style }: Props = {}) {
  return (
    <View style={[StyleSheet.absoluteFill, style, { backgroundColor: 'transparent' }]} />
  );
}
