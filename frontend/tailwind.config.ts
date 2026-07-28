import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#F7F4EE",
        ink: "#1C1B19",
        taupe: "#8C7A6B",
        accent: {
          DEFAULT: "#2F3E36",
          hover: "#232F29",
        },
        brass: "#B08B5A",
        hairline: "#E3DFD6",
        surface: "#FFFFFF",
        // Legacy fallback mappings to avoid runtime breaks while refactoring components
        background: "#F7F4EE",
        border: "#E3DFD6",
        primary: {
          DEFAULT: "#2F3E36",
          hover: "#232F29",
          muted: "rgba(47, 62, 54, 0.1)",
        },
        text: {
          main: "#1C1B19",
          muted: "#8C7A6B",
          dim: "#A39589",
        }
      },
      fontFamily: {
        display: ['var(--font-fraunces)', 'serif'],
        sans: ['var(--font-general-sans)', 'sans-serif'],
        mono: ['var(--font-ibm-plex-mono)', 'monospace'],
      },
      boxShadow: {
        paper: '0 2px 12px rgba(28, 27, 25, 0.04)',
        tag: '0 4px 14px rgba(176, 139, 90, 0.15)',
      }
    },
  },
  plugins: [],
};

export default config;
