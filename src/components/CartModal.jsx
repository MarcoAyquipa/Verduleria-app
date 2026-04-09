import React, { useState } from 'react';

const CartModal = ({ isOpen, onClose, cart, setCart }) => {
  const [cliente, setCliente] = useState({ nombre: '', direccion: '' });
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  
  // NUEVO ESTADO: Controla si estamos viendo el carrito (paso 1) o la confirmación final (paso 2)
  const [pasoConfirmacion, setPasoConfirmacion] = useState(false);

  // Cuando el modal se cierra, nos aseguramos de volver al paso 1 para la próxima vez
  const handleClose = () => {
    setPasoConfirmacion(false);
    onClose();
  };

  if (!isOpen) return null;

  const subtotal = cart.reduce((acc, item) => acc + (item.precio * item.quantity), 0);
  const aplicaDescuento = metodoPago === 'Efectivo' && subtotal > 12000;
  const montoDescuento = aplicaDescuento ? subtotal * 0.10 : 0;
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
    mensaje += `📍 *Dirección de envío:* ${cliente.direccion}\n\n`;
    mensaje += "¿Me confirman si toman el pedido? ¡Gracias!";
    
    return mensaje;
  };

  const handleAvanzarConfirmacion = () => {
    if (!cliente.nombre.trim() || !cliente.direccion.trim()) {
      alert("Por favor, ingresá tu nombre y dirección para poder enviar el pedido.");
      return;
    }
    // Si los datos están bien, pasamos a la pantalla de confirmación
    setPasoConfirmacion(true);
  };

  const handleCheckoutWhatsAppFinal = () => {
    const numeroVerduleria = "5493413857669"; // Cambiar por tu número real
    const mensaje = generarMensajeWhatsApp();
    
    // Opcional: Vaciar el carrito después de enviar
    setCart([]);
    
    const url = `https://wa.me/${numeroVerduleria}?text=${encodeURIComponent(mensaje)}`;
    window.open(url, '_blank');
    handleClose(); // Cerramos el modal
  };

  const removeFromCart = (id) => {
    setCart((prevCart) => prevCart.filter(item => item.id !== id));
  };

  const handleSumar = (item) => {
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
    <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh] border border-gray-200 dark:border-gray-700 transition-all duration-300">
        
        {/* ENCABEZADO DINÁMICO */}
        <div className="p-5 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900/50">
          <div className="flex items-center gap-3">
            {/* Si estamos en el paso de confirmación, mostramos botón de volver */}
            {pasoConfirmacion && (
              <button 
                onClick={() => setPasoConfirmacion(false)}
                className="text-gray-500 hover:text-green-600 dark:hover:text-green-400 transition-colors p-1"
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
          /* PASO 1: CARRITO NORMAL (Lista de productos y formulario)  */
          /* ========================================================= */
          <>
            <div className="p-5 overflow-y-auto flex-1">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10">
                  <span className="text-4xl mb-4">🛒</span>
                  <p className="text-gray-500 dark:text-gray-400 font-medium">Tu carrito está vacío.</p>
                </div>
              ) : (
                <ul className="space-y-4">
                  {cart.map((item) => (
                    <li key={item.id} className="flex flex-col sm:flex-row sm:justify-between sm:items-center border-b border-gray-100 dark:border-gray-700/50 pb-4 last:border-0 last:pb-0 gap-3">
                      <div className="flex-1">
                        <p className="font-bold text-gray-800 dark:text-gray-200">{item.nombre}</p>
                        <div className="flex items-center gap-3 mt-2">
                          <div className="flex items-center bg-gray-100 dark:bg-gray-900 rounded-lg p-1 border border-gray-200 dark:border-gray-600">
                            <button onClick={() => handleRestar(item)} className="w-7 h-7 flex items-center justify-center bg-white dark:bg-gray-700 rounded text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600 shadow-sm font-bold">-</button>
                            <span className="w-12 text-center text-sm font-bold text-gray-800 dark:text-gray-100">{item.quantity}</span>
                            <button onClick={() => handleSumar(item)} className="w-7 h-7 flex items-center justify-center bg-white dark:bg-gray-700 rounded text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600 shadow-sm font-bold">+</button>
                          </div>
                          <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">{item.unidad}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-4 mt-2 sm:mt-0">
                        <span className="font-bold text-lg text-green-600 dark:text-green-400">${(item.precio * item.quantity).toFixed(2)}</span>
                        <button onClick={() => removeFromCart(item.id)} className="flex items-center justify-center w-9 h-9 bg-red-50 hover:bg-red-100 dark:bg-red-900/30 dark:hover:bg-red-900/50 text-red-500 rounded-lg transition-colors shadow-sm" title="Eliminar producto">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 flex flex-col gap-4">
                <div className="bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300 p-3 rounded-xl text-sm text-center border border-green-200 dark:border-green-800/50">
                  💡 ¡Llevando más de $12.000 y pagando en <strong>Efectivo</strong> tenés un <strong>10% de descuento</strong>!
                </div>
                <div className="flex flex-col gap-3">
                  <input type="text" name="nombre" placeholder="👤 Tu Nombre" value={cliente.nombre} onChange={handleInputChange} className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                  <input type="text" name="direccion" placeholder="📍 Dirección de envío (Ej: San Martín 123)" value={cliente.direccion} onChange={handleInputChange} className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                  <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)} className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 cursor-pointer font-medium">
                    <option value="Efectivo">💵 Pago en Efectivo</option>
                    <option value="Mercado Pago">📱 Mercado Pago</option>
                    <option value="Transferencia">🏦 Transferencia Bancaria</option>
                    <option value="Débito / Crédito">💳 Débito / Crédito</option>
                  </select>
                </div>
                <div className="mt-2 flex flex-col gap-1">
                  {aplicaDescuento ? (
                    <>
                      <div className="flex justify-between items-center text-gray-500 dark:text-gray-400"><span>Subtotal:</span><span className="line-through">${subtotal.toFixed(2)}</span></div>
                      <div className="flex justify-between items-center text-green-600 dark:text-green-400 font-medium"><span>Descuento (10%):</span><span>-${montoDescuento.toFixed(2)}</span></div>
                    </>
                  ) : null}
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-lg font-bold text-gray-700 dark:text-gray-300">Total a pagar:</span>
                    <span className="text-3xl font-black text-green-600 dark:text-green-400">${totalFinal.toFixed(2)}</span>
                  </div>
                </div>
                
                {/* BOTÓN QUE AHORA LLEVA AL PASO 2 */}
                <button 
                  onClick={handleAvanzarConfirmacion}
                  className="w-full bg-green-600 hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 text-lg"
                >
                  Continuar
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
              <button 
                onClick={handleCheckoutWhatsAppFinal}
                className="w-full bg-[#25D366] hover:bg-[#128C7E] text-white font-bold py-3.5 px-4 rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 text-lg"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 fill-current" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.347-.272.297-1.04 1.016-1.04 2.479 0 1.463 1.065 2.876 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
                Enviar pedido a la verdulería
              </button>
              
              <button 
                onClick={() => setPasoConfirmacion(false)}
                className="w-full bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold py-3 px-4 rounded-xl border border-gray-300 dark:border-gray-600 transition-colors flex items-center justify-center text-sm"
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