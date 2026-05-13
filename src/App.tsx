/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Boxes, 
  Scan, 
  ShoppingCart, 
  Sparkles, 
  Menu, 
  X, 
  User, 
  Coins, 
  Package, 
  Clock,
  ShieldCheck,
  CheckCircle2,
  Database
} from 'lucide-react';

import { Product, CartItem, SaleTransaction } from './types';
import DashboardTab from './components/DashboardTab';
import InventoryTab from './components/InventoryTab';
import ScannerTab from './components/ScannerTab';
import SalesTab from './components/SalesTab';
import AiAssistantTab from './components/AiAssistantTab';
import DbConfigTab from './components/DbConfigTab';

// Initial products dataset corresponding exactly to screenshot and specs
const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    name: 'Smartphone X1',
    sku: 'SP-990-X1',
    category: 'Telefonía',
    price: 899.00,
    stock: 12,
    minStock: 3,
    description: 'Smartphone de alta gama con pantalla OLED de 120Hz e IA integrada.',
    badge: 'EN STOCK',
    colorCode: 'sky'
  },
  {
    id: 'prod-2',
    name: 'Auriculares Pro Wireless',
    sku: 'AU-202-WP',
    category: 'Audio',
    price: 199.00,
    stock: 2, // Stock is low (<= minStock of 5), triggers an immediate alert
    minStock: 5,
    description: 'Auriculares circumaurales con cancelación activa de ruido hibrido.',
    badge: 'BAJO STOCK',
    colorCode: 'rose'
  },
  {
    id: 'prod-3',
    name: 'Laptop Air 13"',
    sku: 'LP-505-A13',
    category: 'Cómputo',
    price: 1250.00,
    stock: 8,
    minStock: 2,
    description: 'Ultrabook liviana con procesador arm de 8 núcleos y batería de larga duración.',
    badge: 'EN STOCK',
    colorCode: 'indigo'
  },
  {
    id: 'prod-4',
    name: 'Smartwatch V2 Sport',
    sku: 'SW-808-V2',
    category: 'Wearables',
    price: 299.00,
    stock: 15,
    minStock: 5,
    description: 'Monitor deportivo inteligente con GPS autónomo y sensor de frecuencia cardíaca.',
    badge: 'NUEVO',
    colorCode: 'emerald'
  },
  {
    id: 'prod-5',
    name: 'Cable HDMI 4K Pro',
    sku: 'HD-4590-BT',
    category: 'Accesorios',
    price: 25.00,
    stock: 24,
    minStock: 6,
    description: 'Cable HDMI de alta velocidad con conectores enchapados en oro.',
    badge: 'EN STOCK',
    colorCode: 'emerald'
  },
  {
    id: 'prod-6',
    name: 'Mouse Ergonómico Vertical',
    sku: 'M0-8821-X',
    category: 'Accesorios',
    price: 45.00,
    stock: 18,
    minStock: 5,
    description: 'Mouse vertical diseñado para paliar la fatiga del túnel carpiano.',
    badge: 'EN STOCK',
    colorCode: 'sky'
  }
];

// Seed sample transaction historical logs for stats calculation
const SEED_TRANSACTIONS: SaleTransaction[] = [
  {
    id: 'tx-seed-1',
    timestamp: new Date(Date.now() - 4 * 60 * 1000).toISOString(), // 4m ago
    items: [
      { productId: 'prod-5', productName: 'Cable HDMI 4K Pro', sku: 'HD-4590-BT', price: 25.00, quantity: 1 },
      { productId: 'prod-6', productName: 'Mouse Ergonómico Vertical', sku: 'M0-8821-X', price: 45.00, quantity: 1 }
    ],
    subtotal: 70.00,
    tax: 11.20,
    total: 81.20
  },
  {
    id: 'tx-seed-2',
    timestamp: new Date(Date.now() - 36 * 60 * 1000).toISOString(), // 36m ago
    items: [
      { productId: 'prod-3', productName: 'Laptop Air 13"', sku: 'LP-505-A13', price: 1250.00, quantity: 1 }
    ],
    subtotal: 1250.00,
    tax: 200.00,
    total: 1450.00
  }
];

