/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // La paleta oficial de Frutas y Verduras Juanita
        juanita: {
          verde: '#94C947',   // El verde lima/pistacho de la franja
          rojo: '#D92525',    // El rojo vibrante del letrero principal
          pizarra: '#2C3036', // El gris oscuro de la pizarra de tiza
          crema: '#F8F5F0',   // Un blanco roto/crema para el fondo de día
          ladrillo: '#A85A46' // El terracota de las paredes
        }
      }
    },
  },
  plugins: [],
}