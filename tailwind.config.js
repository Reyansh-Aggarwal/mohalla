/**
 * Mohalla design tokens — mirrored from CLAUDE.md. NativeWind v4 / Tailwind v3.
 * CLAUDE.md is the source of truth; keep src/ui/tokens.ts in sync.
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        whitewash: "#FBF9F4",
        ink: "#1F2437",
        marigold: "#F0A028",
        indigo: "#34518F",
        neem: "#3E8E5A",
        sos: "#D93B3B",
      },
      fontFamily: {
        display: ["BricolageGrotesque"],
        body: ["InstrumentSans"],
        mono: ["IBMPlexMono"],
      },
      fontSize: {
        display: "32px",
        title: "24px",
        section: "18px",
        body: "16px",
        secondary: "14px",
        caption: "12px",
      },
      borderRadius: {
        card: "16px",
        input: "12px",
        pill: "9999px",
      },
    },
  },
  plugins: [],
};
