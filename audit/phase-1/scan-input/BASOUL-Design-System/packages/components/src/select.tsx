import { forwardRef, useId, type SelectHTMLAttributes } from "react";
import { cx } from "./utils";
export interface SelectOption { label: string; value: string; disabled?: boolean }
export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> { label: string; options: SelectOption[]; hint?: string; error?: string; fieldClassName?: string }
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ className, error, fieldClassName, hint, id: providedId, label, options, required, ...props }, ref) {
  const generatedId = useId(); const id = providedId ?? generatedId; const descriptionId = hint || error ? `${id}-description` : undefined;
  return <div className={cx("ys-field", error && "ys-field--invalid", fieldClassName)}><label className="ys-field__label" htmlFor={id}>{label}{required ? <span aria-hidden="true"> *</span> : null}</label><select ref={ref} id={id} className={cx("ys-select", className)} required={required} aria-invalid={error ? true : undefined} aria-describedby={descriptionId} {...props}>{options.map((option) => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}</select>{error ? <p id={descriptionId} className="ys-field__error" role="alert">{error}</p> : hint ? <p id={descriptionId} className="ys-field__hint">{hint}</p> : null}</div>;
});
