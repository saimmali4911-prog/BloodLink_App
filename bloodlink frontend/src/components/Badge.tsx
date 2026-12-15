import { Text, View } from "react-native";

const TONES = {
  urgent: { box: "bg-primary", text: "text-white" },
  success: { box: "bg-success-soft", text: "text-success" },
  warn: { box: "bg-warn-soft", text: "text-warn" },
  neutral: { box: "bg-line/60", text: "text-muted" },
} as const;

export type BadgeTone = keyof typeof TONES;

export function Badge({ label, tone }: { label: string; tone: BadgeTone }) {
  const t = TONES[tone];
  return (
    <View className={`rounded-full px-3 py-1 ${t.box}`}>
      <Text className={`text-xs font-bold ${t.text}`}>{label}</Text>
    </View>
  );
}
