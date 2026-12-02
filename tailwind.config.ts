import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Display"',
          '"SF Pro Text"',
          "var(--font-inter)",
          "system-ui",
          "sans-serif",
        ],
      },
      colors: {
        accent: "var(--accent-color)",
        "accent-soft": "var(--accent-soft)",
        "accent-hover": "var(--accent-hover)",
        surface: "#F5F5F7",
      },
      boxShadow: {
        apple: "0 12px 40px -12px rgba(0, 0, 0, 0.12)",
        "apple-lg": "0 24px 60px -15px rgba(0, 0, 0, 0.18)",
        "apple-card": "0 4px 24px rgba(0, 0, 0, 0.06)",
      },
      borderRadius: {
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px) rotate(0deg)" },
          "50%": { transform: "translateY(-10px) rotate(3deg)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        float: "float 4s ease-in-out infinite",
        shimmer: "shimmer 2.2s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
