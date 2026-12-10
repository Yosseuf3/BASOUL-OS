export default [{ rules: { "no-restricted-syntax": ["error", { "selector": "Literal[value=/^#[0-9a-fA-F]{3,8}$/]", "message": "Use a semantic @yosseuf token instead of a raw color." }] } }];
