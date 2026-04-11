import React, { useState } from 'react';

const ProductCard = ({ producto, onAddToCart }) => {
  // LÓGICA DE VARIANTES
  const tieneVariantes = producto.variantes && producto.variantes.length > 0;
  const [varianteActiva, setVarianteActiva] = useState(tieneVariantes ? producto.variantes[0] : null);

  const precioMostrar = tieneVariantes ? varianteActiva.precio : producto.precio;
  const unidadMostrar = tieneVariantes ? varianteActiva.nombre : producto.unidad;
  
  // NUEVO: Inteligencia para el texto del contador
  // Si el nombre de la variante contiene "kg" o "gr", usamos la unidad base del excel (ej: bolsa). 
  // Si no (ej: Maple, Docena), usamos directamente el nombre de la variante.
  const esPeso = tieneVariantes && /kg|gr/i.test(varianteActiva.nombre);
  const unidadContador = esPeso && producto.unidad ? producto.unidad : unidadMostrar;

  const incrementoUsar = tieneVariantes ? 1 : producto.incremento;

  const [cantidad, setCantidad] = useState(() => {
    if (!tieneVariantes && producto.unidad && producto.unidad.toLowerCase() === 'kg') {
      return 1;
    }
    return incrementoUsar;
  });

  // Detectamos si es la media docena (lo pasamos a minúscula por si en el Excel está escrito distinto)
  const esMediaDocena = tieneVariantes && varianteActiva.nombre.toLowerCase().includes('media docena');

// Detectamos si el producto base o la variante seleccionada es un "Maple"
  const esMaple = producto.nombre.toLowerCase().includes('maple') || 
                  (tieneVariantes && varianteActiva.nombre.toLowerCase().includes('maple'));

  const handleSumar = () => {
    // Si es media docena, la función se corta acá y no suma nada
    if (esMediaDocena) return; 
    setCantidad(parseFloat((cantidad + incrementoUsar).toFixed(2)));
  };
  
  const handleRestar = () => {
    if (cantidad > incrementoUsar) {
      setCantidad(parseFloat((cantidad - incrementoUsar).toFixed(2)));
    }
  };

  const handleAñadir = () => {
    if (tieneVariantes) {
       // Creamos un sub-producto temporal para que el carrito entienda qué variante elegiste
       const productoAdaptado = {
          ...producto,
          id: `${producto.id}-${varianteActiva.nombre}`, // Ej: "15-Maple"
          nombre: `${producto.nombre} (${varianteActiva.nombre})`,
          precio: varianteActiva.precio,
          unidad: 'unid.', 
          incremento: 1
       };
       onAddToCart(productoAdaptado, cantidad);
    } else {
       onAddToCart(producto, cantidad);
    }
  };
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md border-2 border-gray-200 dark:border-gray-700 overflow-hidden flex flex-col" style={{ contentVisibility: 'auto', containIntrinsicSize: '400px' }} >
      {/* IMAGEN INTELIGENTE (Detecta si es Link, Archivo Local o Vacío) */}
        {/* CONTENEDOR DE LA IMAGEN (relative para que el cartel flote) */}
        <div className="relative overflow-hidden rounded-t-2xl">
          
          {/* Tu Imagen Inteligente */}
          <img 
            src={
              !producto.imagen 
                ? '/img/placeholder.jpg' 
                : producto.imagen.startsWith('http') 
                  ? producto.imagen 
                  : `/img/${producto.imagen}`
            } 
            alt={`Imagen de ${producto.nombre}`} 
            className="w-full h-48 object-cover object-center group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              e.target.onerror = null; 
              e.target.src = '/img/placeholder.jpg';
            }}
          />

          {/* ETIQUETA DE OFERTA (Solo aparece si es Maple) */}
          {esMaple && (
            <div className="absolute top-3 right-3 bg-red-500 text-white text-xs font-extrabold uppercase tracking-wider py-1 px-3 rounded-full shadow-lg transform rotate-3 border-2 border-white dark:border-gray-800 z-10">
              ¡En Oferta!
            </div>
          )}
          
        </div>
      
      <div className="p-5 flex flex-col flex-1">
        <span className="text-xs font-bold text-green-600 dark:text-green-400 uppercase tracking-wider mb-1">
          {producto.categoria}
        </span>
        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-1">{producto.nombre}</h3>
        
        <p className="text-gray-700 dark:text-gray-300 font-semibold text-lg transition-all">
          ${precioMostrar} <span className="text-sm font-normal text-gray-500 dark:text-gray-400">/ {unidadMostrar}</span>
        </p>

        {/* MENÚ DE VARIANTES (Solo aparece si el producto las tiene) */}
        {tieneVariantes && (
          <div className="mt-3">
            {/* NUEVOS BOTONES DE VARIANTES DIRECTOS */}
        {tieneVariantes && (
          <div className="mt-3 flex flex-wrap gap-2">
            {producto.variantes.map(v => {
              const isSelected = varianteActiva.nombre === v.nombre;
              return (
                <button
                  key={v.nombre}
                  onClick={() => {
                    setVarianteActiva(v);
                    setCantidad(1); // Reiniciamos la cantidad a 1 (ej: 1 maple)
                  }}
                  className={`flex-1 py-1.5 px-1 text-sm font-bold rounded-lg border-2 transition-all duration-200 ${
                    isSelected 
                      ? 'bg-green-50 border-green-500 text-green-700 dark:bg-green-900/30 dark:border-green-500 dark:text-green-400 shadow-sm' 
                      : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:border-gray-600'
                  }`}
                >
                  {v.nombre}
                </button>
              );
            })}
          </div>
        )}
          </div>
        )}

        <div className="flex-1"></div>

        {/* CONTROLES DE CANTIDAD INTELIGENTES */}
        <div className="flex items-center justify-between mt-5 bg-gray-50 dark:bg-gray-900/50 rounded-xl p-2 border border-gray-200 dark:border-gray-700 min-h-[54px]">
          
          {esMediaDocena ? (
            // VISTA 1: Oculta los botones y centra el texto (Solo para Media Docena)
            <div className="w-full text-center flex flex-col">
              <span className="font-bold text-gray-800 dark:text-gray-100 text-lg">
                1 <span className="text-sm font-medium">{unidadContador}</span>
              </span>
              <span className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 font-medium uppercase tracking-wider">
                Para más cantidad, elegí Docena
              </span>
            </div>
          ) : (
            // VISTA 2: Vista normal con botones + y -
            <>
              <button 
                onClick={handleRestar}
                className="w-9 h-9 flex items-center justify-center bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 shadow-sm transition-colors font-bold text-lg"
              >
                -
              </button>
              
              <span className="font-bold text-gray-800 dark:text-gray-100 text-lg">
                {cantidad} <span className="text-sm font-medium">{unidadContador}</span>
              </span>

              <button 
                onClick={handleSumar}
                className="w-9 h-9 flex items-center justify-center bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 shadow-sm transition-colors font-bold text-lg"
              >
                +
              </button>
            </>
          )}

        </div>

        <button 
          onClick={handleAñadir}
          className="w-full mt-4 bg-green-600 hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600 text-white font-bold py-3 px-4 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 active:scale-95"
        >
          🛒 Añadir
        </button>
      </div>
    </div>
  );
};

export default React.memo(ProductCard);