import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, 
  Lightbulb, 
  LightbulbOff, 
  Keyboard, 
  Plus, 
  Check, 
  Search, 
  Barcode, 
  ArrowRight,
  AlertCircle,
  Clock,
  Coins
} from 'lucide-react';
import { Product } from '../types';

interface ScannerTabProps {
  products: Product[];
  onAddToCart: (product: Product, quantity: number) => void;
  onNavigateToTab: (tab: string) => void;
}

export default function ScannerTab({ products, onAddToCart, onNavigateToTab }: ScannerTabProps) {
  const [isLightOn, setIsLightOn] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manualSkuInput, setManualSkuInput] = useState('');
  const [scannedLogs, setScannedLogs] = useState<{ id: string; name: string; sku: string; time: string; price: number }[]>([]);
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Auto clear alert message
  useEffect(() => {
    if (alertMessage) {
      const timer = setTimeout(() => setAlertMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [alertMessage]);

  // Handle a simulation scan for a specific SKU
  const handleSimulateScan = (skuToScan: string) => {
    const matchedProduct = products.find(p => p.sku.toLowerCase() === skuToScan.toLowerCase());
    
    if (matchedProduct) {
      if (matchedProduct.stock <= 0) {
        setAlertMessage({
          type: 'error',
          text: `El producto "${matchedProduct.name}" no tiene existencias disponibles.`
        });
        return;
      }

      onAddToCart(matchedProduct, 1);
      
      // Add to scans log
      const newLog = {
        id: Math.random().toString(36).substring(2, 7).toUpperCase(),
        name: matchedProduct.name,
        sku: matchedProduct.sku,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        price: matchedProduct.price
      };
      setScannedLogs(prev => [newLog, ...prev]);
      
      setAlertMessage({
        type: 'success',
        text: `¡Escaneado! ${matchedProduct.name} ($${matchedProduct.price.toFixed(2)}) agregado al carrito.`
      });
    } else {
      setAlertMessage({
        type: 'error',
        text: `Código SKU "${skuToScan}" no encontrado en el catálogo.`
      });
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualSkuInput.trim()) return;
    handleSimulateScan(manualSkuInput.trim());
    setManualSkuInput('');
  };

  return (
    <div className="space-y-6" id="scanner-tab-container">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2" id="scanner-header">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Escáner de código de barras</h2>
          <p className="text-xs text-slate-500">
            Alinee un código o seleccione uno de los simuladores para agregar productos al carrito.
          </p>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-xs bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
          <Clock className="w-3.5 h-3.5 text-slate-500" />
          <span>Servicio Activo</span>
        </div>
      </div>

      {/* Main Grid: Left Scanner Panel - Right Logs/Simulators */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="scanner-main-grid">
        
        {/* Left Side: Pulse Scan viewport */}
        <div className="space-y-4" id="scanner-viewport-column">
          <div className="bg-slate-950 text-white rounded-2xl overflow-hidden border border-slate-800 shadow-xl relative aspect-video flex flex-col justify-between p-4" id="simulated-scanner-camera-panel">
            {/* Shiny greenish background scan-glow overlay */}
            <div className="absolute inset-0 bg-emerald-500/5 scan-glow pointer-events-none" />

            {/* Simulated scan bounds outline */}
            <div className="absolute inset-x-8 inset-y-6 border border-emerald-500/40 rounded-xl flex items-center justify-center pointer-events-none">
              {/* Corner brackets */}
              <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-emerald-400"></div>
              <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-emerald-400"></div>
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-emerald-400"></div>
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-emerald-400"></div>

              {/* Red laser animation line */}
              <div className="absolute left-1 right-1 h-0.5 bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.8)] laser-line" />
            </div>

            {/* Header overlay */}
            <div className="z-10 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 bg-emerald-950/80 text-emerald-300 text-[10px] font-bold tracking-wider uppercase px-2 py-1 rounded-md border border-emerald-800/60 font-mono">
                ● CÁMARA VIRTUAL
              </span>
              <span className="text-[10px] font-mono text-slate-400">AutoFocus: Activo</span>
            </div>

            {/* Mid icon center */}
            <div className="z-10 flex flex-col items-center justify-center py-6">
              <Barcode className="h-14 w-14 text-slate-300 stroke-[1.25] mb-2" />
              <p className="text-xs font-bold tracking-widest text-slate-200">ESCANEANDO...</p>
              <p className="text-[10px] text-slate-400 mt-1 text-center max-w-xs leading-normal">
                {manualMode 
                  ? 'Foco en reposo. Use el teclado numérico de SKU abajo.' 
                  : 'Alinee el código de barras dentro del marco virtual.'}
              </p>
            </div>

            {/* Footer triggers */}
            <div className="z-10 flex items-center justify-between border-t border-slate-900 pt-3 bg-slate-950/90 -mx-4 -mb-4 p-4 rounded-b-2xl">
              <div className="flex gap-2">
                <button 
                  onClick={() => setIsLightOn(!isLightOn)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold select-none transition-all cursor-pointer ${
                    isLightOn 
                      ? 'bg-amber-500 text-slate-950' 
                      : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                  }`}
                  id="scanner-light-toggle"
                >
                  {isLightOn ? (
                    <>
                      <Lightbulb className="w-3.5 h-3.5" /> Luz: Encendida
                    </>
                  ) : (
                    <>
                      <LightbulbOff className="w-3.5 h-3.5" /> Luz: Apagada
                    </>
                  )}
                </button>

                <button 
                  onClick={() => setManualMode(!manualMode)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold select-none transition-all cursor-pointer ${
                    manualMode 
                      ? 'bg-indigo-600 text-white' 
                      : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                  }`}
                  id="scanner-manual-toggle"
                >
                  <Keyboard className="w-3.5 h-3.5" /> {manualMode ? 'Lector: Manual' : 'Lector: Auto'}
                </button>
              </div>

              <span className="text-[10px] font-mono text-slate-500">
                Res: 1080p
              </span>
            </div>
          </div>

          {/* Manual Input Entry field */}
          <AnimatePresence>
            {manualMode && (
              <motion.form 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleManualSubmit}
                className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3 overflow-hidden"
                id="manual-sku-entry-form"
              >
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                    Ingreso por Teclado SKU
                  </label>
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      placeholder="Ingrese exactamente el SKU (p. ej: HD-4590-BT)"
                      value={manualSkuInput}
                      onChange={(e) => setManualSkuInput(e.target.value)}
                      className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                    <button 
                      type="submit"
                      className="px-4 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition-all cursor-pointer"
                    >
                      Procesar
                    </button>
                  </div>
                </div>
                <div className="text-[11px] text-slate-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Sugerencia: puedes copiar un SKU de los listados rápidos de la derecha.</span>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Quick interactive scan Simulator Trigger buttons */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-3" id="quick-simulators-panel">
            <h3 className="font-semibold text-slate-900 text-sm">Prueba rápida del Lector</h3>
            <p className="text-xs text-slate-500">
              Dado que una cámara física dentro de un visor web puede estar limitada, haz clic en cualquier producto para simular que lo acercas al sensor láser:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" id="simulators-actions-grid">
              {products.map((product) => (
                <button
                  key={product.id}
                  onClick={() => handleSimulateScan(product.sku)}
                  disabled={product.stock <= 0}
                  className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between text-xs cursor-pointer ${
                    product.stock <= 0 
                      ? 'bg-slate-50 border-slate-100 opacity-55 cursor-not-allowed' 
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 hover:border-slate-300 active:scale-98'
                  }`}
                  id={`btn-simulate-scan-${product.sku}`}
                >
                  <div className="min-w-0 pr-2">
                    <p className="font-semibold text-slate-800 truncate">{product.name}</p>
                    <p className="font-mono text-[9px] text-slate-450 mt-0.5">SKU: {product.sku}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-slate-900 font-mono">${product.price.toFixed(2)}</p>
                    <p className="text-[9px] text-emerald-600 font-semibold">{product.stock} un</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Scan Status Feedback, Scans Log & Go to POS cart */}
        <div className="space-y-4" id="scanner-logs-column">
          
          {/* Notification Alert center */}
          <AnimatePresence>
            {alertMessage && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`p-4 rounded-xl border flex gap-3 ${
                  alertMessage.type === 'success' 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
                id="scan-topbar-alert"
              >
                {alertMessage.type === 'success' ? (
                  <div className="p-1 h-max bg-emerald-100 text-emerald-800 rounded-md">
                    <Check className="h-4 w-4" />
                  </div>
                ) : (
                  <div className="p-1 h-max bg-rose-100 text-rose-800 rounded-md">
                    <AlertCircle className="h-4 w-4" />
                  </div>
                )}
                <div>
                  <p className="font-bold text-xs md:text-sm">
                    {alertMessage.type === 'success' ? 'Lectura Procesada Correctamente' : 'Error en la Lectura'}
                  </p>
                  <p className="text-[11px] md:text-xs mt-0.5">{alertMessage.text}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Quick link button to Go to Cart and finish POS sale immediately */}
          <div className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white p-5 rounded-2xl shadow-md space-y-3" id="active-cart-overview-card">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] font-bold bg-emerald-900/60 uppercase px-2 py-0.5 rounded-full tracking-wider">
                  Módulo de Salida
                </span>
                <h3 className="font-bold text-base mt-1.5">Ir a Caja Registradora</h3>
                <p className="text-xs text-emerald-100 mt-1 max-w-xs">
                  Procese los productos escaneados, calcule impuestos e imprima el comprobante fiscal.
                </p>
              </div>
              <Coins className="h-10 w-10 text-white/50 stroke-[1.5]" />
            </div>
            
            <button
              onClick={() => onNavigateToTab('sales')}
              className="w-full inline-flex items-center justify-center gap-2 bg-slate-950 hover:bg-slate-900 border border-transparent hover:border-white/10 text-white text-xs font-semibold py-2.5 px-4 rounded-xl shadow-md transition-all cursor-pointer"
              id="scanner-go-to-pos-button"
            >
              Ver Carrito de Ventas <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Scanned Items Logs */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4" id="recent-scanned-logs-card">
            <div>
              <h3 className="font-semibold text-slate-950 text-sm">Historial de Lecturas Recientes</h3>
              <p className="text-xs text-slate-500">Listado temporal de productos procesados en esta sesión:</p>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1" id="scanners-history-log">
              {scannedLogs.length === 0 ? (
                <div className="text-center py-10 bg-slate-50/50 rounded-xl border border-slate-100/60 border-dashed text-slate-400 text-xs flex flex-col items-center justify-center gap-2">
                  <Barcode className="h-8 w-8 text-slate-300 stroke-[1.5]" />
                  <span>No hay lecturas en esta sesión del escáner.</span>
                </div>
              ) : (
                scannedLogs.map((log) => (
                  <div 
                    key={log.id}
                    className="p-3 bg-slate-50 border border-slate-200/50 hover:border-slate-300 rounded-xl flex items-center justify-between transition-all"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-mono font-bold bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded-sm">
                          {log.time}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">SKU: {log.sku}</span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-800 mt-1 line-clamp-1">{log.name}</h4>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-slate-900 font-mono">${log.price.toFixed(2)}</p>
                      <button 
                        onClick={() => handleSimulateScan(log.sku)}
                        className="text-[9px] text-indigo-650 font-bold hover:underline"
                      >
                        +1 más
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            {scannedLogs.length > 0 && (
              <button 
                onClick={() => setScannedLogs([])}
                className="w-full text-center text-xs text-slate-400 hover:text-slate-600 transition-all py-1 cursor-pointer"
              >
                Limpiar historial
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