export default function App() {
  const [products, setProducts] = useState<Product[]>(() => {
    // Attempt to load cached sheet or mysql products on initial render if mode is not local
    const savedMode = localStorage.getItem('stockmaster_db_mode');
    if (savedMode === 'sheets' || savedMode === 'mysql') {
      const cached = localStorage.getItem('stockmaster_cached_products');
      if (cached) {
        try {
          return JSON.parse(cached);
        } catch (e) {
          console.error("Error parsing cached products:", e);
        }
      }
    }
    return INITIAL_PRODUCTS;
  });
  const [dbMode, setDbMode] = useState<'local' | 'sheets' | 'mysql'>(() => {
    return (localStorage.getItem('stockmaster_db_mode') as 'local' | 'sheets' | 'mysql') || 'local';
  });
  const [cart, setCart] = useState<CartItem[]>([]);
  const [transactions, setTransactions] = useState<SaleTransaction[]>(SEED_TRANSACTIONS);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Auto clear toast notifications
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 3050);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Inventory logic: ADD product
  const handleAddProduct = (newProductData: Omit<Product, 'id'>) => {
    const newProduct: Product = {
      ...newProductData,
      id: `prod-${Math.random().toString(36).substring(2, 9)}`
    };
    setProducts(prev => [newProduct, ...prev]);
    setToastMessage(`Producto "${newProduct.name}" agregado con éxito.`);
  };

  // Inventory logic: EDIT product
  const handleEditProduct = (updatedProduct: Product) => {
    setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
    setToastMessage(`Producto "${updatedProduct.name}" actualizado.`);
  };

  // Inventory logic: DELETE product
  const handleDeleteProduct = (productId: string) => {
    const foundProduct = products.find(p => p.id === productId);
    setProducts(prev => prev.filter(p => p.id !== productId));
    setCart(prev => prev.filter(item => item.product.id !== productId));
    if (foundProduct) {
      setToastMessage(`Producto "${foundProduct.name}" eliminado.`);
    }
  };

  // Express raw balance/stock updates in dashboard express module
  const handleModifyStock = (productId: string, newStock: number) => {
    setProducts(prev => prev.map(p => {
      if (p.id === productId) {
        const calculatedBadge = newStock <= 0 
          ? 'SIN STOCK' 
          : newStock <= p.minStock 
            ? 'BAJO STOCK' 
            : 'EN STOCK';
        return {
          ...p,
          stock: newStock,
          badge: calculatedBadge as Product['badge']
        };
      }
      return p;
    }));
  };

  // POS logic: ADD to checkout cart
  const handleAddToCart = (product: Product, quantity: number) => {
    setCart(prev => {
      const existingIndex = prev.findIndex(item => item.product.id === product.id);
      
      if (existingIndex !== -1) {
        const updatedCart = [...prev];
        const newQty = updatedCart[existingIndex].quantity + quantity;
        
        if (newQty > product.stock) {
          setToastMessage(`Límite de stock excedido. Solo quedan ${product.stock} unidades de ${product.name}.`);
          return prev;
        }

        updatedCart[existingIndex] = {
          ...updatedCart[existingIndex],
          quantity: newQty
        };
        return updatedCart;
      } else {
        if (quantity > product.stock) {
          setToastMessage(`Solo quedan ${product.stock} unidades disponibles de ${product.name}.`);
          return prev;
        }
        return [...prev, { product, quantity }];
      }
    });
  };

  // POS logic: update cart product quantities
  const handleUpdateCartQuantity = (productId: string, quantity: number) => {
    setCart(prev => prev.map(item => {
      if (item.product.id === productId) {
        return { ...item, quantity };
      }
      return item;
    }));
  };

  // POS logic: Quitar item individual del carrito
  const handleRemoveFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  // POS logic: Vaciar
  const handleClearCart = () => {
    setCart([]);
  };

  // POS checkout logic
  const handleCheckout = () => {
    if (cart.length === 0) return;

    // Decrement inventory stock counts
    setProducts(prevProducts => {
      return prevProducts.map(p => {
        const cartItem = cart.find(item => item.product.id === p.id);
        if (cartItem) {
          const updatedStock = Math.max(0, p.stock - cartItem.quantity);
          const calculatedBadge = updatedStock <= 0 
            ? 'SIN STOCK' 
            : updatedStock <= p.minStock 
              ? 'BAJO STOCK' 
              : 'EN STOCK';
          return {
            ...p,
            stock: updatedStock,
            badge: calculatedBadge as Product['badge']
          };
        }
        return p;
      });
    });

    // Compute transaction financials
    const subtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    const tax = subtotal * 0.16;
    const total = subtotal + tax;

    // Log the transaction
    const newTransaction: SaleTransaction = {
      id: `TX-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      timestamp: new Date().toISOString(),
      items: cart.map(item => ({
        productId: item.product.id,
        productName: item.product.name,
        sku: item.product.sku,
        price: item.product.price,
        quantity: item.quantity
      })),
      subtotal,
      tax,
      total
    };

    setTransactions(prev => [newTransaction, ...prev]);
    setCart([]); // Reset Cart
    setToastMessage(`Venta concretada correctamente por $${total.toFixed(2)} USD.`);
  };

  // Navigation items mapping
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'inventory', label: 'Inventario', icon: Boxes },
    { id: 'scanner', label: 'Escáner POS', icon: Scan, isBadge: true },
    { id: 'sales', label: 'Caja POS', icon: ShoppingCart, hasCartBadge: true },
    { id: 'ai-assistant', label: 'Consultor AI', icon: Sparkles },
    { id: 'db-config', label: 'Hojas Google', icon: Database }
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row text-slate-800 selection:bg-slate-900 selection:text-white" id="stockmaster-app-root">
      
      {/* Toast message notification popup banner */}
      {toastMessage && (
        <div className="fixed bottom-16 md:bottom-6 right-6 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl z-55 flex items-center gap-2.5 max-w-sm border border-slate-700/50" id="global-toast-message">
          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold leading-tight">{toastMessage}</span>
        </div>
      )}

      {/* Top Main navigation header bar for responsive widths */}
      <header className="md:hidden h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between sticky top-0 z-40" id="mobile-top-header">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
            id="mobile-menu-trigger"
          >
            <Menu className="h-5.5 w-5.5" />
          </button>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></span>
            <span className="font-extrabold tracking-tight text-slate-950 font-sans text-sm">StockMaster</span>
          </div>
        </div>

        {/* Floating active user profile */}
        <div className="flex items-center gap-1">
          {cart.length > 0 && (
            <button 
              onClick={() => setActiveTab('sales')}
              className="p-2 relative text-slate-700 bg-slate-100 rounded-full"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-mono font-bold text-[9px] h-4 w-4 flex items-center justify-center rounded-full">
                {cart.reduce((s, i) => s + i.quantity, 0)}
              </span>
            </button>
          )}
          <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center border border-slate-300">
            <img 
              referrerPolicy="no-referrer"
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120"
              alt="Administrador"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </header>

      {/* Drawer Overlay backdrop for mobile */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-40 md:hidden"
          id="sidebar-overlay-backdrop"
        />
      )}

      {/* Sidebar Navigation: Only displays stationary on large screens, Drawer on mobile */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} md:relative transition-transform duration-200 ease-out border-r border-slate-800 flex flex-col justify-between`} id="app-sidebar-drawer">
        <div>
          {/* Drawer brand info */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <div className="bg-emerald-500 p-1.5 rounded-lg text-slate-950 font-bold">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <span className="font-bold tracking-tight text-base font-sans block leading-none">StockMaster</span>
                <span className="text-[10px] text-slate-400 font-mono">v4.0 PRO ENTERPRISE</span>
              </div>
            </div>
            
            <button 
              onClick={() => setIsSidebarOpen(false)}
              className="md:hidden p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Connected User Block inside sidebar */}
          <div className="p-4 mx-3 my-4 bg-slate-950 rounded-xl border border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-700">
              <img 
                referrerPolicy="no-referrer"
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120"
                alt="Administrador"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h5 className="text-xs font-bold leading-normal truncate">Juan Pablo Peralta</h5>
              <p className="text-[10px] text-emerald-400 font-mono">Rol: Administrador</p>
            </div>
          </div>

          {/* Navigation Items menu list */}
          <nav className="px-3 space-y-1.5" id="sidebar-navigator-nav">
            {menuItems.map((item) => {
              const IconComponent = item.icon;
              const isActive = activeTab === item.id;
              
              // Total items in cart
              const cartCount = cart.reduce((totalQty, cItem) => totalQty + cItem.quantity, 0);

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-emerald-500 text-slate-950 shadow-md font-bold' 
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                  id={`nav-link-${item.id}`}
                >
                  <IconComponent className="h-4.5 w-4.5 shrink-0" />
                  <span className="flex-1 text-left">{item.label}</span>
                  
                  {item.hasCartBadge && cartCount > 0 && (
                    <span className={`font-mono text-[10px] font-bold h-4.5 px-2.5 rounded-full flex items-center justify-center ${
                      isActive ? 'bg-slate-950 text-white' : 'bg-rose-500 text-white'
                    }`}>
                      {cartCount}
                    </span>
                  )}

                  {item.isBadge && (
                    <span className="bg-indigo-600 text-white font-bold text-[9px] uppercase px-1.5 py-0.5 rounded-md scale-95 animate-pulse">
                      Live
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer details */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
            <Clock className="h-3 w-3 text-emerald-400" />
            <span>Última Sinc: Hace 1m</span>
          </div>
          <div className="p-2.5 bg-slate-950/70 rounded-lg text-[10px] text-slate-400 border border-slate-850">
            <span className="font-bold text-slate-200 block mb-1">Buzón Fiscal Activo</span>
            <span>Facturación electrónica CFDI v4.0 certificada</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area Container */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto" id="app-main-content-layout">
        
        {/* Dynamic header for desktop widths */}
        <header className="hidden md:flex h-16 bg-white border-b border-slate-200 px-8 items-center justify-between sticky top-0 z-30 shadow-xs" id="desktop-top-header">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-emerald-500 rounded-full animate-ping shrink-0" />
            <span className="text-xs text-slate-500 font-semibold font-mono tracking-wide">
              BASE DE DATOS SECURE CON FIREBASE ENTERPRISE
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Quick summary numbers */}
            <div className="flex items-center gap-3 text-xs bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-150">
              <span className="text-slate-400 font-bold uppercase tracking-widest text-[9px]">Carrito POS:</span>
              <span className="font-mono font-bold text-slate-900 bg-slate-200 px-1.5 py-0.5 rounded">
                ${cart.reduce((total, c) => total + (c.product.price * c.quantity), 0).toFixed(2)} USD
              </span>
            </div>

            <div className="w-px h-6 bg-slate-200"></div>

            {/* Profile info block */}
            <div className="flex items-center gap-2.5">
              <div className="text-right">
                <p className="text-xs font-bold text-slate-950 leading-none">Juan Pablo Peralta</p>
                <p className="text-[10px] text-slate-400 font-mono mt-1">RFC: JPAP921102MX2</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-slate-200 overflow-hidden border border-slate-200 flex items-center justify-center shadow-xs">
                <img 
                  referrerPolicy="no-referrer"
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120"
                  alt="Administrador"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </header>

        {/* Routed tab rendering */}
        <div className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto" id="dynamic-content-view">
          {activeTab === 'dashboard' && (
            <DashboardTab 
              products={products}
              transactions={transactions}
              onNavigateToTab={(tab) => setActiveTab(tab)}
              onModifyStock={handleModifyStock}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryTab 
              products={products}
              onAddProduct={handleAddProduct}
              onEditProduct={handleEditProduct}
              onDeleteProduct={handleDeleteProduct}
            />
          )}

          {activeTab === 'scanner' && (
            <ScannerTab 
              products={products}
              onAddToCart={handleAddToCart}
              onNavigateToTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'sales' && (
            <SalesTab 
              cart={cart}
              onUpdateCartQuantity={handleUpdateCartQuantity}
              onRemoveFromCart={handleRemoveFromCart}
              onClearCart={handleClearCart}
              onCheckout={handleCheckout}
              products={products}
              onAddToCart={handleAddToCart}
              onNavigateToTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'ai-assistant' && (
            <AiAssistantTab 
              products={products}
              transactions={transactions}
            />
          )}

          {activeTab === 'db-config' && (
            <DbConfigTab 
              products={products}
              onSyncProducts={(newProducts) => {
                setProducts(newProducts);
              }}
              onSetDbMode={(mode) => setDbMode(mode)}
              activeDbMode={dbMode}
            />
          )}
        </div>
      </main>

      {/* Responsive Footer menu buttons ONLY shown on smaller screen media-queries */}
      <footer className="md:hidden border-t border-slate-250 bg-white grid grid-cols-6 py-1 sticky bottom-0 z-40 shadow-lg font-sans" id="mobile-bottom-bar-navigator">
        {menuItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = activeTab === item.id;
          const isScanned = item.id === 'scanner';
          
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setIsSidebarOpen(false);
              }}
              className={`flex flex-col items-center justify-center py-1 font-sans text-[9px] select-none transition-all ${
                isActive 
                  ? 'text-emerald-600 font-bold' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              id={`footer-nav-link-${item.id}`}
            >
              {isScanned ? (
                <div className={`p-2 -mt-4 rounded-full shadow-md transition-all ${isActive ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-white'}`}>
                  <IconComponent className="h-4 w-4" />
                </div>
              ) : (
                <IconComponent className="h-4.5 w-4.5 mb-0.5 shrink-0" />
              )}
              <span className={isScanned ? 'mt-0.5 text-[8px] uppercase font-bold tracking-tight' : 'truncate max-w-[54px]'}>{item.label}</span>
            </button>
          );
        })}
      </footer>
    </div>
  );
}
