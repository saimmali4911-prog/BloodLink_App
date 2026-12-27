import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
};

export function Checkbox({ checked, onChange, label }: Props) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={styles.container}
    >
      <View
        style={[
          styles.box,
          checked ? styles.boxChecked : styles.boxNormal,
        ]}
      >
        {checked ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  box: {
    marginTop: 2,
    height: 20,
    width: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
    borderWidth: 1,
  },
  boxNormal: {
    borderColor: "#D9CFCC",
    backgroundColor: "#ffffff",
  },
  boxChecked: {
    borderColor: "#B3202E",
    backgroundColor: "#B3202E",
  },
  label: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: "#6B6260",
  },
});
