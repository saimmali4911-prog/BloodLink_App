import { ActivityIndicator, Pressable, Text } from "react-native";

const VARIANTS = {
  primary: { box: "bg-primary active:bg-primary-dark", text: "text-white" },
  success: { box: "bg-success active:opacity-90", text: "text-white" },
  outline: {
    box: "border border-primary bg-white active:bg-soft",
    text: "text-primary",
  },
  outlineSuccess: {
    box: "border border-success bg-white active:bg-success-soft",
    text: "text-success",
  },
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

type Props = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: "md" | "sm";
  loading?: boolean;
  disabled?: boolean;
};

export function PrimaryButton({
  title,
  onPress,
  variant = "primary",
  size = "md",
  loading,
  disabled,
}: Props) {
  const inactive = !!disabled || !!loading;
  const v = VARIANTS[variant];
  const box = disabled ? "bg-line" : v.box;
  const text = disabled ? "text-muted" : v.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      className={`items-center justify-center rounded-2xl ${
        size === "md" ? "h-14" : "h-11"
      } ${box} ${loading ? "opacity-70" : ""}`}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text
          className={`font-bold ${size === "md" ? "text-base" : "text-sm"} ${text}`}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}
