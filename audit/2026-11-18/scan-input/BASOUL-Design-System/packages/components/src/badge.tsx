import { forwardRef, type HTMLAttributes } from "react";
import { cx } from "./utils";
export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> { tone?: BadgeTone }
export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge({ className, tone = "neutral", ...props }, ref) { return <span ref={ref} className={cx("ys-badge", `ys-badge--${tone}`, className)} {...props} />; });
