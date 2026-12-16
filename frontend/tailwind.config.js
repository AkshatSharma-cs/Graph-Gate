/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#FAFAFA",
        surface: {
          DEFAULT: "#FFFFFF",
          subtle: "#F9FAFB",
          hover: "#F3F4F6",
          active: "#F3F4F6",
        },
        border: {
          DEFAULT: "#E5E7EB",
          subtle: "#E5E7EB",
          strong: "#D1D5DB",
        },
        ink: {
          DEFAULT: "#111827",
          secondary: "#4B5563",
          muted: "#6B7280",
          faint: "#9CA3AF",
          inverse: "#FFFFFF",
        },
        brand: {
          DEFAULT: "#111827",
          hover: "#1F2937",
          subtle: "#F3F4F6",
          border: "#D1D5DB",
        },
        risk: {
          DEFAULT: "#B91C1C",
          subtle: "#FEF2F2",
          border: "#FECACA",
          text: "#B91C1C",
        },
        graph: {
          neutral: "#9CA3AF",
          subtle: "#F9FAFB",
          border: "#E5E7EB",
        }
      },
      fontFamily: {
        sans: ["'Inter'", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "monospace"],
      },
      borderRadius: {
        xs: "4px",
        sm: "4px",
        DEFAULT: "4px",
        md: "4px",
        lg: "4px",
      },
      boxShadow: {
        subtle: "none",
        panel: "0 4px 16px -2px rgba(17, 24, 39, 0.08)",
        modal: "0 12px 32px -4px rgba(17, 24, 39, 0.14)",
      }
    },
  },
  plugins: [],
}
