import { View } from "react-native";

type Props = {
  value: number;
  max: number;
  trackClassName?: string;
  fillClassName?: string;
};

export function ProgressBar({
  value,
  max,
  trackClassName = "bg-soft",
  fillClassName = "bg-success",
}: Props) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <View className={`h-2 overflow-hidden rounded-full ${trackClassName}`}>
      <View
        className={`h-full rounded-full ${fillClassName}`}
        style={{ width: `${pct}%` }}
      />
    </View>
  );
}
