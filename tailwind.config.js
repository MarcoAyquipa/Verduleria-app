/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'selector', // <--- ¡AGREGAR ESTA LÍNEA ACÁ!
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // La paleta oficial de Frutas y Verduras Juanita
        juanita: {
          verde: '#94C947',
          rojo: '#D92525',
          pizarra: '#2C3036',
          crema: '#F8F5F0',
          ladrillo: '#A85A46'
        }
      }
    }
  },
  plugins: [],
}