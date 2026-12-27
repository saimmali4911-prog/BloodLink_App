import { Pressable, StyleSheet, Text, View } from "react-native";
import { BLOOD_GROUPS, type BloodGroup } from "../features/auth/types";

type Props = {
  value: BloodGroup | null;
  onChange: (value: BloodGroup) => void;
  error?: string | undefined;
};

export function BloodGroupPicker({ value, onChange, error }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Blood group</Text>
      <View style={styles.grid}>
        {BLOOD_GROUPS.map((group) => {
          const selected = group === value;
          return (
            <Pressable
              key={group}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(group)}
              style={[
                styles.chip,
                selected ? styles.chipSelected : styles.chipNormal,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  selected ? styles.chipTextSelected : styles.chipTextNormal,
                ]}
              >
                {group}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#1F1A19",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    width: "23%",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
  },
  chipNormal: {
    borderColor: "#D9CFCC",
    backgroundColor: "#ffffff",
  },
  chipSelected: {
    borderColor: "#B3202E",
    backgroundColor: "#B3202E",
  },
  chipText: {
    fontSize: 14,
    fontWeight: "bold",
  },
  chipTextNormal: {
    color: "#1F1A19",
  },
  chipTextSelected: {
    color: "#ffffff",
  },
  errorText: {
    fontSize: 12,
    color: "#C62828",
  },
});
