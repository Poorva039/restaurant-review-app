// components/ui/ThemedButton.tsx
import React from "react";
import {
  Pressable,
  StyleProp,
  ViewStyle,
  TextStyle,
} from "react-native";
import { useThemeColor } from "@/hooks/useThemeColor";
import ThemedText from "./ThemedText";

type CoreVariant = "primary" | "secondary" | "outline" | "danger";
// allow legacy names
type VariantProp = CoreVariant | "positive";

type CoreSize = "sm" | "md" | "lg";
// allow legacy names
type SizeProp = CoreSize | "small" | "medium" | "large";

export interface ThemedButtonProps {
  // NEW/legacy friendly:
  children?: React.ReactNode;       // supports <ThemedButton>Label</ThemedButton>
  title?: string;                   // supports <ThemedButton title="Label" />
  onPress?: () => void;
  disabled?: boolean;
  fullWidth?: boolean;

  // styling
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;

  // theme variants (both accepted)
  variant?: CoreVariant;
  type?: VariantProp;

  // sizes (both accepted)
  size?: SizeProp;
}

const radius = { sm: 8, md: 12, lg: 16, xl: 22 };
const spacing = { xs: 6, sm: 10, md: 14, lg: 18 };

function normalizeVariant(v?: VariantProp): CoreVariant {
  if (!v) return "primary";
  if (v === "positive") return "primary";
  return v as CoreVariant;
}

function normalizeSize(s?: SizeProp): CoreSize {
  if (!s) return "md";
  if (s === "small") return "sm";
  if (s === "medium") return "md";
  if (s === "large") return "lg";
  return s as CoreSize;
}

export const ThemedButton: React.FC<ThemedButtonProps> = ({
  children,
  title,
  onPress,
  disabled,
  fullWidth,
  style,
  textStyle,
  leftIcon,
  rightIcon,
  variant,
  type,      // legacy alias
  size,
}) => {
  // theme colors
  const primary = useThemeColor("primary");
  const primarySoft = useThemeColor("primarySoft");
  const disabledColor = useThemeColor("disabled");
  const danger = useThemeColor("danger");
  const shadow = useThemeColor("shadow");

  const v = normalizeVariant(variant ?? type);
  const sz = normalizeSize(size);

  const paddings = { sm: { py: 8, px: 12 }, md: { py: 12, px: 16 }, lg: { py: 16, px: 22 } }[sz];

  const palette: Record<CoreVariant, { bg?: string; border?: string; bw: number; text: string }> = {
    primary:   { bg: disabled ? disabledColor : primary, border: primary, bw: 0, text: "#FFFFFF" },
    secondary: { bg: primarySoft, border: primarySoft, bw: 0, text: primary },
    outline:   { bg: "transparent", border: primary, bw: 1, text: primary },
    danger:    { bg: danger, border: danger, bw: 0, text: "#FFFFFF" },
  };

  const p = palette[v];

  // prefer children if provided; else fall back to title
  const label: React.ReactNode =
    children ?? (title ?? "");

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ([
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: paddings.py,
          paddingHorizontal: paddings.px,
          borderRadius: radius.xl,      // pill like your UI
          backgroundColor: p.bg,
          borderWidth: p.bw,
          borderColor: p.border,
          minHeight: 44,
          width: fullWidth ? "100%" : undefined,
          opacity: pressed ? 0.9 : 1,
          shadowColor: shadow,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 1,
          shadowRadius: 12,
          elevation: 6,
        } as ViewStyle,
        style,
      ])}
    >
      {leftIcon ?? null}

      {typeof label === "string" || typeof label === "number" ? (
        <ThemedText
          style={[{ marginHorizontal: spacing.xs, color: p.text, fontWeight: "600" }, textStyle]}
          type="defaultSemiBold"
        >
          {label}
        </ThemedText>
      ) : (
        // if custom ReactNode provided as children, render as-is
        label
      )}

      {rightIcon ?? null}
    </Pressable>
  );
};

export default ThemedButton;
