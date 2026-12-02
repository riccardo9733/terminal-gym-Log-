import tailwindcssAnimate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class", '[data-theme="dark"]'],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      borderRadius: {
        none: "0px",
        xs: "var(--radius-xs)",
        sm: "var(--radius-sm)",
        DEFAULT: "var(--radius-md)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
        "2xl": "var(--radius-xl)",
      },
      boxShadow: {
        raised: "var(--shadow-raised)",
        overlay: "var(--shadow-overlay)",
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        subtlest: "var(--subtlest)",
        disabled: "var(--disabled)",
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--foreground)",
        },
        card: {
          DEFAULT: "var(--background)",
          foreground: "var(--foreground)",
        },
        blanket: "var(--blanket)",
        accent: {
          DEFAULT: "var(--accent)",
          pressed: "var(--accent-pressed)",
          foreground: "var(--foreground)",
        },
        border: {
          DEFAULT: "var(--border)",
          bold: "var(--border-bold)",
        },
        input: {
          DEFAULT: "var(--input)",
          hover: "var(--input-hover)",
        },
        ring: "var(--ring)",
        primary: {
          DEFAULT: "var(--primary)",
          hover: "var(--primary-hover)",
          pressed: "var(--primary-pressed)",
          foreground: "var(--primary-foreground)",
        },
        selected: {
          DEFAULT: "var(--selected)",
          foreground: "var(--selected-foreground)",
        },
        secondary: {
          DEFAULT: "var(--muted)",
          foreground: "var(--foreground)",
        },
        info: {
          DEFAULT: "var(--info)",
          text: "var(--info-text)",
          bg: "var(--info-bg)",
          bold: "var(--info-bold)",
        },
        success: {
          DEFAULT: "var(--success)",
          text: "var(--success-text)",
          bg: "var(--success-bg)",
          bold: "var(--success-bold)",
        },
        warning: {
          DEFAULT: "var(--warning)",
          text: "var(--warning-text)",
          bg: "var(--warning-bg)",
          bold: "var(--warning-bold)",
        },
        danger: {
          DEFAULT: "var(--danger)",
          text: "var(--danger-text)",
          bg: "var(--danger-bg)",
          bold: "var(--danger-bold)",
          "bold-hover": "var(--danger-bold-hover)",
        },
        destructive: {
          DEFAULT: "var(--danger-bold)",
          foreground: "#ffffff",
        },
        discovery: {
          DEFAULT: "var(--discovery)",
          text: "var(--discovery-text)",
          bg: "var(--discovery-bg)",
          bold: "var(--discovery-bold)",
        },
      },
      maxWidth: {
        mobile: "430px",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
