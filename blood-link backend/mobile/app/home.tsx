import { Link, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  const params = useLocalSearchParams<{
    name?: string;
    role?: string;
    bloodGroup?: string;
    city?: string;
  }>();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Welcome to Blood Link! 🎉</Text>
        <Text style={styles.subtitle}>Account created successfully.</Text>
        {params.name ? (
          <View style={styles.card}>
            <Text style={styles.cardText}>Name: {params.name}</Text>
            <Text style={styles.cardText}>Role: {params.role}</Text>
            <Text style={styles.cardText}>Blood Group: {params.bloodGroup}</Text>
            <Text style={styles.cardText}>City: {params.city}</Text>
          </View>
        ) : null}
        <Link href="/register" style={styles.link}>
          Sign out / Back to Register
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9F4F2",
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1F1A19",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#6B6260",
    textAlign: "center",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 20,
    width: "100%",
    gap: 8,
    borderWidth: 1,
    borderColor: "#D9CFCC",
  },
  cardText: {
    fontSize: 16,
    color: "#1F1A19",
    fontWeight: "600",
  },
  link: {
    marginTop: 12,
    fontWeight: "bold",
    color: "#B3202E",
    fontSize: 16,
  },
});
