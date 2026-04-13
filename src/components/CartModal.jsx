import React, { useState, useEffect } from 'react';

// Función para determinar el empleado según la hora actual
const obtenerEmpleadoPorHora = (lista) => {
  const ahora = new Date();
  const minutosHoy = ahora.getHours() * 60 + ahora.getMinutes();

  // Definimos los rangos en minutos totales del día
  const inicioM = 9 * 60 + 30; // 09:30 -> 570 min
  const finM = 13 * 60;        // 13:00 -> 780 min
  
  const inicioT = 17 * 60;     // 17:00 -> 1020 min
  const finT = 20 * 60 + 30;   // 20:30 -> 1230 min
  const mitadT = 18 * 60 + 45; // 18:45 (Corte para repartir entre Marco y Vicente)

  // LÓGICA DE ASIGNACIÓN
  // 1. Mañana (Fernando)
  if (minutosHoy >= inicioM && minutosHoy < finM) return lista[0].numero;

  // 2. Tarde - Primera mitad (Marco)
  if (minutosHoy >= inicioT && minutosHoy < mitadT) return lista[1].numero;

  // 3. Tarde - Segunda mitad (Vicente)
  if (minutosHoy >= mitadT && minutosHoy < finT) return lista[2].numero;

  // 4. Si está cerrado, dejamos por defecto al del primer turno o al que prefieras
  return lista[0].numero; 
};

