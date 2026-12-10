import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cx } from "./utils";
export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> { label: string; hint?: string; error?: string; leadingIcon?: ReactNode; trailingIcon?: ReactNode; fieldClassName?: string }
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ className, error, fieldClassName, hint, id: providedId, label, leadingIcon, required, trailingIcon, ...props }, ref) {
  const generatedId = useId(); const id = providedId ?? generatedId; const descriptionId = hint || error ? `${id}-description` : undefined;
  return <div className={cx("ys-field", error && "ys-field--invalid", fieldClassName)}><label className="ys-field__label" htmlFor={id}>{label}{required ? <span aria-hidden="true"> *</span> : null}</label><div className="ys-field__control">{leadingIcon}<input ref={ref} id={id} className={cx("ys-input", className)} required={required} aria-invalid={error ? true : undefined} aria-describedby={descriptionId} {...props} />{trailingIcon}</div>{error ? <p id={descriptionId} className="ys-field__error" role="alert">{error}</p> : hint ? <p id={descriptionId} className="ys-field__hint">{hint}</p> : null}</div>;
});
