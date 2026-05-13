import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  TrendingUp, 
  AlertTriangle, 
  Layers, 
  DollarSign, 
  ArrowRight, 
  RotateCcw, 
  Package, 
  ChevronRight,
  TrendingDown,
  RefreshCw,
  Zap
} from 'lucide-react';
import { Product, SaleTransaction } from '../types';

interface DashboardTabProps {
  products: Product[];
  transactions: SaleTransaction[];
  onNavigateToTab: (tab: string) => void;
  onModifyStock: (productId: string, newStock: number) => void;
}

export default function DashboardTab({ 
  products, 
  transactions, 
  onNavigateToTab,
  onModifyStock 
}: DashboardTabProps) {
  const [showNotification, setShowNotification] = useState(true);

  // Statistics
  const totalStock = useMemo(() => products.reduce((acc, p) => acc + p.stock, 0), [products]);
  
  const lowStockItems = useMemo(() => products.filter(p => p.stock <= p.minStock), [products]);

  const lastSaleTimeStr = useMemo(() => {
    if (transactions.length === 0) return 'Sin ventas';
    const lastSale = transactions[0]; // Active transaction log at start
    const diffMs = Date.now() - new Date(lastSale.timestamp).getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 1) return 'Hace unos segundos';
    if (diffMin < 60) return `Hace ${diffMin}m`;
    const diffHrs = Math.floor(diffMin / 60);
    if (diffHrs < 24) return `Hace ${diffHrs}h`;
    return 'Hace más de 1 día';
  }, [transactions]);

  const todaysEarnings = useMemo(() => {
    return transactions.reduce((sum, tx) => sum + tx.total, 0);
  }, [transactions]);

  // SVG Area Charts Mock Data of Hourly Sales (8 data points)
  const hourlySalesData = useMemo(() => {
    // Return sample heights inside a 100x40 viewport for smooth curve representation
    return [10, 25, 12, 38, 20, 32, 45, 30];
  }, []);

  const hourlyStockRepData = useMemo(() => {
    return [40, 38, 35, 30, 48, 45, 42, 50];
  }, []);

  // Make an SVG path from array of points
  const generateSvgPath = (data: number[], width = 200, height = 50, closed = false) => {
    if (data.length === 0) return '';
    const points = data.map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      // invert Y so larger value is higher up
      const y = height - (val / 50) * height;
      return `${x},${y}`;
    });
    
    if (closed) {
      return `M 0,${height} L ${points.join(' L ')} L ${width},${height} Z`;
    }
    return `M ${points.join(' L ')}`;
  };

  const salesPath = generateSvgPath(hourlySalesData, 240, 60);
  const salesClosedPath = generateSvgPath(hourlySalesData, 240, 60, true);

  const stockPath = generateSvgPath(hourlyStockRepData, 240, 60);
  const stockClosedPath = generateSvgPath(hourlyStockRepData, 240, 60, true);

  return (
    <div className="space-y-6" id="dashboard-tab-container">
      {/* Alert banner for Low Stock */}
      {lowStockItems.length > 0 && showNotification && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start justify-between p-4 bg-amber-50 border border-amber-200 rounded-xl"
          id="dashboard-low-stock-alert-banner"
        >
          <div className="flex gap-3">
            <div className="p-2 h-max bg-amber-100 rounded-lg text-amber-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-amber-900 text-sm md:text-base">
                Stock Crítico Alerta ({lowStockItems.length} {lowStockItems.length === 1 ? 'producto' : 'productos'})
              </p>
              <p className="text-xs md:text-sm text-amber-700 mt-1">
                Los siguientes productos tienen existencias inferiores al nivel mínimo y requieren atención inmediata: <span className="font-medium">{lowStockItems.map(p => p.name).join(', ')}</span>.
              </p>
              <button 
                onClick={() => onNavigateToTab('inventory')}
                className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-amber-900 hover:underline"
              >
                Reabastecer en el catálogo <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>
          <button 
            onClick={() => setShowNotification(false)}
            className="text-amber-500 hover:text-amber-800 text-sm font-medium px-2 py-1"
          >
            Ocultar
          </button>
        </motion.div>
      )}

      {/* Main Stats Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="dashboard-statistics-bento-grid">
        {/* Stat Box 1 */}
        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-100 hover:shadow-sm transition-all" id="stat-total-stock">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">STOCK ACTUAL</span>
            <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <Package className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg md:text-2xl font-bold tracking-tight text-slate-900">{totalStock.toLocaleString()}</span>
            <span className="text-xs text-slate-500 font-mono">pz</span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-[11px] text-emerald-600 font-semibold bg-emerald-50 w-max px-2 py-0.5 rounded-full">
            <TrendingUp className="h-3 w-3" /> +15.2% esta sem
          </div>
        </div>

        {/* Stat Box 2 */}
        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-100 hover:shadow-sm transition-all" id="stat-last-sale">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">ÚLTIMA VENTA</span>
            <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <RefreshCw className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg md:text-2xl font-bold tracking-tight text-slate-900">{lastSaleTimeStr}</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-400 font-medium">
            {transactions.length > 0 ? `Transacción #${transactions[0].id.substring(0, 6).toUpperCase()}` : 'Sin transacciones aún'}
          </p>
        </div>

        {/* Stat Box 3 */}
        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-100 hover:shadow-sm transition-all" id="stat-todays-sales">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">VENTAS HOY</span>
            <div className="p-1.5 bg-emerald-100 text-emerald-800 rounded-lg">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-xs font-bold text-slate-400">$</span>
            <span className="text-lg md:text-2xl font-bold tracking-tight text-slate-900">{todaysEarnings.toFixed(2)}</span>
            <span className="text-xs text-slate-400 font-mono">USD</span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-[11px] text-emerald-600 font-semibold bg-emerald-50 w-max px-2 py-0.5 rounded-full">
            <TrendingUp className="h-3 w-3" /> {transactions.length} ventas hoy
          </div>
        </div>

        {/* Stat Box 4 */}
        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-100 hover:shadow-sm transition-all" id="stat-low-stock">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">ALERTAS DE STOCK</span>
            <div className={`p-1.5 rounded-lg ${lowStockItems.length > 0 ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className={`text-lg md:text-2xl font-bold tracking-tight ${lowStockItems.length > 0 ? 'text-amber-600' : 'text-slate-900'}`}>
              {lowStockItems.length}
            </span>
            <span className="text-xs text-slate-400 font-mono">items</span>
          </div>
          <div className="mt-2">
            {lowStockItems.length > 0 ? (
              <span className="text-[11px] text-amber-600 font-semibold bg-amber-50 px-2 py-0.5 rounded-full">
                Atención requerida
              </span>
            ) : (
              <span className="text-[11px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full">
                Todo en orden (Seguro)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Two-Column Visual Analytics & Activity Zone */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-analytics-columns">
        
        {/* Chart Column 1: Sales trends */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs lg:col-span-2 space-y-4" id="sales-trends-chart-card">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-950 text-base">Tendencias de Rendimiento</h3>
              <p className="text-xs text-slate-500">Volumen de ventas simuladas por hora de operación</p>
            </div>
            <div className="flex gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 font-semibold px-2 py-1 rounded-md">
                <TrendingUp className="h-3 w-3" /> +18.4%
              </span>
            </div>
          </div>

          {/* Core Custom SVG Sparkline Displayed Nicely */}
          <div className="relative h-44 bg-slate-50/50 rounded-xl overflow-hidden border border-slate-100 flex items-end">
            {/* Grid references */}
            <div className="absolute inset-0 flex flex-col justify-between py-4 px-2 select-none pointer-events-none">
              <div className="border-t border-slate-200/50 w-full"></div>
              <div className="border-t border-slate-200/50 w-full"></div>
              <div className="border-t border-slate-200/50 w-full"></div>
            </div>

            <svg viewBox="0 0 240 60" className="w-full h-36 overflow-visible" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chart-glow-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {/* Closed area gradient */}
              <path d={salesClosedPath} fill="url(#chart-glow-gradient)" />
              {/* Main stroke line */}
              <path d={salesPath} fill="none" stroke="#10b981" strokeWidth="2.0" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            {/* Timestamps */}
            <div className="absolute bottom-1 left-0 right-0 flex justify-between px-4 text-[10px] font-mono text-slate-400">
              <span>09:00</span>
              <span>11:00</span>
              <span>13:00</span>
              <span>15:00</span>
              <span>17:00</span>
              <span>Actual (18:00)</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center" id="dashboard-financial-summary">
            <div className="p-2 bg-slate-50 rounded-lg">
              <p className="text-[10px] text-slate-500 font-semibold uppercase">PROMEDIO VENTA</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">$316.50</p>
            </div>
            <div className="p-2 bg-slate-50 rounded-lg">
              <p className="text-[10px] text-slate-500 font-semibold uppercase">TICKET MÁXIMO</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">$1,250.00</p>
            </div>
            <div className="p-2 bg-slate-50 rounded-lg">
              <p className="text-[10px] text-slate-500 font-semibold uppercase">IMPUESTO TOTAL</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">${(todaysEarnings * 0.16).toFixed(2)}</p>
            </div>
          </div>
        </div>

        {/* Rapid Stock Actions Box */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4" id="rapid-stock-actions-card">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-950 text-sm">Ajuste de Stock Express</h3>
            <Zap className="h-4 w-4 text-emerald-500 fill-emerald-500" />
          </div>
          <p className="text-xs text-slate-500">Agregue o disminuya inventario rápidamente con un solo toque:</p>

          <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto pr-1" id="rapid-stock-actions-list">
            {products.map((product) => (
              <div key={product.id} className="py-2.5 flex items-center justify-between" id={`rapid-action-${product.id}`}>
                <div>
                  <p className="text-xs font-semibold text-slate-800 line-clamp-1">{product.name}</p>
                  <p className="text-[10px] font-mono text-slate-400">{product.sku}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-sm">
                    {product.stock}
                  </span>
                  <button 
                    onClick={() => onModifyStock(product.id, Math.max(0, product.stock - 1))}
                    className="h-6 w-6 bg-slate-50 border border-slate-200 text-slate-600 rounded-md hover:bg-slate-100 text-xs font-bold transition-all"
                  >
                    -1
                  </button>
                  <button 
                    onClick={() => onModifyStock(product.id, product.stock + 5)}
                    className="h-6 px-1.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md hover:bg-emerald-100 text-xs font-bold transition-all"
                  >
                    +5
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button 
            onClick={() => onNavigateToTab('scanner')} 
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-all shadow-xs"
            id="dashboard-goto-scanner-button"
          >
            Abrir Escáner de Código Bar <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Recent Activity Log & Warnings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="activity-log-and-critical-grid">
        {/* Recent Transactions List */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs space-y-4" id="recent-transactions-log">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900 text-sm">Últimas Transacciones</h3>
            <button 
              onClick={() => onNavigateToTab('sales')}
              className="text-xs text-indigo-600 hover:underline font-semibold"
            >
              Ver POS
            </button>
          </div>

          {transactions.length === 0 ? (
            <div className="text-center py-6 text-slate-400 text-xs">
              No hay ventas realizadas el día de hoy.
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1" id="transactions-list">
              {transactions.slice(0, 5).map((tx) => (
                <div key={tx.id} className="p-2.5 bg-slate-50 hover:bg-slate-100 rounded-lg flex items-center justify-between transition-all" id={`tx-item-${tx.id}`}>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold bg-indigo-100 text-indigo-800 px-1.5 py-0.5 rounded-sm">
                        TX#{tx.id.substring(0, 6).toUpperCase()}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1 line-clamp-1">
                      {tx.items.map(item => `${item.productName} (x${item.quantity})`).join(', ')}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-slate-900">${tx.total.toFixed(2)}</p>
                    <p className="text-[9px] text-emerald-600 font-semibold uppercase">Éxito</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Restock Assistant Preview Link Card */}
        <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white p-5 rounded-xl flex flex-col justify-between" id="ai-restock-helper-preview-card">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1 bg-indigo-800 text-indigo-200 text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full">
              Gemini AI Inteligente
            </span>
            <h3 className="font-bold text-md leading-snug">¿Falta de inventario? Deja que Gemini organice tu reabastecimiento</h3>
            <p className="text-slate-300 text-xs leading-relaxed">
              Nuestro asistente inteligente lee los niveles críticos de stock, redacta correos de compra de manera automatizada y analiza qué productos tienen mayor rotación de venta.
            </p>
          </div>
          <div className="mt-4">
            <button 
              onClick={() => onNavigateToTab('ai-assistant')}
              className="w-full inline-flex items-center justify-center gap-2 py-2 w-full bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold rounded-lg transition-all shadow-md"
              id="dashboard-goto-ai-assistant-button"
            >
              Consultar con Inteligencia Artificial <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
