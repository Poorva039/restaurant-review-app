// components/ui/ThemedTextInput.tsx
import React, { useState } from 'react';
import { View, TextInput, TextInputProps, ViewStyle } from 'react-native';
import { useThemeColor } from '@/hooks/useThemeColor';
import ThemedText from './ThemedText';

interface Props extends TextInputProps {
  label?: string;
  errorText?: string;
  containerStyle?: ViewStyle;
  left?: React.ReactNode;
  right?: React.ReactNode;
}

const radius = { lg: 16 };
const spacing = { xs: 6, sm: 10 };

export default function ThemedTextInput({
  label,
  errorText,
  containerStyle,
  left,
  right,
  style,
  ...rest
}: Props) {
  const [focused, setFocused] = useState(false);
  const text = useThemeColor('text');
  const muted = useThemeColor('textMuted');
  const inputBg = useThemeColor('inputBg');
  const placeholder = useThemeColor('inputPlaceholder');
  const border = useThemeColor('border');
  const primary = useThemeColor('primary');

  return (
    <View style={containerStyle}>
      {label ? (
        <ThemedText style={{ marginBottom: spacing.xs, color: text }} type="subtitle">
          {label}
        </ThemedText>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: inputBg,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: focused ? primary : border,
          paddingHorizontal: spacing.sm,
          minHeight: 46,
        }}
      >
        {left}
        <TextInput
          {...rest}
          onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
          placeholderTextColor={placeholder}
          style={[
            {
              flex: 1,
              color: text,
              paddingVertical: 10,
              outlineStyle: 'none' as any, // RN Web remove blue ring
            },
            style,
          ]}
        />
        {right}
      </View>

      {errorText ? (
        <ThemedText type="caption" style={{ marginTop: 6, color: useThemeColor('danger') }}>
          {errorText}
        </ThemedText>
      ) : null}
    </View>
  );
}
