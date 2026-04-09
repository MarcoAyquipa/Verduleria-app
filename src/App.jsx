import React, { useState, useEffect } from 'react';
import Papa from 'papaparse';
import ProductCard from './components/ProductCard';
import CartModal from './components/CartModal';
import logoJuanita from './assets/fruyverJuanita.jpg';

function App() {
  const [products, setProducts] = useState([]);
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
  
  // NUEVO ESTADO: Guarda el texto de búsqueda
  const [busqueda, setBusqueda] = useState('');
  
  const [toast, setToast] = useState({ show: false, message: '' });
  const [loading, setLoading] = useState(true);
  
  const [darkMode, setDarkMode] = useState(() => 
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  // REEMPLAZAR CON TU LINK DE GOOGLE SHEETS
  const SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQHn6Kjv6Eyrw-ILe0OEb3-u71vFTuDbI3F9cDbBahZdCz1C7B3zy_L9WNThmd_xHzJKuAxOJTmNRxQ/pub?output=csv";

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
            .map(item => ({
              ...item,
              id: parseInt(item.id),
              precio: parseFloat(item.precio),
              incremento: parseFloat(item.incremento)
            }))
            // Filtramos los que no tienen nombre o no están disponibles (si usaste esa función)
            .filter(item => item.nombre && item.disponible && item.disponible.toLowerCase() === 'si');
          setProducts(cleanData);
          setLoading(false);
        },
      });
    };
    fetchProducts();
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleAddToCart = (producto, cantidad) => {
    setCart((prevCart) => {
      const existingProduct = prevCart.find((item) => item.id === producto.id);
      if (existingProduct) {
        return prevCart.map((item) =>
          item.id === producto.id 
            ? { ...item, quantity: item.quantity + cantidad }
            : item
        );
      }
      return [...prevCart, { ...producto, quantity: cantidad }];
    });
    setToast({ show: true, message: `✅ Agregaste ${cantidad} ${producto.unidad} de ${producto.nombre}` });
    setTimeout(() => { setToast({ show: false, message: '' }); }, 3000);
  };

  const cartItemsCount = cart.length;
  const categorias = ['Todas', ...new Set(products.map(producto => producto.categoria))];
  
  // LÓGICA ACTUALIZADA: Filtra por categoría Y TAMBIÉN por la búsqueda
  let productosProcesados = products.filter(producto => {
    const coincideCategoria = categoriaActiva === 'Todas' ? true : producto.categoria === categoriaActiva;
    // Comprueba si el nombre incluye lo que el usuario escribió (todo en minúsculas para que no haya problemas)
    const coincideBusqueda = (producto.nombre || "").toLowerCase().includes(busqueda.toLowerCase());
    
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
    <div className="min-h-screen bg-gray-200 dark:bg-gray-900 transition-colors duration-300 p-6 relative pb-24">
      
      <header className="max-w-6xl mx-auto mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="text-center md:text-left">
          <h1 className="text-4xl font-extrabold text-green-700 dark:text-green-500 flex items-center justify-center md:justify-start gap-4">
            Frutas y Verduras Juanita
            <img 
              src={logoJuanita} 
              alt="Logo Juanita" 
              className="w-16 h-16 md:w-20 md:h-20 object-cover rounded-full shadow-md border-2 border-green-200 dark:border-green-800" 
            />
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2">Elegí tus productos y hacé el pedido directo</p>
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
            className="relative bg-white dark:bg-gray-800 text-green-600 dark:text-green-400 font-bold py-2 px-6 rounded-full shadow-md hover:shadow-lg transition-all items-center gap-2 hidden sm:flex"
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
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400 font-medium animate-pulse">Cargando productos...</p>
        </div>
      ) : (
        <>
          <div className="max-w-6xl mx-auto mb-8 flex flex-col gap-4">
            
            {/* NUEVO: Barra de Búsqueda */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-gray-500 dark:text-gray-400 text-xl">
                🔍
              </span>
              <input
                type="text"
                placeholder="Buscar productos (ej: banana, tomate...)"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-100 font-medium rounded-xl py-3 pl-12 pr-4 shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition-shadow"
              />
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
                        ? 'bg-green-600 text-white' 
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
                  className="w-full md:w-auto bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 font-medium rounded-xl p-2.5 shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 cursor-pointer"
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
                    className="mt-4 text-green-600 dark:text-green-400 font-bold hover:underline"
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
        className="fixed bottom-6 right-6 z-40 bg-green-600 text-white w-16 h-16 rounded-full shadow-2xl flex items-center justify-center hover:bg-green-700 transition-all hover:scale-105 border-2 border-white dark:border-gray-800"
      >
        <span className="text-2xl relative right-0.5">🛒</span>
        {cartItemsCount > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold w-7 h-7 flex items-center justify-center rounded-full border-2 border-white dark:border-gray-900">
            {cartItemsCount}
          </span>
        )}
      </button>

      <CartModal isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} cart={cart} setCart={setCart} />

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