// components/ui/ThemedText.tsx (reference shape)
import { Text, TextProps } from 'react-native';
import { useThemeColor } from '@/hooks/useThemeColor';

type TextType = 'default' | 'defaultSemiBold' | 'subtitle' | 'title' | 'caption';

export default function ThemedText({ style, children, ...rest }: TextProps & { type?: TextType }) {
  const color = useThemeColor('text');
  return (
    <Text
      {...rest}
      style={[{ color, fontSize: 14 }, style]}
    >
      {children}
    </Text>
  );
}
