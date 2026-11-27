/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // High contrast accessibility palette
        a11y: {
          bg: '#0a0a0a',
          surface: '#171717',
          border: '#404040',
          yellow: '#FFDD00',     // High contrast accent for vision assistance
          blue: '#2563EB',       // Crisp accessible blue
          cyan: '#06B6D4',
          green: '#10B981',
          red: '#EF4444',
          text: '#FFFFFF',
          textMuted: '#D4D4D4',
        },
      },
      minHeight: {
        'touch': '48px',
      },
      minWidth: {
        'touch': '48px',
      },
    },
  },
  plugins: [],
};
