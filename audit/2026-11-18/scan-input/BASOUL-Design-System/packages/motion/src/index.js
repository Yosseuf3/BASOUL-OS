export const duration = { instant: 0, fast: 120, normal: 180, slow: 280 };
export const easing = { standard: [0.2, 0, 0, 1], enter: [0, 0, 0, 1], exit: [0.3, 0, 1, 1] };
export const transition = { fade: { opacity: [0, 1], duration: duration.normal }, lift: { translateY: [4, 0], opacity: [0, 1], duration: duration.normal } };
export const prefersReducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const resolveDuration = (value) => prefersReducedMotion() ? 0 : value;
