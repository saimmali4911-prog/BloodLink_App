import { Pressable, StyleSheet, Text, View } from "react-native";

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: Props<T>) {
  return (
    <View style={styles.container}>
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(opt.value)}
            style={[styles.tab, selected ? styles.tabSelected : null]}
          >
            <Text
              style={[
                styles.tabText,
                selected ? styles.tabTextSelected : styles.tabTextNormal,
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    borderRadius: 16,
    backgroundColor: "#F1E4E2",
    padding: 4,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    borderRadius: 12,
    paddingVertical: 12,
  },
  tabSelected: {
    backgroundColor: "#B3202E",
  },
  tabText: {
    fontSize: 16,
    fontWeight: "bold",
  },
  tabTextNormal: {
    color: "#1F1A19",
  },
  tabTextSelected: {
    color: "#ffffff",
  },
});
