/** @type {import("prettier").Config} */
export default {
  plugins: ["prettier-plugin-tailwindcss"],
  tailwindStylesheet: "./packages/ui/assets/styles/styles.css",
  tailwindFunctions: ["cn", "cva"],
  semi: false,
  singleQuote: false,
  trailingComma: "es5",
}
