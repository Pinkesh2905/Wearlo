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
        bg: "#FFFFFF",
        ink: "#1D1D1F",
        secondary: "#6E6E73",
        accent: {
          DEFAULT: "#2F3E36",
          hover: "#232F29",
        },
        hairline: "#E5E5E5",
        surface: "#FFFFFF",
        // System mappings
        background: "#FFFFFF",
        border: "#E5E5E5",
        primary: {
          DEFAULT: "#1D1D1F",
          hover: "#000000",
          muted: "rgba(29, 29, 31, 0.08)",
        },
        text: {
          main: "#1D1D1F",
          muted: "#6E6E73",
          dim: "#AEAEB2",
        },
      },
      fontFamily: {
        sans: ['var(--font-instrument-sans)', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        serif: ['var(--font-instrument-serif)', 'Georgia', 'serif'],
      },
      spacing: {
        'sp-1': '8px',
        'sp-2': '16px',
        'sp-3': '24px',
        'sp-4': '32px',
        'sp-5': '48px',
        'sp-6': '64px',
        'sp-8': '96px',
      },
      boxShadow: {
        paper: '0 1px 4px rgba(0, 0, 0, 0.04)',
      }
    },
  },
  plugins: [],
};

export default config;
