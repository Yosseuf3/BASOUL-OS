import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cx } from "./utils";
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: ButtonVariant; size?: ButtonSize; loading?: boolean; loadingLabel?: string; leadingIcon?: ReactNode; trailingIcon?: ReactNode }
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ children, className, disabled, leadingIcon, loading = false, loadingLabel = "Loading", size = "md", trailingIcon, type = "button", variant = "primary", ...props }, ref) {
  return <button ref={ref} type={type} className={cx("ys-button", `ys-button--${variant}`, `ys-button--${size}`, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
    {loading ? <span className="ys-spinner" aria-hidden="true" /> : leadingIcon}<span>{loading ? loadingLabel : children}</span>{loading ? null : trailingIcon}
  </button>;
});
