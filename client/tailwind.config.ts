import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1400px"
      }
    },
    extend: {
      colors: {
        fs: {
          canvas: "hsl(var(--fs-canvas) / <alpha-value>)",
          glass: "hsl(var(--fs-glass) / <alpha-value>)",
          reading: "hsl(var(--fs-reading) / <alpha-value>)",
          floating: "hsl(var(--fs-floating) / <alpha-value>)",
          scrim: "hsl(var(--fs-scrim) / <alpha-value>)",
          ink: "hsl(var(--fs-ink) / <alpha-value>)",
          muted: "hsl(var(--fs-muted) / <alpha-value>)",
          action: "hsl(var(--fs-action) / <alpha-value>)",
          "on-action": "hsl(var(--fs-on-action) / <alpha-value>)",
          divider: "hsl(var(--fs-divider) / <alpha-value>)",
          edge: "hsl(var(--fs-edge) / <alpha-value>)",
          success: "hsl(var(--fs-success) / <alpha-value>)",
          warning: "hsl(var(--fs-warning) / <alpha-value>)",
          danger: "hsl(var(--fs-danger) / <alpha-value>)"
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))"
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))"
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))"
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))"
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))"
        }
      },
      transitionDuration: {
        "fs-feedback": "var(--fs-feedback)",
        "fs-panel": "var(--fs-panel)"
      },
      borderRadius: {
        "fs-control": "8px",
        "fs-card": "12px",
        "fs-panel": "16px",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)"
      },
      backgroundImage: {
        "hero-grid": "radial-gradient(circle at 1px 1px, rgba(14, 116, 144, 0.18) 1px, transparent 0)"
      }
    }
  },
  plugins: []
};

export default config;
