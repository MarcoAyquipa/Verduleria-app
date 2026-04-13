import React, { useState, useEffect } from 'react';
import Papa from 'papaparse';
import ProductCard from './components/ProductCard';
import CartModal from './components/CartModal';
import logoJuanita from './assets/logosinfondo.png';

function App() {
  
  const [products, setProducts] = useState([]);

  // NUEVO ESTADO: Guarda los empleados del Excel
  const [empleadosData, setEmpleadosData] = useState([]);

  // LÓGICA NUEVA: Al entrar a la página, se fija si había un carrito guardado en la memoria
  const [cart, setCart] = useState(() => {
    try {
      const carritoGuardado = localStorage.getItem('carritoJuanita');
      return carritoGuardado ? JSON.parse(carritoGuardado) : [];
    } catch (error) {
      return []; // Si hay algún error leyendo la memoria, arranca vacío por seguridad
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [categoriaActiva, setCategoriaActiva] = useState('Todas');
  const [ordenActivo, setOrdenActivo] = useState('defecto');
  
  // NUEVO ESTADO: Guarda el texto de búsqueda y sugerencias
  const [busqueda, setBusqueda] = useState('');
  const [sugerencias, setSugerencias] = useState([]);
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);

  // NUEVA FUNCIÓN: Maneja lo que el usuario escribe en tiempo real
  const manejarBusqueda = (e) => {
    const valor = e.target.value;
    setBusqueda(valor);

    if (valor.trim() === '') {
      setMostrarSugerencias(false);
      setSugerencias([]);
      return;
    }

    const termino = valor.toLowerCase();
    // Buscamos sugerencias usando el "Empieza con inteligente"
    const filtrados = products.filter(producto => {
      const palabras = (producto.nombre || "").toLowerCase().split(' ');
      return palabras.some(palabra => palabra.startsWith(termino));
    });

    setSugerencias(filtrados.slice(0, 5)); // Mostramos máximo 5 sugerencias
    setMostrarSugerencias(true);
  };

  // NUEVA FUNCIÓN: Cuando hace clic en una sugerencia
  const seleccionarSugerencia = (producto) => {
    setBusqueda(producto.nombre);
    setMostrarSugerencias(false);
  };
  
  const [toast, setToast] = useState({ show: false, message: '' });
  const [loading, setLoading] = useState(true);
  
  const [darkMode, setDarkMode] = useState(() => 
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  // REEMPLAZAR CON TU LINK DE GOOGLE SHEETS
  const SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQHn6Kjv6Eyrw-ILe0OEb3-u71vFTuDbI3F9cDbBahZdCz1C7B3zy_L9WNThmd_xHzJKuAxOJTmNRxQ/pub?output=csv";

  const SHEET_EMPLEADOS_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vS2ytw-dQHQStZXiaJxM0iqsxoVir-Dbdr_ljl2k7zsgGNNWY7q02JZ6ZYJ6PECr-djdGQD0QdmE9s-/pub?output=csv";

  // LÓGICA NUEVA: Cada vez que el estado 'cart' cambia, lo guardamos en el localStorage
  useEffect(() => {
    localStorage.setItem('carritoJuanita', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const fetchProducts = () => {
      Papa.parse(SHEET_URL, {
        download: true,
        header: true,
        complete: (results) => {
          const cleanData = results.data
            .map(item => {
              // 1. Lógica para procesar las variantes si existen
              let variantes = null;
              if (item.variantes && item.variantes.trim() !== '') {
                variantes = item.variantes.split(',').map(v => {
                  const parts = v.split(':');
                  if (parts.length === 2) {
                    return { nombre: parts[0].trim(), precio: parseFloat(parts[1].trim()) };
                  }
                  return null;
                }).filter(v => v !== null && !isNaN(v.precio));
                if (variantes.length === 0) variantes = null;
              }

              // 2. Retornamos el producto armado
              return {
                ...item,
                id: parseInt(item.id),
                precio: parseFloat(item.precio) || 0,
                incremento: parseFloat(item.incremento) || 1,
                variantes: variantes
              };
            })
            // Filtramos los que no tienen nombre o no están disponibles (si usaste esa función)
            .filter(item => item.nombre && item.disponible && item.disponible.toLowerCase() === 'si');
          setProducts(cleanData);
          setLoading(false);
        },
      });
    };

      // 2. NUEVO: Traer Empleados
      const fetchEmpleados = () => {
        Papa.parse(SHEET_EMPLEADOS_URL, {
          download: true,
          header: true,
          complete: (results) => {
          // Limpiamos los datos por si hay filas vacías en el Excel
          const cleanEmpleados = results.data.filter(emp => emp.nombre && emp.numero);
          setEmpleadosData(cleanEmpleados);
        },
      })
    }

    fetchProducts();
    fetchEmpleados();
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleAddToCart = (producto, cantidad) => {
    // 1. Verificamos si el producto exacto ya está en el carrito
    const existingProduct = cart.find((item) => item.id === producto.id);

    // --- INICIO MAGIA MEDIA DOCENA ---
    // 2. Si ya tiene una media docena y está intentando agregar otra
    if (existingProduct && producto.nombre.toLowerCase().includes('media docena')) {
      // Buscamos si el verdulero cargó la variante "Docena" entera en el excel
      const varianteDocena = producto.variantes?.find(v => 
        v.nombre.toLowerCase().includes('docena') && !v.nombre.toLowerCase().includes('media')
      );

      if (varianteDocena) {
        setCart((prevCart) => {
          // A. Borramos la media docena vieja del carrito
          const carritoSinMedia = prevCart.filter(item => item.id !== producto.id);
          
          // B. Fabricamos el producto "Docena"
          const idBase = producto.id.toString().split('-')[0]; // Sacamos el ID original
          const nombreBase = producto.nombre.split(' (')[0]; // Le sacamos el texto "(Media docena)"

          const productoDocena = {
            ...producto,
            id: `${idBase}-${varianteDocena.nombre}`,
            nombre: `${nombreBase} (${varianteDocena.nombre})`,
            precio: varianteDocena.precio,
            quantity: 1, // Pasamos a tener 1 docena
            unidad: 'unid.',
            incremento: 1
          };

          // C. Por si casualidad ya había OTRA docena en el carrito, le sumamos 1
          const yaTeniaDocena = carritoSinMedia.find(item => item.id === productoDocena.id);
          if (yaTeniaDocena) {
            return carritoSinMedia.map(item =>
              item.id === productoDocena.id ? { ...item, quantity: item.quantity + 1 } : item
            );
          }

          return [...carritoSinMedia, productoDocena];
        });

        // Mostramos un cartelito especial avisando del ahorro
        setToast({ show: true, message: `✨ Juntamos tus 2 Medias Docenas en 1 Docena para que ahorres.` });
        setTimeout(() => { setToast({ show: false, message: '' }); }, 4500);
        return; // Cortamos la función acá para que no haga el proceso normal
      }
    }
    // --- FIN MAGIA MEDIA DOCENA ---

    // 3. Comportamiento normal para el resto de productos (Papas, tomates, etc)
    setCart((prevCart) => {
      if (existingProduct) {
        return prevCart.map((item) =>
          item.id === producto.id 
            ? { ...item, quantity: item.quantity + cantidad }
            : item
        );
      }
      return [...prevCart, { ...producto, quantity: cantidad }];
    });
    
    setToast({ show: true, message: `✅ Agregaste ${cantidad} de ${producto.nombre}` });
    setTimeout(() => { setToast({ show: false, message: '' }); }, 3000);
  };

  const cartItemsCount = cart.length;
  const categorias = ['Todas', ...new Set(products.map(producto => producto.categoria))];
  
 // LÓGICA ACTUALIZADA: Filtra por categoría Y TAMBIÉN por la búsqueda inteligente (Multipalabra)
  let productosProcesados = products.filter(producto => {
    const coincideCategoria = categoriaActiva === 'Todas' ? true : producto.categoria === categoriaActiva;
    
    const termino = busqueda.toLowerCase().trim();
    const nombreCompleto = (producto.nombre || "").toLowerCase();

    // NUEVA MAGIA: Se fija si TODO el nombre empieza con la búsqueda (Ideal para cuando tocan la sugerencia)
    // O si ALGUNA palabra suelta empieza con la búsqueda (Ideal para buscar "verde" y encontrar "manzana verde")
    const coincideBusqueda = termino === '' 
      ? true 
      : nombreCompleto.startsWith(termino) || nombreCompleto.split(' ').some(palabra => palabra.startsWith(termino));
    
    return coincideCategoria && coincideBusqueda;
  });

  productosProcesados.sort((a, b) => {
    if (ordenActivo === 'precio-menor') return a.precio - b.precio;
    if (ordenActivo === 'precio-mayor') return b.precio - a.precio;
    if (ordenActivo === 'a-z') return (a.nombre || "").localeCompare(b.nombre || "");
    if (ordenActivo === 'z-a') return (b.nombre || "").localeCompare(a.nombre || "");
    return 0; 
  });

  return (
    <div className="min-h-screen bg-juanita-crema dark:bg-juanita-pizarra transition-colors duration-300 p-6 relative pb-24">
      
      <header className="max-w-6xl mx-auto mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="text-center md:text-left">
          <h1 className="text-3xl font-extrabold text-juanita-verde flex items-center justify-center md:justify-start gap-4">
            Frutas y Verduras Juanita
            <img 
              src={logoJuanita} 
              alt="Logo Juanita" 
              className="w-20 h-20 md:w-20 md:h-20 object-cover rounded-full  border-green-200 dark:border-green-800" 
            />
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2">LO MEJOR DE FRUTAS Y VERDURAS EN UN SOLO LUGAR</p>

          {/* NUEVO: Pastilla de horarios */}
          <div className="mt-3 flex items-center justify-center md:justify-start gap-2 text-sm font-medium text-gray-600 dark:text-gray-300 bg-white/60 dark:bg-gray-800/60 w-fit md:mx-0 mx-auto px-4 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
            <span>🕒</span>
            <span>Horarios de Atención: 09:30 a 13:00 y 17:00 a 20:30</span>
          </div>

        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-full bg-white dark:bg-gray-800 text-gray-800 dark:text-yellow-400 shadow-md hover:shadow-lg transition-all text-xl"
            title="Alternar Modo Oscuro"
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
          
          <button 
            onClick={() => setIsCartOpen(true)}
            className="relative bg-white dark:bg-gray-800 text-juanita-verde font-bold py-2 px-6 rounded-full shadow-md hover:shadow-lg transition-all items-center gap-2 hidden sm:flex"
          >
            🛒 Ver Carrito
            {cartItemsCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs w-6 h-6 flex items-center justify-center rounded-full">
                {cartItemsCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {loading ? (
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-juanita-verde"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400 font-medium animate-pulse">Cargando productos...</p>
        </div>
      ) : (
        <>
          <div className="max-w-6xl mx-auto mb-8 flex flex-col gap-4">
            
            {/* NUEVO: Barra de Búsqueda */}
            {/* NUEVO: Barra de Búsqueda Predictiva */}
            <div className="relative w-full z-40">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-gray-500 dark:text-gray-400 text-xl pointer-events-none">
                🔍
              </span>
              <input
                type="text"
                placeholder="Buscar productos (ej: banana, tomate...)"
                value={busqueda}
                onChange={manejarBusqueda}
                onFocus={() => busqueda.trim() !== '' && setMostrarSugerencias(true)}
                onBlur={() => setTimeout(() => setMostrarSugerencias(false), 200)} // Retraso vital para que funcione el clic
                className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-100 font-medium rounded-xl py-3 pl-12 pr-12 shadow-sm focus:outline-none focus:ring-2 focus:ring-juanita-verde transition-shadow"
              />
              
              {/* BOTÓN "X" PARA BORRAR BÚSQUEDA */}
              {busqueda && (
                <button
                  onClick={() => {
                    setBusqueda('');
                    setSugerencias([]);
                    setMostrarSugerencias(false);
                  }}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-juanita-rojo transition-colors"
                  title="Limpiar búsqueda"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </button>
              )}
              
              {/* Ventana flotante de sugerencias */}
              {mostrarSugerencias && sugerencias.length > 0 && (
                <ul className="absolute z-50 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl rounded-xl mt-2 overflow-hidden">
                  {sugerencias.map((producto) => (
                    <li
                      key={producto.id}
                      onMouseDown={() => seleccionarSugerencia(producto)}
                      className="px-4 py-3 hover:bg-juanita-verde/10 dark:hover:bg-juanita-verde/20 cursor-pointer border-b border-gray-100 dark:border-gray-700/50 last:border-0 flex justify-between items-center transition-colors"
                    >
                      <span className="font-semibold text-gray-700 dark:text-gray-200">{producto.nombre}</span>
                      <span className="text-sm text-juanita-verde font-bold">${producto.precio}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Filtros y Ordenamiento */}
            <div className="flex flex-col md:flex-row justify-between gap-4">
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide flex-1">
                {categorias.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setCategoriaActiva(cat);
                      setBusqueda(''); // Opcional: limpia la búsqueda si cambias de categoría
                    }}
                    className={`whitespace-nowrap px-5 py-2 rounded-full font-semibold transition-all shadow-sm ${
                      categoriaActiva === cat 
                        ? 'bg-juanita-verde text-gray-900' 
                        : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-green-50 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex-shrink-0">
                <select
                  value={ordenActivo}
                  onChange={(e) => setOrdenActivo(e.target.value)}
                  className="w-full md:w-auto bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 font-medium rounded-xl p-2.5 shadow-sm focus:outline-none focus:ring-2 focus:ring-juanita-verde cursor-pointer"
                >
                  <option value="defecto">Ordenar por...</option>
                  <option value="precio-menor">Menor a Mayor Precio</option>
                  <option value="precio-mayor">Mayor a Menor Precio</option>
                  <option value="a-z">Nombre (A - Z)</option>
                  <option value="z-a">Nombre (Z - A)</option>
                </select>
              </div>
            </div>
          </div>

          <main className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {productosProcesados.length > 0 ? (
              productosProcesados.map((prod) => (
                <ProductCard key={prod.id} producto={prod} onAddToCart={handleAddToCart} />
              ))
            ) : (
              <div className="col-span-full text-center py-12 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
                <span className="text-5xl block mb-4">🥕</span>
                <p className="text-gray-600 dark:text-gray-300 text-lg font-medium">
                  {busqueda ? `No encontramos resultados para "${busqueda}"` : "No hay productos disponibles por el momento."}
                </p>
                {busqueda && (
                  <button 
                    onClick={() => setBusqueda('')}
                    className="mt-4 text-juanita-verde font-bold hover:underline"
                  >
                    Ver todos los productos
                  </button>
                )}
              </div>
            )}
          </main>
        </>
      )}

      {/* Botón Flotante del Carrito */}
      <button
        onClick={() => setIsCartOpen(true)}
        className="fixed bottom-6 right-6 z-40 bg-juanita-verde text-gray-900 w-16 h-16 hover:brightness-95 rounded-full shadow-2xl flex items-center justify-center transition-all hover:scale-105 border-2 border-white dark:border-gray-800"
      >
        <span className="text-2xl relative right-0.5">🛒</span>
        {cartItemsCount > 0 && (
          <span className="absolute -top-2 -right-2 bg-juanita-rojo text-white text-xs font-bold w-7 h-7 flex items-center justify-center rounded-full border-2 border-white dark:border-gray-900">
            {cartItemsCount}
          </span>
        )}
      </button>

      <CartModal isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} cart={cart} setCart={setCart} empleadosData={empleadosData} />

      {/* Toast */}
      {toast.show && (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-gray-800 dark:bg-gray-100 text-white dark:text-gray-900 px-6 py-3 rounded-lg shadow-xl border border-gray-700 dark:border-gray-300 animate-fade-in-up z-50 flex items-center gap-3 whitespace-nowrap">
          <span className="font-medium">{toast.message}</span>
        </div>
      )}

    </div>
  );
}

export default App;