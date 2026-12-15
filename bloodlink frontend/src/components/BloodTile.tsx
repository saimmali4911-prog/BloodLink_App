import { Text, View } from "react-native";

export function BloodTile({ group }: { group: string }) {
  return (
    <View className="h-14 w-14 items-center justify-center rounded-xl bg-soft">
      <Text className="text-lg font-extrabold text-primary">{group}</Text>
    </View>
  );
}

export function Avatar({
  letter,
  muted,
}: {
  letter: string;
  muted?: boolean;
}) {
  return (
    <View
      className={`h-11 w-11 items-center justify-center rounded-full ${
        muted ? "bg-line/60" : "bg-soft"
      }`}
    >
      <Text
        className={`text-base font-extrabold ${
          muted ? "text-muted" : "text-primary"
        }`}
      >
        {letter}
      </Text>
    </View>
  );
}
