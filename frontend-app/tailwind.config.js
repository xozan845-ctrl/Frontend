/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Neutros editoriales de la guía visual (tinta / papel / línea / niebla).
        ink: '#101114',
        paper: '#ffffff',
        canvas: '#f3f5f7',
        line: '#dfe3e8',
        muted: '#56606f',
        soft: '#f3f5f7',
        // Escala neutra alineada a la guía: tinta #101114 y gris niebla #dfe3e8.
        slate: {
          50: '#f6f7f9',
          100: '#eef0f3',
          200: '#dfe3e8',
          300: '#c7cdd5',
          400: '#8d96a3',
          500: '#56606f',
          600: '#3f4753',
          700: '#2b3038',
          800: '#1c1f24',
          900: '#101114',
          950: '#0a0b0d',
        },
        // Superficies oscuras: #0a0a0a (fondo), #222222 (suave), #353535 (línea).
        surface: {
          900: '#0a0a0a',
          800: '#141416',
          700: '#222327',
          600: '#2f3136',
          500: '#aeb4bf',
          400: '#c5cad2',
        },
        // Acento azul eléctrico #0055ff de la guía.
        accent: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: 'var(--tienda-color-acento, #60a5fa)',
          500: 'var(--tienda-color-acento, #3b82f6)',
          600: 'var(--tienda-color-acento, #0055ff)',
          700: 'var(--tienda-color-acento, #0044cc)',
          800: 'var(--tienda-color-acento, #003a9e)',
          900: 'var(--tienda-color-acento, #002d7a)',
        },
      },
      fontFamily: {
        heading: ['Outfit', 'sans-serif'],
        body: ['"Plus Jakarta Sans"', 'sans-serif'],
        display: ['Anton', 'Outfit', 'sans-serif'],
        editorial: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease both',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16,1,0.3,1) both',
        'slide-down': 'slideDown 0.3s ease both',
        'scale-in': 'scaleIn 0.2s ease both',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
};
