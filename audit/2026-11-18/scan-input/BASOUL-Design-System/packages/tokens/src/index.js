import tokens from "./tokens.json" with { type: "json" };
import themes from "./themes.json" with { type: "json" };

export { tokens, themes };
export const darkTheme = themes.dark;
export const lightTheme = themes.light;
export const highContrastTheme = themes.highContrast;
export default tokens;
