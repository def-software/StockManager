import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  X, 
  Layers, 
  Boxes, 
  Bookmark, 
  Check, 
  AlertTriangle,
  Flame,
  ArrowUpDown
} from 'lucide-react';
import { Product } from '../types';

interface InventoryTabProps {
  products: Product[];
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
}

export default function InventoryTab({ 
  products, 
  onAddProduct, 
  onEditProduct, 
  onDeleteProduct 
}: InventoryTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [selectedStatus, setSelectedStatus] = useState('Todos');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState(0);
  const [stock, setStock] = useState(0);
  const [minStock, setMinStock] = useState(5);
  const [description, setDescription] = useState('');
  const [badge, setBadge] = useState<Product['badge']>('EN STOCK');
  const [colorCode, setColorCode] = useState('emerald');

  // Categories list
  const categoriesList = useMemo(() => {
    const list = new Set(products.map(p => p.category));
    return ['Todas', ...Array.from(list)];
  }, [products]);

  // Open modal for adding
  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setName('');
    // Generate an automatic professional fast SKU template
    const randomSkuSuffix = Math.floor(1000 + Math.random() * 9000);
    setSku(`SK-${randomSkuSuffix}-XP`);
    setCategory('Electrónica');
    setPrice(19.99);
    setStock(15);
    setMinStock(5);
    setDescription('');
    setBadge('EN STOCK');
    setColorCode('indigo');
    setIsModalOpen(true);
  };

  // Open modal for editing
  const handleOpenEditModal = (product: Product) => {
    setEditingProduct(product);
    setName(product.name);
    setSku(product.sku);
    setCategory(product.category);
    setPrice(product.price);
    setStock(product.stock);
    setMinStock(product.minStock);
    setDescription(product.description || '');
    setBadge(product.badge);
    setColorCode(product.colorCode);
    setIsModalOpen(true);
  };

  // Save changes
  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !sku.trim()) {
      alert('Por favor complete los campos obligatorios');
      return;
    }

    const calculatedBadge = stock <= 0 
      ? 'SIN STOCK' 
      : stock <= minStock 
        ? 'BAJO STOCK' 
        : badge;

    if (editingProduct) {
      onEditProduct({
        ...editingProduct,
        name,
        sku,
        category,
        price: Number(price),
        stock: Number(stock),
        minStock: Number(minStock),
        description,
        badge: calculatedBadge as Product['badge'],
        colorCode
      });
    } else {
      onAddProduct({
        name,
        sku,
        category,
        price: Number(price),
        stock: Number(stock),
        minStock: Number(minStock),
        description,
        badge: calculatedBadge as Product['badge'],
        colorCode
      });
    }
    setIsModalOpen(false);
  };

  // Filter logic
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          product.sku.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchCategory = selectedCategory === 'Todas' || product.category === selectedCategory;
      
      let matchStatus = true;
      if (selectedStatus === 'En Stock') {
        matchStatus = product.stock > product.minStock;
      } else if (selectedStatus === 'Bajo Stock') {
        matchStatus = product.stock > 0 && product.stock <= product.minStock;
      } else if (selectedStatus === 'Sin Stock') {
        matchStatus = product.stock <= 0;
      } else if (selectedStatus === 'Nuevos') {
        matchStatus = product.badge === 'NUEVO';
      }

      return matchSearch && matchCategory && matchStatus;
    });
  }, [products, searchQuery, selectedCategory, selectedStatus]);

  return (
    <div className="space-y-6" id="inventory-tab-container">
      {/* Page Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4" id="inventory-header">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Catálogo de Inventario</h2>
          <p className="text-xs text-slate-500">Gestione niveles críticos de existencias, productos y precios de venta.</p>
        </div>
        <button 
          onClick={handleOpenAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-md transition-all self-start sm:self-auto"
          id="add-product-trigger"
        >
          <Plus className="h-4 w-4" /> Registrar Producto
        </button>
      </div>

      {/* Filter and search zone */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs space-y-4" id="filters-panel">
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input 
            type="text"
            placeholder="Buscar por Nombre de producto o SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white transition-all"
            id="product-search-input"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600"
            >
              Borrar
            </button>
          )}
        </div>

        {/* Categories Carousel */}
        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Categorías</label>
          <div className="flex flex-wrap gap-1.5" id="categories-filter-group">
            {categoriesList.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedCategory === cat 
                    ? 'bg-slate-900 text-white border-transparent' 
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Status filters */}
        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Estado de Stock</label>
          <div className="flex flex-wrap gap-1.5" id="stock-status-filter-group">
            {['Todos', 'En Stock', 'Bajo Stock', 'Sin Stock', 'Nuevos'].map((st) => (
              <button
                key={st}
                onClick={() => setSelectedStatus(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedStatus === st 
                    ? 'bg-indigo-600 text-white border-transparent' 
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200 opacity-82'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid of Product Cards */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-100 text-slate-400 text-xs">
          Ningún producto coincide con los filtros aplicados.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="products-catalog-grid">
          {filteredProducts.map((product) => {
            // Determine badge coloring classes dynamically based on stock
            const isLowStock = product.stock > 0 && product.stock <= product.minStock;
            const isOutOfStock = product.stock <= 0;
            
            let statusBadge = product.badge;
            let badgeBg = 'bg-slate-100 text-slate-700';
            
            if (isOutOfStock) {
              statusBadge = 'SIN STOCK';
              badgeBg = 'bg-rose-100 text-rose-700';
            } else if (isLowStock) {
              statusBadge = 'BAJO STOCK';
              badgeBg = 'bg-amber-100 text-amber-700';
            } else if (product.badge === 'NUEVO') {
              badgeBg = 'bg-indigo-100 text-indigo-700';
            } else {
              badgeBg = 'bg-emerald-100 text-emerald-700';
            }

            return (
              <motion.div 
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                key={product.id}
                className="bg-white rounded-xl border border-slate-200/60 shadow-xs hover:shadow-sm hover:border-slate-300 transition-all p-4 flex gap-4 relative overflow-hidden"
                id={`product-card-${product.id}`}
              >
                {/* Visual Category Label Colored Chip on left */}
                <div className={`w-12 h-12 rounded-lg bg-${product.colorCode}-50 text-${product.colorCode}-600 flex items-center justify-center font-bold text-xs shrink-0 uppercase border border-${product.colorCode}-100`}>
                  {product.category.substring(0, 3)}
                </div>

                {/* Info block */}
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-1">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${badgeBg} tracking-wide`}>
                        {statusBadge}
                      </span>
                      <span className="text-xs font-mono text-slate-400 truncate">
                        {product.category}
                      </span>
                    </div>

                    <h4 className="font-semibold text-slate-900 text-sm md:text-base mt-1.5 truncate">
                      {product.name}
                    </h4>

                    {/* SKU Code (Mono Font) */}
                    <p className="font-mono text-xs text-slate-400 mt-0.5">
                      SKU: <span className="text-slate-600 font-medium select-all">{product.sku}</span>
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-50 pt-2.5">
                    <div>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">PRECIO</p>
                      <p className="text-xs md:text-sm font-bold text-slate-900 font-mono">
                        ${product.price.toFixed(2)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase text-right">DISPONIBLE</p>
                      <p className="text-xs md:text-sm font-extrabold text-slate-950 font-sans text-right">
                        {product.stock} <span className="text-[10px] text-slate-400 font-mono">pz</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Edit and delete tools floating right - styled with larger touch targets for mobile */}
                <div className="absolute top-2.5 right-2.5 flex gap-1 bg-white/95 p-1 rounded-lg border border-slate-250/70 shadow-xs backdrop-blur-md">
                  <button 
                    onClick={() => handleOpenEditModal(product)}
                    className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                    title="Editar producto"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={() => {
                      if (confirm('¿Seguro que desea eliminar este producto?')) {
                        onDeleteProduct(product.id);
                      }
                    }}
                    className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                    title="Eliminar producto"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Product Register/Edit Popup Overlay */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-brand-primary/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-white rounded-2xl w-full max-w-lg shadow-xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]"
              id="product-form-modal"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white shrink-0">
                <div>
                  <h3 className="font-bold text-base">
                    {editingProduct ? 'Editar Producto Catalogado' : 'Registrar Nuevo Producto'}
                  </h3>
                  <p className="text-xs text-slate-300">Complete los campos de venta regulados.</p>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-full hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-5 md:p-6 space-y-4 overflow-y-auto flex-1 max-h-[calc(90vh-140px)]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Name field */}
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                        Nombre del Producto *
                      </label>
                      <input 
                        type="text"
                        required
                        placeholder="Ej: Cable HDMI 4K Pro, Audífonos Bluetooth..."
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white transition-all"
                      />
                    </div>

                    {/* SKU */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                        Código de Barras / SKU *
                      </label>
                      <input 
                        type="text"
                        required
                        placeholder="Ej: HD-4590-BT"
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white font-mono transition-all"
                      />
                    </div>

                    {/* Category */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                        Categoría
                      </label>
                      <select 
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                      >
                        <option value="Electrónica">Electrónica</option>
                        <option value="Accesorios">Accesorios</option>
                        <option value="Cómputo">Cómputo</option>
                        <option value="Audio">Audio</option>
                        <option value="Wearables">Wearables</option>
                        <option value="Telefonía">Telefonía</option>
                      </select>
                    </div>

                    {/* Price */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                        Precio de Venta ($ USD)
                      </label>
                      <input 
                        type="number"
                        step="0.01"
                        min="0"
                        value={price}
                        onChange={(e) => setPrice(Number(e.target.value))}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white font-mono"
                      />
                    </div>

                    {/* Stock */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                        Stock Inicial / Existencias
                      </label>
                      <input 
                        type="number"
                        min="0"
                        value={stock}
                        onChange={(e) => setStock(Number(e.target.value))}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white font-mono"
                      />
                    </div>

                    {/* MinStock */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                        Stock Mínimo (Alerta Crítica)
                      </label>
                      <input 
                        type="number"
                        min="1"
                        value={minStock}
                        onChange={(e) => setMinStock(Number(e.target.value))}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white font-mono"
                      />
                    </div>

                    {/* Visual Color Tagging */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                        Etiqueta Visual
                      </label>
                      <select
                        value={colorCode}
                        onChange={(e) => setColorCode(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                      >
                        <option value="emerald">Emerald (Default)</option>
                        <option value="indigo">Indigo</option>
                        <option value="amber">Amber</option>
                        <option value="rose">Rose</option>
                        <option value="sky">Sky Blue</option>
                      </select>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                      Descripción opcional
                    </label>
                    <textarea 
                      rows={2}
                      placeholder="Detalles sobre empaque, lote o importación del producto..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs md:text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white resize-none"
                    />
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
                  <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-md transition-all cursor-pointer"
                  >
                    Guardar Cambios
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
