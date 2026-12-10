const semantic = (name) => `var(--ys-${name})`;
export const yosseufPreset = {
  theme: { extend: {
    colors: { canvas: semantic("surface-canvas"), surface: semantic("surface-base"), raised: semantic("surface-raised"), ink: semantic("text-primary"), muted: semantic("text-muted"), gold: semantic("action-primary"), danger: semantic("status-danger"), success: semantic("status-success") },
    borderColor: { DEFAULT: semantic("border-default"), strong: semantic("border-strong") },
    borderRadius: { sm: semantic("radius-sm"), md: semantic("radius-md"), lg: semantic("radius-lg"), xl: semantic("radius-xl") },
    boxShadow: { sm: semantic("shadow-sm"), md: semantic("shadow-md"), lg: semantic("shadow-lg"), focus: semantic("shadow-focus") },
    fontFamily: { sans: [semantic("font-family-sans")], mono: [semantic("font-family-mono")] }
  }}
};
export default yosseufPreset;
