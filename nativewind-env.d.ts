/// <reference types="nativewind/types" />

// NativeWind / Tailwind processes `global.css`; declare the side-effect import
// so `import "./global.css"` type-checks.
declare module "*.css" {
  const content: string;
  export default content;
}
