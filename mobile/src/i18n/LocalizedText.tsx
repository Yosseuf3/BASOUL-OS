import { createContext, forwardRef, useContext, type ReactNode } from "react";
import {
  Text as NativeText,
  TextInput as NativeTextInput,
  type TextInputProps,
  type TextProps,
} from "react-native";
import {
  DEFAULT_MOBILE_LOCALE,
  layoutDirection,
  type MobileLocale,
} from "./language";

const MobileLocaleContext =
  createContext<MobileLocale>(DEFAULT_MOBILE_LOCALE);

export function LocaleProvider({
  locale,
  children,
}: {
  locale: MobileLocale;
  children: ReactNode;
}) {
  return (
    <MobileLocaleContext.Provider value={locale}>
      {children}
    </MobileLocaleContext.Provider>
  );
}

export function useMobileLocale(): MobileLocale {
  return useContext(MobileLocaleContext);
}

export const Text = forwardRef<NativeText, TextProps>(function Text(
  { style, ...props },
  ref,
) {
  const locale = useMobileLocale();
  return (
    <NativeText
      ref={ref}
      {...props}
      style={[
        { writingDirection: layoutDirection(locale), textAlign: "auto" },
        style,
      ]}
    />
  );
});

export const TextInput = forwardRef<NativeTextInput, TextInputProps>(
  function TextInput({ style, ...props }, ref) {
    const locale = useMobileLocale();
    return (
      <NativeTextInput
        ref={ref}
        {...props}
        style={[
          { writingDirection: layoutDirection(locale), textAlign: "auto" },
          style,
        ]}
      />
    );
  },
);
