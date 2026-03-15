## Packages
(none needed - all required packages including recharts, date-fns, and react-hook-form are already installed)

## Notes
Tailwind Config - extend fontFamily:
fontFamily: {
  sans: ["var(--font-sans)"],
  mono: ["var(--font-mono)"],
}

Data Conversion:
- The backend stores `amount` in cents (integer).
- The frontend converts dollar inputs to cents before sending to the API.
- The frontend converts cents to dollars for display.
