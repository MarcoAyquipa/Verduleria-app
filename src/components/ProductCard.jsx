import React, { useState } from 'react';

const ProductCard = ({ producto, onAddToCart }) => {
  // LÓGICA ACTUALIZADA: Si la unidad es "kg" (o "Kg"), arranca en 1. Si no, usa el incremento base.
  const [cantidad, setCantidad] = useState(() => {
    if (producto.unidad && producto.unidad.toLowerCase() === 'kg') {
      return 1;
    }
    return producto.incremento;
  });

  // Usamos parseFloat y toFixed(2) para evitar errores matemáticos de JavaScript con decimales
  const handleSumar = () => {
    setCantidad(parseFloat((cantidad + producto.incremento).toFixed(2)));
  };
  
  const handleRestar = () => {
    if (cantidad > producto.incremento) {
      setCantidad(parseFloat((cantidad - producto.incremento).toFixed(2)));
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md border-2 border-gray-200 dark:border-gray-700 overflow-hidden flex flex-col">
      <img 
        src={producto.imagen} 
        alt={producto.nombre} 
        loading="lazy"
        decoding="async"
        className="w-full h-44 object-cover bg-gray-200 dark:bg-gray-800"
      />
      
      <div className="p-5 flex flex-col flex-1">
        <span className="text-xs font-bold text-green-600 dark:text-green-400 uppercase tracking-wider mb-1">
          {producto.categoria}
        </span>
        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-1">{producto.nombre}</h3>
        <p className="text-gray-700 dark:text-gray-300 font-semibold text-lg">
          ${producto.precio} <span className="text-sm font-normal text-gray-500 dark:text-gray-400">/ {producto.unidad}</span>
        </p>

        <div className="flex-1"></div>

        <div className="flex items-center justify-between mt-5 bg-gray-100 dark:bg-gray-900 rounded-xl p-2 border border-gray-200 dark:border-gray-700">
          <button 
            onClick={handleRestar}
            className="w-9 h-9 flex items-center justify-center bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600 shadow-sm transition-colors font-bold text-lg"
          >
            -
          </button>
          
          <span className="font-bold text-gray-800 dark:text-gray-100 text-lg">
            {cantidad} <span className="text-sm font-medium">{producto.unidad}</span>
          </span>

          <button 
            onClick={handleSumar}
            className="w-9 h-9 flex items-center justify-center bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600 shadow-sm transition-colors font-bold text-lg"
          >
            +
          </button>
        </div>

        <button 
          onClick={() => onAddToCart(producto, cantidad)}
          className="w-full mt-4 bg-green-600 hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600 text-white font-bold py-3 px-4 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
        >
          🛒 Añadir
        </button>
      </div>
    </div>
  );
};

export default ProductCard;