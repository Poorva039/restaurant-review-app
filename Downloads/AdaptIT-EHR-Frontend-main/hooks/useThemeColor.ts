import { Colors, ColorKey } from '@/constants/Colors';

// Always light (exact UI match). If you later want a toggle,
// replace 'light' with a state/ctx value.
export function useThemeColor(key: ColorKey): string {
  return Colors.light[key];
}
