import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { Text } from "./LocalizedText";
import { basoulYvlNative as tokens } from "@basoul/yvl-adapter/native";

export interface InsightMetric { labelAr: string; labelEn: string; value: number | string; tone?: "accent" | "danger" | "primary"; }
export interface InsightBar { labelAr: string; labelEn: string; value: number; tone?: "accent" | "danger" | "primary"; }
interface Props { locale: "ar" | "en"; titleAr: string; titleEn: string; metrics: InsightMetric[]; bars: InsightBar[]; }

function toneColor(tone?: InsightBar["tone"]) {
  if (tone === "danger") return tokens.colors.danger;
  if (tone === "primary") return tokens.colors.primary;
  return tokens.colors.accent;
}

function Bar(props: { bar: InsightBar; max: number; ar: boolean }) {
  const animated = useRef(new Animated.Value(0)).current;
  const percent = props.max > 0 ? Math.round((props.bar.value / props.max) * 100) : 0;
  useEffect(() => {
    Animated.timing(animated, { toValue: percent, duration: 600, useNativeDriver: false }).start();
  }, [animated, percent]);
  const width = animated.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] });
  return (<View style={styles.barRow}><Text style={styles.barLabel}>{props.ar ? props.bar.labelAr : props.bar.labelEn}</Text><View style={styles.track}><Animated.View style={[styles.fill, { width, backgroundColor: toneColor(props.bar.tone) }]} /></View><Text style={styles.barValue}>{props.bar.value}</Text></View>);
}

export function InsightsCharts(props: Props) {
  const ar = props.locale === "ar";
  const max = Math.max(1, ...props.bars.map((bar) => bar.value));
  const hasData = props.bars.some((bar) => bar.value > 0) || props.metrics.some((metric) => Number(metric.value) > 0);
  return (<View style={styles.card}><Text style={styles.title}>{ar ? props.titleAr : props.titleEn}</Text>
    {!hasData && <Text style={styles.empty}>{ar ? "لا توجد بيانات بعد" : "No data yet"}</Text>}
    <View style={styles.metrics}>{props.metrics.map((metric) => (<View key={metric.labelEn} style={styles.metric}><Text style={styles.metricLabel}>{ar ? metric.labelAr : metric.labelEn}</Text><Text style={[styles.metricValue, { color: toneColor(metric.tone) }]}>{metric.value}</Text></View>))}</View>
    {props.bars.map((bar) => <Bar key={bar.labelEn} bar={bar} max={max} ar={ar} />)}
  </View>);
}

const styles = StyleSheet.create({
  card: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.md, padding: tokens.space.md, gap: tokens.space.sm },
  title: { color: tokens.colors.textPrimary, fontSize: 17, fontWeight: "800", textAlign: "auto" },
  empty: { color: tokens.colors.muted, textAlign: "auto" },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: tokens.space.sm },
  metric: { flexGrow: 1, flexBasis: "45%", backgroundColor: tokens.colors.surfaceRaised, borderRadius: tokens.radius.md, padding: tokens.space.sm, gap: 4 },
  metricLabel: { color: tokens.colors.muted, fontSize: 13, textAlign: "auto" },
  metricValue: { fontSize: 22, fontWeight: "900", textAlign: "auto" },
  barRow: { flexDirection: "row", alignItems: "center", gap: tokens.space.sm },
  barLabel: { width: 110, color: tokens.colors.text, fontSize: 13, textAlign: "auto" },
  track: { flex: 1, height: 12, borderRadius: 999, backgroundColor: tokens.colors.border, overflow: "hidden" },
  fill: { height: "100%", alignSelf: "flex-start", borderRadius: 999 },
  barValue: { width: 32, color: tokens.colors.textPrimary, fontWeight: "800", textAlign: "auto" },
});
