import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { Text } from "../i18n/LocalizedText";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";

// Lightweight animated bars (no chart library): widths animate from the
// start edge, so Arabic RTL grows right-to-left and English LTR
// left-to-right under the root direction. Values come only from
// features/insights/insights-core counts of real rows.

export type InsightBar = { key: string; label: string; count: number; share: number; color: string };

function AnimatedBar({ share, color }: { share: number; color: string }) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progress, {
      toValue: Math.max(0, Math.min(1, share)),
      duration: 650,
      useNativeDriver: false,
    }).start();
  }, [progress, share]);
  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, { width, backgroundColor: color }]} />
    </View>
  );
}

export function InsightBars({ title, bars, emptyText }: { title: string; bars: InsightBar[]; emptyText: string }) {
  const total = bars.reduce((sum, bar) => sum + bar.count, 0);
  return (
    <View style={styles.card} accessibilityLabel={title}>
      <Text style={styles.title}>{title}</Text>
      {total === 0 ? <Text style={styles.empty}>{emptyText}</Text> : bars.map((bar) => (
        <View key={bar.key} style={styles.row}>
          <View style={styles.rowTop}>
            <Text style={styles.label}>{bar.label}</Text>
            <Text style={styles.count}>{bar.count} · {Math.round(bar.share * 100)}%</Text>
          </View>
          <AnimatedBar share={bar.share} color={bar.color} />
        </View>
      ))}
    </View>
  );
}

export function InsightStatRow({ stats }: { stats: Array<{ label: string; value: string; tone?: "danger" | "warning" | "success" }> }) {
  return (
    <View style={styles.statRow}>
      {stats.map((stat) => (
        <View key={stat.label} style={styles.stat}>
          <Text style={[styles.statValue, stat.tone === "danger" && styles.danger, stat.tone === "warning" && styles.warning, stat.tone === "success" && styles.success]}>{stat.value}</Text>
          <Text style={styles.statLabel}>{stat.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, padding: 16, marginTop: 12 },
  title: { color: tokens.colors.text, fontWeight: "900", fontSize: 16, textAlign: "auto", marginBottom: 6 },
  empty: { color: tokens.colors.muted, textAlign: "auto", marginTop: 4 },
  row: { marginTop: 10 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 5 },
  label: { color: tokens.colors.text, fontWeight: "700", textAlign: "auto" },
  count: { color: tokens.colors.muted, fontWeight: "800", textAlign: "auto" },
  track: { height: 8, borderRadius: 4, backgroundColor: tokens.colors.border, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 4 },
  statRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  stat: { flex: 1, backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, padding: 12 },
  statValue: { color: tokens.colors.text, fontSize: 20, fontWeight: "900", textAlign: "auto" },
  statLabel: { color: tokens.colors.muted, fontSize: 12, textAlign: "auto", marginTop: 3 },
  danger: { color: tokens.colors.danger },
  warning: { color: tokens.colors.warning ?? tokens.colors.accentText },
  success: { color: tokens.colors.success },
  ringCenter: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  ringLabel: { color: tokens.colors.text, fontWeight: "900", textAlign: "center" },
  ringCaption: { color: tokens.colors.muted, fontSize: 11, textAlign: "center", marginTop: 2 },
  ringsRow: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 8 },
  ringItem: { alignItems: "center", gap: 6 },
});

// Approved direction A: dotted progress rings (pure Views, no SVG dep).
export function InsightRing({ share, color, size, label, caption }: {
  share: number; color: string; size: number; label: string; caption: string;
}) {
  const dots = 28;
  const filled = Math.round(Math.max(0, Math.min(1, share)) * dots);
  const dotSize = size > 90 ? 9 : 6;
  const radius = size / 2 - dotSize / 2;
  return (
    <View style={{ width: size, height: size }} accessibilityLabel={`${caption} ${label}`}>
      {Array.from({ length: dots }, (_, index) => {
        const angle = (index / dots) * Math.PI * 2 - Math.PI / 2;
        return (
          <View
            key={index}
            style={{
              position: "absolute",
              width: dotSize, height: dotSize, borderRadius: dotSize / 2,
              left: size / 2 + Math.cos(angle) * radius - dotSize / 2,
              top: size / 2 + Math.sin(angle) * radius - dotSize / 2,
              backgroundColor: index < filled ? color : tokens.colors.border,
            }}
          />
        );
      })}
      <View style={styles.ringCenter}>
        <Text style={[styles.ringLabel, { fontSize: size > 90 ? 28 : 14 }]}>{label}</Text>
        {size > 90 ? <Text style={styles.ringCaption}>{caption}</Text> : null}
      </View>
    </View>
  );
}

export function InsightRings({ title, rings, emptyText }: {
  title: string;
  rings: Array<{ key: string; label: string; count: number; share: number; color: string }>;
  emptyText: string;
}) {
  const total = rings.reduce((sum, ring) => sum + ring.count, 0);
  return (
    <View style={styles.card} accessibilityLabel={title}>
      <Text style={styles.title}>{title}</Text>
      {total === 0 ? <Text style={styles.empty}>{emptyText}</Text> : (
        <View style={styles.ringsRow}>
          {rings.map((ring) => (
            <View key={ring.key} style={styles.ringItem}>
              <InsightRing share={ring.share} color={ring.color} size={72}
                label={`${Math.round(ring.share * 100)}%`} caption={ring.label} />
              <Text style={styles.ringCaption}>{ring.label} · {ring.count}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
