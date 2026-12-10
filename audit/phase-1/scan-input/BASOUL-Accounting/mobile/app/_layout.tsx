import { Pressable, Text } from "react-native";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  const router = useRouter();
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#07152B" },
          headerTintColor: "#F7FAFF",
          headerTitleStyle: { fontSize: 14, fontWeight: "700" },
          contentStyle: { backgroundColor: "#F4F7FB" },
          headerRight: () => (
            <Pressable accessibilityRole="link" accessibilityLabel="سياسة الخصوصية" onPress={() => router.push("/privacy")} style={{ paddingHorizontal: 8, paddingVertical: 6 }}>
              <Text style={{ color: "#25C2F5", fontWeight: "800" }}>الخصوصية</Text>
            </Pressable>
          ),
        }}
      >
        <Stack.Screen name="index" options={{ title: "BASOUL Accounting" }} />
        <Stack.Screen name="reports" options={{ title: "التقارير المالية" }} />
        <Stack.Screen name="privacy" options={{ title: "سياسة الخصوصية" }} />
      </Stack>
    </>
  );
}
