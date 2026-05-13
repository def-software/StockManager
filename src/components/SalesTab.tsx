import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingCart, 
  Trash2, 
  Plus, 
  Minus, 
  Coins, 
  X, 
  Receipt, 
  ArrowLeft,
  CheckCircle,
  Barcode,
  Sparkles,
  Printer
} from 'lucide-react';
import { CartItem, Product } from '../types';

interface SalesTabProps {
  cart: CartItem[];
  onUpdateCartQuantity: (productId: string, quantity: number) => void;
  onRemoveFromCart: (productId: string) => void;
  onClearCart: () => void;
  onCheckout: () => void;
  products: Product[];
  onAddToCart: (product: Product, quantity: number) => void;
  onNavigateToTab: (tab: string) => void;
}

export default function SalesTab({ 
  cart, 
  onUpdateCartQuantity, 
  onRemoveFromCart, 
  onClearCart, 
  onCheckout,
  products,
  onAddToCart,
  onNavigateToTab
}: SalesTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [discountType, setDiscountType] = useState<'none' | '5%' | '10%'>('none');
  const [clientCash, setClientCash] = useState<string>('');
  const [checkoutReceipt, setCheckoutReceipt] = useState<{
    id: string;
    items: { name: string; price: number; quantity: number }[];
    subtotal: number;
    tax: number;
    discount: number;
    total: number;
    cash: number;
    change: number;
  } | null>(null);

  // Filter products for quick search add in POS
  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return products.filter(p => 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      p.sku.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [products, searchQuery]);

  // Subtotal, Tax and Total computations
  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  }, [cart]);

  const discountAmount = useMemo(() => {
    if (discountType === '5%') return subtotal * 0.05;
    if (discountType === '10%') return subtotal * 0.10;
    return 0;
  }, [subtotal, discountType]);

  const subtotalAfterDiscount = subtotal - discountAmount;
  const tax = subtotalAfterDiscount * 0.16; // Standard 16% IVA
  const total = subtotalAfterDiscount + tax;

  const calculatedChange = useMemo(() => {
    const cashValue = Number(clientCash);
    if (isNaN(cashValue) || cashValue <= 0 || cashValue < total) return 0;
    return cashValue - total;
  }, [clientCash, total]);

  // Process manual transaction checklist
  const handleProcessCheckout = () => {
    if (cart.length === 0) return;

    const cashPaid = Number(clientCash) || total;
    if (cashPaid < total) {
      alert('El efectivo recibido es menor al total de la venta.');
      return;
    }

    // Capture receipt state
    setCheckoutReceipt({
      id: `TX-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      items: cart.map(item => ({
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity
      })),
      subtotal,
      tax,
      discount: discountAmount,
      total,
      cash: cashPaid,
      change: cashPaid - total
    });

    onCheckout(); // Decrement quantities in main state and log transaction
    setClientCash('');
    setDiscountType('none');
  };

  return (
    <div className="space-y-6" id="sales-tab-container">
      {/* Tab Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2" id="sales-tab-header">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Punto de Venta (POS)</h2>
          <p className="text-xs text-slate-500">
            Administre compras directas, aplique descuentos y complete transacciones fiscales.
          </p>
        </div>
        <div className="flex gap-2">
          {cart.length > 0 && (
            <button 
              onClick={() => {
                if (confirm('¿Está seguro de cancelar y vaciar el carrito actual?')) {
                  onClearCart();
                }
              }}
              className="px-3 py-1.5 border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-lg text-xs font-semibold cursor-pointer"
              id="clear-cart-button"
            >
              Cancelar Transacción
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="sales-content-grid">
        
        {/* Left Columns (Col Span 2): Cart Operations & Catalog Finder */}
        <div className="lg:col-span-2 space-y-4" id="sales-cart-column">
          
          {/* Quick Find Product Input inside POS */}
          <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs space-y-3" id="pos-quick-add-search">
            <h3 className="font-semibold text-slate-900 text-xs uppercase tracking-wider text-slate-500">Lector Rápido / Catálogo express</h3>
            <div className="relative">
              <ShoppingCart className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input 
                type="text"
                placeholder="Escriba código SKU o Nombre del producto..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-1 focus:ring-slate-900"
                id="pos-search-input"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2.5 text-xs text-slate-450 hover:text-slate-650"
                >
                  Limpiar
                </button>
              )}
            </div>

            {/* Quick search output list */}
            {filteredProducts.length > 0 && (
              <div className="bg-slate-50 p-2.5 rounded-lg max-h-48 overflow-y-auto border border-slate-100 space-y-1" id="filter-add-results">
                {filteredProducts.map(p => (
                  <div key={p.id} className="flex items-center justify-between p-1.5 hover:bg-white rounded-md transition-all text-xs" id={`search-add-row-${p.id}`}>
                    <div>
                      <p className="font-semibold text-slate-800">{p.name} <span className="text-[10px] text-slate-400 font-mono">({p.sku})</span></p>
                      <p className="text-[10px] text-slate-500">${p.price.toFixed(2)} - Stock: {p.stock} un</p>
                    </div>
                    <button
                      onClick={() => {
                        onAddToCart(p, 1);
                        setSearchQuery('');
                      }}
                      disabled={p.stock <= 0}
                      className="px-2 py-1 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 text-white disabled:text-slate-400 rounded-md text-[10px] font-semibold transition-all cursor-pointer"
                    >
                      {p.stock <= 0 ? 'Sin stock' : 'Agregar +1'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cart Table Container */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden" id="pos-cart-list-container">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
              <span className="text-xs font-semibold uppercase tracking-wider">Productos en Carrito</span>
              <span className="text-xs font-bold font-mono bg-indigo-505 bg-white/20 px-2.5 py-0.5 rounded-full">
                {cart.reduce((s, i) => s + i.quantity, 0)} items
              </span>
            </div>

            {cart.length === 0 ? (
              <div className="text-center py-16 text-slate-400 flex flex-col items-center justify-center gap-3">
                <ShoppingCart className="h-10 w-10 text-slate-300 stroke-[1.5]" />
                <div className="text-xs max-w-xs space-y-1">
                  <p className="font-medium text-slate-700">El carrito de compras está vacío.</p>
                  <p className="text-slate-400 text-[11px]">
                    Use la solapa <strong className="font-semibold text-indigo-600 cursor-pointer" onClick={() => onNavigateToTab('scanner')}>"Escáner de código de barras"</strong> o busque un SKU arriba para agregar productos.
                  </p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto" id="cart-items-table">
                 {cart.map((item) => (
                   <div key={item.product.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/50 transition-all text-xs sm:text-sm gap-3" id={`cart-row-${item.product.id}`}>
                     {/* Left side: Product Header metadata */}
                     <div className="min-w-0 flex-1">
                       <div className="flex items-start justify-between sm:items-center gap-2">
                         <div className="flex items-center gap-2.5 min-w-0">
                           <span className={`w-8 h-8 rounded-md bg-${item.product.colorCode}-50 text-${item.product.colorCode}-700 font-bold text-[10px] flex items-center justify-center shrink-0 uppercase border border-${item.product.colorCode}-100`}>
                             {item.product.category.substring(0, 3)}
                           </span>
                           <div className="truncate">
                             <h4 className="font-bold text-slate-900 truncate" title={item.product.name}>{item.product.name}</h4>
                             <p className="font-mono text-[10px] text-slate-400">SKU: {item.product.sku}</p>
                           </div>
                         </div>
                         {/* Remove button displayed on right side of top block for compact widths */}
                         <button 
                           onClick={() => onRemoveFromCart(item.product.id)}
                           className="sm:hidden text-slate-400 hover:text-rose-600 p-1.5 hover:bg-rose-50 rounded"
                           title="Quitar"
                         >
                           <Trash2 className="h-4 w-4" />
                         </button>
                       </div>
                     </div>

                     {/* Right side: Controls & Value info - stacks on mobile, wraps on desktop */}
                     <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0 bg-slate-50 sm:bg-transparent p-2 sm:p-0 rounded-lg border border-slate-100 sm:border-0">
                       
                       {/* Price info column */}
                       <div>
                         {/* Responsive label */}
                         <span className="sm:hidden text-[9px] uppercase font-bold text-slate-400 block mb-0.5">Precio c/u</span>
                         <p className="font-mono text-slate-600 sm:text-slate-900 text-left sm:text-right w-auto sm:w-16">
                           ${item.product.price.toFixed(2)}
                         </p>
                       </div>

                       {/* Quantity Selector controls */}
                       <div className="flex flex-col items-start sm:items-center">
                         <span className="sm:hidden text-[9px] uppercase font-bold text-slate-400 block mb-0.5">Cantidad</span>
                         <div className="flex items-center gap-1 bg-white sm:bg-slate-150 rounded-lg p-0.5 border border-slate-200">
                           <button 
                             onClick={() => {
                               if (item.quantity > 1) {
                                 onUpdateCartQuantity(item.product.id, item.quantity - 1);
                               } else {
                                 onRemoveFromCart(item.product.id);
                               }
                             }}
                             className="h-6 w-6 rounded-md hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold"
                           >
                             <Minus className="h-3 w-3" />
                           </button>
                           <span className="font-semibold font-mono text-xs w-6 text-center">{item.quantity}</span>
                           <button 
                             onClick={() => {
                               if (item.quantity < item.product.stock) {
                                 onUpdateCartQuantity(item.product.id, item.quantity + 1);
                               } else {
                                 alert(`Límite máximo de stock alcanzado: solo quedan ${item.product.stock} unidades de este producto.`);
                               }
                             }}
                             className="h-6 w-6 rounded-md hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold"
                           >
                             <Plus className="h-3 w-3" />
                           </button>
                         </div>
                       </div>

                       {/* Total for this product */}
                       <div className="text-right">
                         <span className="sm:hidden text-[9px] uppercase font-bold text-slate-400 block mb-0.5">Subtotal</span>
                         <p className="font-mono font-bold text-slate-900 w-auto sm:w-16 text-right">
                           ${(item.product.price * item.quantity).toFixed(2)}
                         </p>
                       </div>

                       {/* Remove button displayed inside standard list on desktop widths */}
                       <button 
                         onClick={() => onRemoveFromCart(item.product.id)}
                         className="hidden sm:block text-slate-400 hover:text-rose-600 p-1.5 hover:bg-rose-50 rounded animate-colors"
                         title="Quitar"
                       >
                         <Trash2 className="h-4 w-4" />
                       </button>
                     </div>
                   </div>
                 ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Checkout Billing Summary */}
        <div className="space-y-4" id="sales-billing-column">
          <div className="bg-white rounded-xl border border-slate-100 shadow-xs p-5 space-y-4" id="pos-billing-summary-card">
            <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-3 uppercase tracking-wider text-slate-500">Monto del Ticket</h3>
            
            {/* Quick Discounts selection */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1.5">Descuento Promocional</label>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { key: 'none', label: 'Sin Desc.' },
                  { key: '5%', label: '5% Desc.' },
                  { key: '10%', label: '10% Desc.' }
                ].map((disc) => (
                  <button
                    key={disc.key}
                    onClick={() => setDiscountType(disc.key as any)}
                    className={`py-1.5 border rounded-lg text-[10px] font-medium transition-all cursor-pointer ${
                      discountType === disc.key 
                        ? 'bg-slate-900 text-white border-transparent' 
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    {disc.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Calculations block */}
            <div className="space-y-2 border-t border-b border-indigo-1 px-1 py-3 text-xs md:text-sm">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal bruto</span>
                <span className="font-mono">${subtotal.toFixed(2)}</span>
              </div>
              <AnimatePresence>
                {discountAmount > 0 && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex justify-between text-rose-600 font-semibold"
                  >
                    <span>Descuento aplicado</span>
                    <span className="font-mono">-${discountAmount.toFixed(2)}</span>
                  </motion.div>
                )}
              </AnimatePresence>
              <div className="flex justify-between text-slate-500">
                <span>Impuesto IVA regulado (16%)</span>
                <span className="font-mono">${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-950 text-base border-t border-dashed border-slate-200 pt-2 mt-2">
                <span>TOTAL A PAGAR</span>
                <span className="font-mono text-emerald-600">${total.toFixed(2)}</span>
              </div>
            </div>

            {/* Cash Received calculator */}
            {cart.length > 0 && (
              <div className="space-y-2 text-xs" id="cash-received-calculator">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                    Efectivo Recibido ($ USD)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-450 font-bold">$</span>
                    <input 
                      type="number"
                      placeholder={total.toFixed(2)}
                      value={clientCash}
                      onChange={(e) => setClientCash(e.target.value)}
                      className="w-full pl-7 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                  </div>
                </div>

                {Number(clientCash) > 0 && (
                  <div className="p-2 bg-indigo-50/70 border border-indigo-100 rounded-lg flex justify-between font-bold text-slate-900">
                    <span>Cambio / Cambio vuelto:</span>
                    <span className="font-mono text-indigo-700">${calculatedChange.toFixed(2)}</span>
                  </div>
                )}
              </div>
            )}

            {/* Submit checkout block */}
            <button
              onClick={handleProcessCheckout}
              disabled={cart.length === 0}
              className={`w-full py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer ${
                cart.length === 0 
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none' 
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
              id="confirm-checkout-trigger"
            >
              <Coins className="h-4 w-4" /> Confirmar Venta
            </button>
          </div>
        </div>
      </div>

      {/* Printed fiscal receipt Overlay modal */}
      <AnimatePresence>
        {checkoutReceipt && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-300 overflow-hidden text-slate-900 flex flex-col max-h-[90vh]"
              id="printed-receipt-container"
            >
              <div className="p-4 bg-emerald-600 text-white text-center space-y-1 shrink-0">
                <CheckCircle className="h-10 w-10 mx-auto stroke-[2] text-emerald-100" />
                <h3 className="font-bold text-base">¡Transacción Registrada con Éxito!</h3>
                <p className="text-[11px] text-emerald-100">La base de inventario se ha actualizado en tiempo real.</p>
              </div>

              {/* Receipt Layout Mock with mobile scrolling support */}
              <div className="p-6 space-y-4 font-mono text-xs text-slate-700 overflow-y-auto flex-1 max-h-[calc(90vh-170px)]">
                <div className="text-center border-b border-dashed border-slate-300 pb-3 space-y-0.5">
                  <h4 className="font-extrabold text-slate-900 text-sm uppercase">STOCKMASTER POS</h4>
                  <p className="text-[10px] text-slate-500">RFC: STM-260513-XP9</p>
                  <p className="text-[10px] text-slate-500">Calle Industrial #400, MX</p>
                  <p className="text-[10px] text-slate-400 mt-1">FECHA: {new Date().toLocaleString()}</p>
                </div>

                {/* Receipt id code */}
                <div className="flex justify-between items-center text-[10px] font-bold text-slate-900">
                  <span>TICKET: {checkoutReceipt.id}</span>
                  <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600 text-[9px] uppercase">Original Cliente</span>
                </div>

                {/* Items */}
                <div className="space-y-1 pt-2 border-b border-dashed border-slate-300 pb-3">
                  {checkoutReceipt.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-[11px]">
                      <span className="font-bold text-slate-800 line-clamp-1 flex-1 pr-4">
                        {item.name} <span className="font-normal text-slate-450 font-mono font-sans font-normal text-xs text-slate-500 font-mono">x{item.quantity}</span>
                      </span>
                      <span className="shrink-0 text-slate-900 font-bold">${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="space-y-1 text-right text-[11px] font-bold">
                  <div className="flex justify-between">
                    <span className="font-sans font-normal text-slate-500">Subtotal</span>
                    <span>${checkoutReceipt.subtotal.toFixed(2)}</span>
                  </div>
                  {checkoutReceipt.discount > 0 && (
                    <div className="flex justify-between text-rose-600">
                      <span className="font-sans font-normal text-slate-500">Descuento</span>
                      <span>-${checkoutReceipt.discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="font-sans font-normal text-slate-500">IVA (16%)</span>
                    <span>${checkoutReceipt.tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-950 text-sm border-t border-slate-300 pt-1 mt-1 font-extrabold">
                    <span className="font-sans">TOTAL VENTA</span>
                    <span>${checkoutReceipt.total.toFixed(2)}</span>
                  </div>
                </div>

                {/* Payment values */}
                <div className="p-2 bg-slate-50 rounded-lg space-y-1 text-[11px] text-slate-600">
                  <div className="flex justify-between">
                    <span>Efectivo recibido</span>
                    <span>${checkoutReceipt.cash.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>Cambios vueltos</span>
                    <span>${checkoutReceipt.change.toFixed(2)}</span>
                  </div>
                </div>

                <div className="text-center text-[9px] text-slate-400 pt-2">
                  <p>¡Gracias por su compra en StockMaster!</p>
                  <p className="mt-1">Nivel de soporte fiscal digital 4.0</p>
                </div>
              </div>

              {/* Action reset tab buttons shrink-0 */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-2 shrink-0">
                <button
                  onClick={() => window.print()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 border border-slate-300 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-all cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Imprimir Comprobante
                </button>
                <button
                  onClick={() => setCheckoutReceipt(null)}
                  className="flex-1 py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-xs transition-all cursor-pointer"
                >
                  Nueva Venta
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