const CartModal = ({ isOpen, onClose, cart, setCart,empleadosData }) => {
  const [cliente, setCliente] = useState({ nombre: '', direccion: '' });
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  // NUEVO ESTADO: Controla si es envío o retiro
  const [tipoEntrega, setTipoEntrega] = useState('Envio');
  // NUEVO ESTADO: Controla si estamos viendo el carrito (paso 1) o la confirmación final (paso 2)
  const [pasoConfirmacion, setPasoConfirmacion] = useState(false);
  
 // MAGIA: Usamos los empleados del Excel. 
  // Si por alguna razón el Excel tarda en cargar o se borró, usamos un "salvavidas" por defecto.
  const sucursales = empleadosData && empleadosData.length >= 3 ? empleadosData : [
    { id: '1', nombre: '👨Fernando (Turno Mañana)', numero: '543413928191' },
    { id: '2', nombre: '👨Marco (Turno Tarde)', numero: '543413857669' },
    { id: '3', nombre: '👨Vicente (Turno Tarde)', numero: '543416520728' }
  ];

  // MAGIA: El estado inicial ahora se calcula solo al abrir el carrito
  const [contactoSeleccionado, setContactoSeleccionado] = useState(() => 
    obtenerEmpleadoPorHora(sucursales)
  );

  useEffect(() => {
    if (isOpen) {
      setContactoSeleccionado(obtenerEmpleadoPorHora(sucursales));
    }
  }, [isOpen, sucursales]); // Escucha la variable isOpen, si queremos que se pueda seleccionar cualquier empleado borrar sucursales y dejar([isOpen])

  // Cuando el modal se cierra, nos aseguramos de volver al paso 1 para la próxima vez
  const handleClose = () => {
    setPasoConfirmacion(false);
    onClose();
  };

  if (!isOpen) return null;

  // 1. Calculamos el subtotal general de todo el carrito
  const subtotal = cart.reduce((acc, item) => acc + (item.precio * item.quantity), 0);
  
  // 2. Sumamos solo la plata de los productos que SÍ aceptan descuento (todo lo que NO diga "maple")
  const subtotalEligible = cart.reduce((acc, item) => {
    if (!item.nombre.toLowerCase().includes('maple')) {
      return acc + (item.precio * item.quantity);
    }
    return acc;
  }, 0);

  // 3. Verificamos si cumple la meta ($12.000 en efectivo)
  const cumpleMeta = metodoPago === 'Efectivo' && subtotal > 12000;
  
  // 4. Calculamos el 10% SOLO sobre la bolsa elegible
  const montoDescuento = cumpleMeta ? subtotalEligible * 0.10 : 0;
  
  // 5. El descuento solo "aplica" visualmente si logramos descontar más de $0
  const aplicaDescuento = montoDescuento > 0;
  const totalFinal = subtotal - montoDescuento;

  const handleInputChange = (e) => {
    setCliente({
      ...cliente,
      [e.target.name]: e.target.value
    });
  };

  // NUEVA FUNCIÓN: Genera el texto del mensaje (la separamos para poder usarla en la vista previa y en el envío)
  const generarMensajeWhatsApp = () => {
    let mensaje = `🥬 *¡Hola! Soy ${cliente.nombre}. Quisiera realizar el siguiente pedido:*\n\n`;

    cart.forEach(item => {
      const subtotalItem = item.precio * item.quantity;
      mensaje += `• ${item.quantity} ${item.unidad} - ${item.nombre} ($${subtotalItem.toFixed(2)})\n`;
    });

    mensaje += `\n💳 *Método de pago:* ${metodoPago}\n`;

    if (aplicaDescuento) {
      mensaje += `🛒 *Subtotal:* $${subtotal.toFixed(2)}\n`;
      mensaje += `🎁 *Descuento (10% Efectivo):* -$${montoDescuento.toFixed(2)}\n`;
    }

    mensaje += `💰 *TOTAL A PAGAR: $${totalFinal.toFixed(2)}*\n`;
    
    if (tipoEntrega === 'Envio') {
      mensaje += `📍 *Dirección de envío:* ${cliente.direccion}\n\n`;
    } else {
      mensaje += `🏬 *Método de entrega:* Paso a retirarlo por el local.\n\n`;
    }

    mensaje += "¿Me confirman si toman el pedido? ¡Gracias!";
    
    return mensaje;
  };

  const handleAvanzarConfirmacion = () => {
    if (!cliente.nombre.trim()) {
      alert("Por favor, ingresá tu nombre para poder enviar el pedido.");
      return;
    }
    // Solo pedimos dirección obligatoria si eligió "Envío"
    if (tipoEntrega === 'Envio' && !cliente.direccion.trim()) {
      alert("Por favor, ingresá tu dirección para el envío.");
      return;
    }
    setPasoConfirmacion(true);
  };

  const handleCheckoutWhatsAppFinal = () => {
    const mensaje = generarMensajeWhatsApp();
    
    // Opcional: Vaciar el carrito después de enviar
    setCart([]);
    
    // MAGIA: Ahora usamos la variable 'contactoSeleccionado' en lugar del número fijo
    const url = `https://wa.me/${contactoSeleccionado}?text=${encodeURIComponent(mensaje)}`;
    window.open(url, '_blank');
    handleClose(); // Cerramos el modal
  };

  const removeFromCart = (id) => {
    setCart((prevCart) => prevCart.filter(item => item.id !== id));
  };

  const handleSumar = (item) => {
    // MAGIA: Auto-upgrade desde adentro del carrito
    if (item.nombre.toLowerCase().includes('media docena') && item.variantes) {
      const varianteDocena = item.variantes.find(v => 
        v.nombre.toLowerCase().includes('docena') && !v.nombre.toLowerCase().includes('media')
      );

      if (varianteDocena) {
        setCart((prevCart) => {
          // 1. Sacamos la media docena que el cliente está intentando sumar
          const carritoSinMedia = prevCart.filter(c => c.id !== item.id);
          
          // 2. Reconstruimos los datos para armar la "Docena"
          const idBase = item.id.toString().split('-')[0];
          const nombreBase = item.nombre.split(' (')[0];
          const idDocena = `${idBase}-${varianteDocena.nombre}`;

          // 3. Nos fijamos si, por casualidad, el cliente YA tenía otra Docena en el carrito
          const yaTeniaDocena = carritoSinMedia.find(c => c.id === idDocena);

          if (yaTeniaDocena) {
            // Si ya la tenía, le sumamos 1 cantidad a esa docena existente
            return carritoSinMedia.map(c => 
              c.id === idDocena ? { ...c, quantity: c.quantity + 1 } : c
            );
          } else {
            // Si no la tenía, creamos el producto "Docena" nuevo y lo metemos al carrito
            const productoDocena = {
              ...item,
              id: idDocena,
              nombre: `${nombreBase} (${varianteDocena.nombre})`,
              precio: varianteDocena.precio,
              quantity: 1, // Es 1 Docena
              unidad: 'unid.',
              incremento: 1
            };
            return [...carritoSinMedia, productoDocena];
          }
        });
        return; // Cortamos la función acá para que no haga la suma normal
      }
    }

    // Comportamiento normal para sumar papas, tomates o docenas normales
    setCart((prevCart) => prevCart.map(c => {
      if (c.id === item.id) {
        const nuevaCantidad = parseFloat((c.quantity + c.incremento).toFixed(2));
        return { ...c, quantity: nuevaCantidad };
      }
      return c;
    }));
  };

  const handleRestar = (item) => {
    setCart((prevCart) => prevCart.map(c => {
      if (c.id === item.id && c.quantity > c.incremento) {
        const nuevaCantidad = parseFloat((c.quantity - c.incremento).toFixed(2));
        return { ...c, quantity: nuevaCantidad };
      }
      return c;
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex justify-center items-center p-4">
      <div className="bg-white dark:bg-[#363A40] rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh] border border-gray-200 dark:border-gray-700 transition-all duration-300">
        
        {/* ENCABEZADO DINÁMICO */}
        <div className="p-5 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900/50">
          <div className="flex items-center gap-3">
            {/* Si estamos en el paso de confirmación, mostramos botón de volver */}
            {pasoConfirmacion && (
              <button 
                onClick={() => setPasoConfirmacion(false)}
                className="text-gray-500 hover:text-juanita-verde dark:hover:text-juanita-verde transition-colors p-1"
                title="Volver a editar el carrito"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>
            )}
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              {pasoConfirmacion ? "Confirmar Envío" : "Tu Pedido"}
            </h2>
          </div>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* CONTENIDO DEL MODAL (Depende del paso) */}
        {!pasoConfirmacion ? (
          /* ========================================================= */
          /* PASO 1: CARRITO COMPACTO (Productos + Formulario)         */
          /* ========================================================= */
          <>
            {/* CONTENEDOR SCROLLEABLE PRINCIPAL */}
            <div className="p-5 overflow-y-auto flex-1">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10">
                  <span className="text-4xl mb-4">🛒</span>
                  <p className="text-gray-500 dark:text-gray-400 font-medium">Tu carrito está vacío.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-6">
                  {/* 1. LISTA DE PRODUCTOS COMPACTA */}
                  <ul className="flex flex-col">

                    {/* NUEVO: Encabezado de la lista con botón Vaciar */}
                    <div className="flex justify-between items-end border-b border-gray-200 dark:border-gray-700 pb-2 mb-3">
                      <span className="text-sm font-bold text-gray-500 dark:text-gray-400">Detalle de tu pedido</span>
                      <button 
                        onClick={() => setCart([])} 
                        className="text-sm text-juanita-rojo hover:brightness-110 font-bold transition-colors flex items-center gap-1"
                      >
                        Vaciar carrito🗑️
                      </button>
                    </div>

                    {cart.map((item) => (
                      <li key={item.id} className="py-2.5 border-b border-gray-200 dark:border-gray-700/70 last:border-0 last:pb-0">
                        {/* FILA SUPERIOR: Nombre y botón de eliminar */}
                        <div className="flex justify-between items-start mb-1">
                          <h4 className="font-bold text-gray-800 dark:text-gray-100 text-[15px] leading-tight pr-4">
                            {item.nombre}
                          </h4>
                          <button onClick={() => removeFromCart(item.id)} className="text-juanita-rojo hover:brightness-110 transition-colors p-1 -mr-1 -mt-1" title="Eliminar producto">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                          </button>
                        </div>

                        {/* FILA INFERIOR: Controles de cantidad y Precio */}
                        <div className="flex justify-between items-end">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center bg-gray-100 dark:bg-gray-800/80 rounded-lg p-1 border border-gray-200 dark:border-gray-700">
                              <button onClick={() => handleRestar(item)} className="w-7 h-7 flex items-center justify-center bg-white dark:bg-gray-700 rounded text-gray-800 dark:text-gray-200 shadow-sm font-bold text-lg leading-none active:scale-95 transition-transform">-</button>
                              <span className="w-10 text-center text-sm font-bold text-gray-800 dark:text-gray-100">{item.quantity}</span>
                              <button onClick={() => handleSumar(item)} className="w-7 h-7 flex items-center justify-center bg-white dark:bg-gray-700 rounded text-gray-800 dark:text-gray-200 shadow-sm font-bold text-lg leading-none active:scale-95 transition-transform">+</button>
                            </div>
                            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">{item.unidad}</span>
                          </div>
                          <span className="font-bold text-juanita-verde text-lg">${(item.precio * item.quantity).toFixed(2)}</span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* 2. FORMULARIO DENTRO DEL SCROLL */}
                  <div className="flex flex-col gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    
                    <div className="bg-yellow-100 dark:bg-yellow-900/40 text-yellow-800 dark:text-yellow-300 border border-juanita-rojo shadow-inner p-3 rounded-xl text-sm text-center flex flex-col gap-1">
                      <span>💡 ¡Llevando más de $12.000 y pagando en <strong>Efectivo</strong> tenés un <strong>10% de descuento</strong>!</span>
                      <span className="text-xs opacity-80 font-medium">*(El descuento no aplica a productos que ya se encuentran en oferta, como Maples).*</span>
                    </div>

                    {/* NUEVO: Cartel de Horarios */}
                    <div className="bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 p-3 rounded-xl text-sm text-center border border-blue-200 dark:border-blue-800/50">
                      🕒 <strong>Horarios de atención:</strong> 09:30 a 13:00 y 17:00 a 20:30. <br className="hidden sm:block" />
                      <span className="opacity-80 text-xs">Los pedidos fuera de horario se preparan al abrir.</span>
                    </div>
                    
                    <div className="flex flex-col gap-3">
                      <input type="text" name="nombre" placeholder="👤 Tu Nombre" value={cliente.nombre} onChange={handleInputChange} className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-juanita-verde" />
                      
                      <div className="flex gap-2 bg-gray-200/50 dark:bg-gray-900/50 p-1 rounded-xl border border-gray-200 dark:border-gray-700/50">
                        <button type="button" onClick={() => setTipoEntrega('Envio')} className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all duration-200 flex items-center justify-center gap-2 ${tipoEntrega === 'Envio' ? 'bg-white dark:bg-gray-700 shadow-sm text-juanita-verde' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>🚚 Envío</button>
                        <button type="button" onClick={() => setTipoEntrega('Retiro')} className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all duration-200 flex items-center justify-center gap-2 ${tipoEntrega === 'Retiro' ? 'bg-white dark:bg-gray-700 shadow-sm text-juanita-verde' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>🏬 Retiro</button>
                      </div>

                      {tipoEntrega === 'Envio' && (
                        <input type="text" name="direccion" placeholder="📍 Dirección de envío (Ej: San Martín 123)" value={cliente.direccion} onChange={handleInputChange} className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-juanita-verde animate-fade-in-up" />
                      )}

                      <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)} className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-juanita-verde cursor-pointer font-medium mt-1">
                        <option value="Efectivo">💵 Pago en Efectivo</option>
                        <option value="Mercado Pago">📱 Mercado Pago</option>
                        <option value="Transferencia">🏦 Transferencia Bancaria</option>
                        <option value="Débito / Crédito">💳 Débito / Crédito</option>
                      </select>
                    </div>
                  </div>

                </div>
              )}
            </div>

            {/* 3. PIE DEL MODAL (FIJO ABAJO) */}
            {cart.length > 0 && (
              <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-juanita-ladrillo dark:bg-juanita-ladrillo/90 flex flex-col gap-3 shadow-[0_-5px_15px_-5px_rgba(0,0,0,0.1)]">
                <div className="flex flex-col gap-1">
                  {aplicaDescuento ? (
                    <>
                      <div className="flex justify-between items-center text-white font-bold text-sm"><span>Subtotal:</span><span className="line-through">${subtotal.toFixed(2)}</span></div>
                      <div className="flex justify-between items-center text-juanita-verde font-medium text-sm"><span>Descuento (10%):</span><span>-${montoDescuento.toFixed(2)}</span></div>
                    </>
                  ) : null}
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-base font-bold text-white font-bold">Total a pagar:</span>
                    <span className="text-2xl font-black text-juanita-verde">${totalFinal.toFixed(2)}</span>
                  </div>
                </div>
                
                <button 
                  onClick={handleAvanzarConfirmacion}
                  className="w-full bg-juanita-verde hover:brightness-95 text-gray-900 font-bold py-3.5 px-4 rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 text-lg"
                >
                  Continuar
                </button>

                {/* NUEVO BOTÓN: Seguir Comprando */}
                <button 
                  onClick={handleClose}
                  className="w-full bg-transparent hover:bg-white/10 dark:hover:bg-black/10 text-white font-semibold py-2.5 px-4 rounded-xl border border-white/30 hover:border-white/60 transition-colors flex items-center justify-center text-sm"
                >
                  Seguir comprando
                </button>
              
              </div>
            )}
          </>
        ) : (
          /* ========================================================= */
          /* PASO 2: VISTA PREVIA (Simula el chat de WhatsApp)         */
          /* ========================================================= */
          <div className="flex flex-col flex-1 overflow-hidden bg-gray-100 dark:bg-gray-900">
            
            <div className="p-4 bg-gray-100 dark:bg-gray-900 flex-1 overflow-y-auto">
              <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-4">
                Así se verá el mensaje que vamos a enviar:
              </p>
              
              {/* BUBBLE ESTILO WHATSAPP */}
              <div className="bg-[#e1f5fe] dark:bg-[#005c4b] p-4 rounded-2xl rounded-tr-none shadow-sm max-w-[90%] ml-auto border border-[#b3e5fc] dark:border-[#004d40]">
                <p className="whitespace-pre-wrap text-gray-800 dark:text-gray-100 font-mono text-sm leading-relaxed">
                  {generarMensajeWhatsApp()}
                </p>
              </div>
            </div>

            <div className="p-5 border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800 flex flex-col gap-3">
              
              {/* NUEVO: SELECTOR DE SUCURSAL / CONTACTO */}
              <div className="flex flex-col gap-1.5 mb-1">
                <label className="text-sm font-semibold text-white font-bold">
                  ¿Quien te está atendiendo ahora?
                </label>
                <select 
                  value={contactoSeleccionado} 
                  onChange={(e) => setContactoSeleccionado(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-juanita-verde cursor-pointer font-medium shadow-sm transition-all"
                >
                  {sucursales.map(suc => (
                    <option key={suc.id} value={suc.numero}>
                      {suc.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <button 
                onClick={handleCheckoutWhatsAppFinal}
                className="w-full bg-[#25D366] hover:bg-[#128C7E] text-white font-bold py-3.5 px-4 rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 text-lg"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 fill-current" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.347-.272.297-1.04 1.016-1.04 2.479 0 1.463 1.065 2.876 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
                Enviar pedido a la verdulería
              </button>
              
              <button 
                onClick={() => setPasoConfirmacion(false)}
                className="w-full bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-bold py-3 px-4 rounded-xl border border-gray-300 dark:border-gray-600 transition-colors flex items-center justify-center text-sm"
              >
                Volver y editar pedido
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartModal;