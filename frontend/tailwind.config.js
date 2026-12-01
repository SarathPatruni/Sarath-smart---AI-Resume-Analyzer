/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#F5F8FC',
        primary: '#4F46E5',
        secondary: '#2563EB',
        accent: '#7C3AED',
        text: '#111827',
        muted: '#64748B',
        border: '#E5EAF3',
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
      },
      backgroundImage: {
        'glass-gradient': 'linear-gradient(to bottom right, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0))',
        'hero-gradient': 'linear-gradient(to bottom right, #070B17, #4F46E5, #7C3AED, #06B6D4)',
      },
    },
  },
  plugins: [],
}