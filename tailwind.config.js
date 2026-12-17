import defaultTheme from 'tailwindcss/defaultTheme'

/** Identidade visual Bem Aviv.
 *  Cores da marca: azul #0d5aae (marca-600), verde #6caf1d (verde-500),
 *  verde claro #96c660 (verde-300), azul claro #80add7 (marca-300), fundo #e5eef2.
 *  Os demais tons de cada escala são derivados dessas cores. */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        marca: {
          50: '#eef4fb',
          100: '#dbe8f6',
          200: '#b8d2ec',
          300: '#80add7',
          400: '#3f86c8',
          500: '#1a6bbd',
          600: '#0d5aae',
          700: '#0a4a90',
          800: '#083a71',
          900: '#062b54',
          950: '#041d3a',
        },
        verde: {
          50: '#f3f9e9',
          100: '#e3f1cb',
          200: '#c9e5a0',
          300: '#96c660',
          400: '#82bb3f',
          500: '#6caf1d',
          600: '#5a9317',
          700: '#477512',
          800: '#375b10',
          900: '#2b480f',
        },
        fundo: '#e5eef2',
        tinta: {
          DEFAULT: '#0e2238',
          700: '#2d4358',
          600: '#455d73',
          500: '#5f768b',
          400: '#8499ab',
          300: '#b3c2ce',
          200: '#d3dde4',
          100: '#e8eef2',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', ...defaultTheme.fontFamily.sans],
      },
      boxShadow: {
        cartao: '0 1px 2px rgb(14 34 56 / 0.04), 0 4px 14px -6px rgb(14 34 56 / 0.08)',
        elevado: '0 10px 28px -12px rgb(13 90 174 / 0.28)',
      },
      keyframes: {
        entrada: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        surgir: {
          from: { opacity: '0', transform: 'translateY(12px) scale(0.98)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
      animation: {
        entrada: 'entrada 0.28s ease-out backwards',
        surgir: 'surgir 0.22s ease-out backwards',
      },
    },
  },
  plugins: [],
}
