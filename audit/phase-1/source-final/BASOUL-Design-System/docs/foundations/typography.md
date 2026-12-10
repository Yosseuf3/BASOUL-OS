# Typography

The sans stack is `Inter, Noto Sans Arabic, Segoe UI, Tahoma, Arial, sans-serif`. Products should load Inter and Noto Sans Arabic when their distribution allows it; system fallbacks remain functional.

- Body copy uses `font.size.md` and `font.lineHeight.body`.
- Arabic copy uses at least `font.lineHeight.arabic`.
- Headings use weights 700–900 and `lineHeight.heading`; avoid all caps in Arabic.
- Labels may use `tracking.wide` in Latin. Do not apply letter spacing to Arabic text.
- Minimum supported body size is 16px; 14px is reserved for secondary UI labels.
- Numerals should remain locale-aware. Do not force Latin digits in Arabic contexts unless the domain requires it.
