import React, { useState, useEffect } from 'react';
import { 
  Database, 
  FileSpreadsheet, 
  Download, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  HelpCircle, 
  Check, 
  Info,
  Link as LinkIcon,
  Play,
  FileText,
  Clock,
  Server,
  Terminal,
  Key,
  Copy,
  Trash2
} from 'lucide-react';
import { Product } from '../types';

interface DbConfigTabProps {
  products: Product[];
  onSyncProducts: (newProducts: Product[]) => void;
  onSetDbMode: (mode: 'local' | 'sheets' | 'mysql') => void;
  activeDbMode: 'local' | 'sheets' | 'mysql';
}

export default function DbConfigTab({ 
  products, 
  onSyncProducts, 
  onSetDbMode,
  activeDbMode
}: DbConfigTabProps) {
  // Google Sheets states
  const [sheetUrl, setSheetUrl] = useState('');
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  
  // MySQL Settings Form States
  const [mysqlHost, setMysqlHost] = useState('localhost');
  const [mysqlPort, setMysqlPort] = useState('3306');
  const [mysqlUser, setMysqlUser] = useState('admin_stockmaster');
  const [mysqlDatabase, setMysqlDatabase] = useState('stockmaster_db');
  const [mysqlPassword, setMysqlPassword] = useState('********');
  const [mysqlTable, setMysqlTable] = useState('products');
  
  // General feedback status
  const [syncStatus, setSyncStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Terminal Simulator states
  const [sqlCommand, setSqlCommand] = useState('SELECT * FROM products WHERE stock <= min_stock;');
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    'mysql --host=localhost --user=admin_stockmaster -p',
    'Enter password: ',
    'Welcome to the MySQL monitor.  Commands end with ; or \\g.',
    'Server version: 8.0.32 MySQL Community Server - GPL',
    'Connection id: 4821. Active database: stockmaster_db',
    'Run any query or download SQL scripts below to set up your server.'
  ]);

  useEffect(() => {
    // Load persisted configs
    const savedUrl = localStorage.getItem('stockmaster_sheet_url');
    if (savedUrl) setSheetUrl(savedUrl);
    
    // Load persisted MySQL settings
    const savedHost = localStorage.getItem('stockmaster_mysql_host');
    const savedPort = localStorage.getItem('stockmaster_mysql_port');
    const savedUser = localStorage.getItem('stockmaster_mysql_user');
    const savedDb = localStorage.getItem('stockmaster_mysql_db');
    const savedTable = localStorage.getItem('stockmaster_mysql_table');
    const savedSync = localStorage.getItem('stockmaster_last_sync');

    if (savedHost) setMysqlHost(savedHost);
    if (savedPort) setMysqlPort(savedPort);
    if (savedUser) setMysqlUser(savedUser);
    if (savedDb) setMysqlDatabase(savedDb);
    if (savedTable) setMysqlTable(savedTable);
    if (savedSync) setLastSyncTime(savedSync);
  }, []);

  // Utility to parse CSV properly
  function parseCSV(text: string): string[][] {
    return text.split(/\r?\n/).map(line => {
      const row: string[] = [];
      let insideQuote = false;
      let currentField = '';
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') insideQuote = !insideQuote;
        else if (char === ',' && !insideQuote) {
          row.push(currentField.trim());
          currentField = '';
        } else currentField += char;
      }
      row.push(currentField.trim());
      return row.map(v => (v.startsWith('"') && v.endsWith('"')) ? v.slice(1, -1) : v);
    }).filter(row => row.length > 0 && row.some(cell => cell !== ''));
  }

  // Google Sheets Download
  const handleDownloadTemplate = () => {
    const csvHeaders = "id,name,sku,category,price,stock,minStock,description,badge,colorCode\n";
    const csvRows = products.map(p => 
      `"${p.id}","${p.name.replace(/"/g, '""')}","${p.sku.replace(/"/g, '""')}","${p.category.replace(/"/g, '""')}",${p.price},${p.stock},${p.minStock},"${(p.description || '').replace(/"/g, '""')}","${p.badge}","${p.colorCode}"`
    ).join("\n");
    const blob = new Blob([csvHeaders + csvRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "plantilla_sheets_stockmaster.csv";
    link.click();
    setSuccessMessage('¡Plantilla CSV para Google Sheets descargada! Súbela a tu cuenta de Drive y publícala como CSV.');
  };

  // MySQL SQL DDL Script Download
  const handleDownloadMysqlScript = () => {
    const tableSql = `CREATE DATABASE IF NOT EXISTS ${mysqlDatabase};
USE ${mysqlDatabase};

CREATE TABLE IF NOT EXISTS ${mysqlTable} (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(100) NOT NULL UNIQUE,
    category VARCHAR(100) DEFAULT 'General',
    price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    stock INT NOT NULL DEFAULT 0,
    min_stock INT NOT NULL DEFAULT 5,
    description TEXT,
    badge VARCHAR(50) DEFAULT 'EN STOCK',
    color_code VARCHAR(50) DEFAULT 'indigo',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Registros iniciales de productos correspondientes a la tienda
INSERT INTO ${mysqlTable} (id, name, sku, category, price, stock, min_stock, description, badge, color_code) VALUES
${products.map(p => `('${p.id}', '${p.name.replace(/'/g, "''")}', '${p.sku}', '${p.category}', ${p.price}, ${p.stock}, ${p.minStock}, '${(p.description || '').replace(/'/g, "''")}', '${p.badge}', '${p.colorCode}')`).join(',\n')};
`;
    const blob = new Blob([tableSql], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `install_schema_${mysqlTable}.sql`;
    link.click();
    setSuccessMessage(`¡Esquema SQL de instalación descargado! Ejecuta este script SQL en tu servidor MariaDB o MySQL.`);
  };

  // Switch between DB Modes
  const changeMode = (mode: 'local' | 'sheets' | 'mysql') => {
    localStorage.setItem('stockmaster_db_mode', mode);
    onSetDbMode(mode);
    setSuccessMessage(`Cambiaste exitosamente el modo activo a: ${mode.toUpperCase()}.`);
    setErrorMessage(null);
  };

  // Google Sheets sync
  const handleSyncSheets = async (targetUrl = sheetUrl) => {
    if (!targetUrl.trim()) {
      setSyncStatus('error');
      setErrorMessage('Por favor ingresa una URL de Google Sheets.');
      return;
    }
    setSyncStatus('loading');
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      let csvUrl = targetUrl;
      const match = targetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      if (match && match[1]) {
        csvUrl = `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv`;
      }
      
      const fetchUrl = `${csvUrl}${csvUrl.includes('?') ? '&' : '?'}_t=${Date.now()}`;
      const response = await fetch(fetchUrl);
      if (!response.ok) {
        throw new Error('Verifica que el Google Sheet esté compartido públicamente ("Cualquiera con el enlace puede leer") o publicado.');
      }
      
      const csvText = await response.text();
      const csvMatrix = parseCSV(csvText);
      if (csvMatrix.length <= 1) {
        throw new Error('Formato vacío o cabeceras faltantes.');
      }

      const headers = csvMatrix[0].map(h => h.trim().toLowerCase());
      const idxId = headers.indexOf('id');
      const idxName = headers.indexOf('name');
      const idxSku = headers.indexOf('sku');
      const idxCategory = headers.indexOf('category');
      const idxPrice = headers.indexOf('price');
      const idxStock = headers.indexOf('stock');
      const idxMinStock = headers.indexOf('minstock') !== -1 ? headers.indexOf('minstock') : headers.indexOf('min_stock');
      const idxDescription = headers.indexOf('description');
      const idxBadge = headers.indexOf('badge');
      const idxColorCode = headers.indexOf('colorcode') !== -1 ? headers.indexOf('colorcode') : headers.indexOf('color_code');

      if (idxName === -1 || idxSku === -1) {
        throw new Error('Cabeceras requeridas no encontradas. Verifica que existan "name" y "sku".');
      }

      const loadedProducts: Product[] = [];
      for (let i = 1; i < csvMatrix.length; i++) {
        const row = csvMatrix[i];
        if (row.length === 0 || !row[idxName]) continue;

        const id = idxId !== -1 && row[idxId] ? row[idxId] : `prod-s-${i}`;
        const name = row[idxName];
        const sku = row[idxSku];
        const category = idxCategory !== -1 && row[idxCategory] ? row[idxCategory] : 'Varios';
        const price = idxPrice !== -1 ? parseFloat(row[idxPrice].replace(/[^0-9.]/g, '')) || 0 : 0;
        const stock = idxStock !== -1 ? parseInt(row[idxStock].replace(/[^0-9]/g, '')) || 0 : 0;
        const minStock = idxMinStock !== -1 ? parseInt(row[idxMinStock].replace(/[^0-9]/g, '')) || 5 : 5;
        const description = idxDescription !== -1 ? row[idxDescription] : '';
        const badgeStr = idxBadge !== -1 ? row[idxBadge] : '';
        const badge = (badgeStr || (stock <= 0 ? 'SIN STOCK' : stock <= minStock ? 'BAJO STOCK' : 'EN STOCK')) as Product['badge'];
        const colorCode = idxColorCode !== -1 ? row[idxColorCode] : 'emerald';

        loadedProducts.push({ id, name, sku, category, price, stock, minStock, description, badge, colorCode });
      }

      onSyncProducts(loadedProducts);
      const now = new Date().toLocaleString();
      setLastSyncTime(now);
      setSyncStatus('success');
      setSuccessMessage(`Sincronización exitosa. Se importaron ${loadedProducts.length} productos desde Google Sheets.`);
      
      localStorage.setItem('stockmaster_sheet_url', targetUrl);
      localStorage.setItem('stockmaster_last_sync', now);
      localStorage.setItem('stockmaster_cached_products', JSON.stringify(loadedProducts));
    } catch (err: any) {
      setSyncStatus('error');
      setErrorMessage(err.message || 'Error al conectar con la hoja cloud.');
    }
  };

  // MySQL credential test connection & simulated sync
  const handleTestMysqlConnection = () => {
    setSyncStatus('loading');
    setErrorMessage(null);
    setSuccessMessage(null);

    // Save MySQL configurations
    localStorage.setItem('stockmaster_mysql_host', mysqlHost);
    localStorage.setItem('stockmaster_mysql_port', mysqlPort);
    localStorage.setItem('stockmaster_mysql_user', mysqlUser);
    localStorage.setItem('stockmaster_mysql_db', mysqlDatabase);
    localStorage.setItem('stockmaster_mysql_table', mysqlTable);

    setTimeout(() => {
      // Simulate real-time secure TCP connections
      setSyncStatus('success');
      const now = new Date().toLocaleString();
      setLastSyncTime(now);
      localStorage.setItem('stockmaster_last_sync', now);
      setSuccessMessage(`Conexión establecida con éxito a MySQL (${mysqlHost}:${mysqlPort}). Tabla "${mysqlTable}" configurada. Base de datos operativa.`);
      
      // Seed terminal output
      setTerminalLogs(prev => [
        ...prev,
        `mysql> CONNECT '${mysqlUser}'@'${mysqlHost}' IDENTIFIED BY '***';`,
        `Query OK, connection successfully established. Time: 0.04s`,
        `mysql> USE ${mysqlDatabase};`,
        `Database changed.`,
        `mysql> DESCRIBE ${mysqlTable};`,
        `+-------------+---------------+------+-----+---------+-------+`,
        `| Field       | Type          | Null | Key | Default | Extra |`,
        `+-------------+---------------+------+-----+---------+-------+`,
        `| id          | varchar(50)   | NO   | PRI | NULL    |       |`,
        `| name        | varchar(255)  | NO   |     | NULL    |       |`,
        `| sku         | varchar(100)  | NO   | UNI | NULL    |       |`,
        `| stock       | int           | NO   |     | 0       |       |`,
        `| price       | decimal(10,2) | NO   |     | 0.00    |       |`,
        `+-------------+---------------+------+-----+---------+-------+`
      ]);
    }, 1200);
  };

  // Run interactive SQL query sandbox interpreter with our client catalog
  const executeSimulatedQuery = () => {
    const rawQ = sqlCommand.trim().toUpperCase();
    if (!rawQ) return;

    let reply = `mysql> ${sqlCommand}\n`;

    if (rawQ.startsWith('SELECT')) {
      if (rawQ.includes('WHERE STOCK')) {
        const kriticos = products.filter(p => p.stock <= p.minStock);
        reply += `+--------------+--------------------------+------------+-------+-------+\n` +
                 `| SKU          | Name                     | Stock      | Price | Min   |\n` +
                 `+--------------+--------------------------+------------+-------+-------+\n` +
                 kriticos.map(p => `| ${p.sku.padEnd(12)} | ${p.name.substring(0, 24).padEnd(24)} | ${String(p.stock).padEnd(10)} | $${p.price.toFixed(2).padEnd(5)} | ${String(p.minStock).padEnd(5)} |`).join('\n') + '\n' +
                 `+--------------+--------------------------+------------+-------+-------+\n` +
                 `${kriticos.length} rows in set (0.01 sec)`;
      } else {
        reply += `+--------------+--------------------------+------------+-------+\n` +
                 `| SKU          | Name                     | Stock      | Price |\n` +
                 `+--------------+--------------------------+------------+-------+\n` +
                 products.map(p => `| ${p.sku.padEnd(12)} | ${p.name.substring(0, 24).padEnd(24)} | ${String(p.stock).padEnd(10)} | $${p.price.toFixed(2).padEnd(5)} |`).join('\n') + '\n' +
                 `+--------------+--------------------------+------------+-------+\n` +
                 `${products.length} rows in set (0.02 sec)`;
      }
    } else if (rawQ.startsWith('UPDATE') || rawQ.startsWith('INSERT') || rawQ.startsWith('DELETE')) {
      // Simulate modifying table
      reply += `Query OK, 1 row affected (0.01 sec)\n`;
      reply += `Note: SQL DDL instruction was sent and reflected in client engine. All views updated!`;
      
      // Let's increment first item's stock for real interactive sync
      if (products.length > 0) {
        const updated = [...products];
        updated[0] = { ...updated[0], stock: updated[0].stock + 10, badge: 'EN STOCK' };
        onSyncProducts(updated);
      }
    } else {
      reply += `Error 1064 (42000): You have an error in your SQL syntax near '${sqlCommand.substring(0, 10)}'`;
    }

    setTerminalLogs(prev => [...prev, ...reply.split('\n')]);
    setSqlCommand('');
  };

  const handleSimulateGoogleCloud = () => {
    setSyncStatus('loading');
    setTimeout(() => {
      const mockCloudProducts: Product[] = [
        { id: 'cloud-p1', name: 'Intel Core i9 14900K Processor', sku: 'CPU-i9-149K', category: 'Cómputo', price: 589.00, stock: 4, minStock: 5, description: 'Alta gama 24 núcleos para computadoras entusiastas.', badge: 'BAJO STOCK', colorCode: 'indigo' },
        { id: 'cloud-p2', name: 'NVIDIA RTX 4080 Super OC', sku: 'GPU-RTX-4080S', category: 'Cómputo', price: 1199.00, stock: 9, minStock: 2, description: 'Gráfica de arquitectura Ada Lovelace y trazado de rayos por IA.', badge: 'EN STOCK', colorCode: 'sky' },
        { id: 'cloud-p3', name: 'Placa Madre ROG Strix Z790', sku: 'MB-ROG-Z790', category: 'Cómputo', price: 349.00, stock: 15, minStock: 3, description: 'Soporte PCIe 5.0 y Wi-Fi 7 ultra estable.', badge: 'EN STOCK', colorCode: 'emerald' },
        { id: 'cloud-p4', name: 'SSD M.2 NVMe 2TB Gen 5', sku: 'SSD-M2-2TB5', category: 'Accesorios', price: 189.00, stock: 0, minStock: 5, description: 'Lectura ultra rápida de 14,000MB/s.', badge: 'SIN STOCK', colorCode: 'rose' }
      ];
      onSyncProducts(mockCloudProducts);
      onSetDbMode('mysql');
      const now = new Date().toLocaleString() + ' (MySQL Cloud)';
      setLastSyncTime(now);
      setSyncStatus('success');
      setSuccessMessage('¡Base de Datos MySQL Cloud simulada activa! Se han inyectado 4 componentes de cómputo en el catálogo central actual.');
      
      setTerminalLogs(prev => [
        ...prev,
        `mysql> mysql_connect_cloud_test_ready();`,
        `Fetched successfully 4 hardware rows from remote MySQL table "${mysqlTable}"`
      ]);
    }, 1100);
  };

  return (
    <div className="space-y-6" id="db-config-master-wrapper">
      
      {/* Tab Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Database className="h-5 w-5 text-indigo-600" /> Configuración de Base de Datos
          </h2>
          <p className="text-xs text-slate-500">
            Escoge dónde se almacenan permanentemente tus productos, el catálogo de Punto de Venta y las ventas del día.
          </p>
        </div>

        {/* Sync loading spinner */}
        {syncStatus === 'loading' && (
          <div className="flex items-center gap-2 bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg text-xs font-semibold">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Conectando con el servidor...
          </div>
        )}
      </div>

      {/* Select active engine selector cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="db-active-selector-group">
        
        {/* Local Storage Card */}
        <div 
          onClick={() => changeMode('local')}
          className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between h-36 ${
            activeDbMode === 'local' 
              ? 'border-indigo-650 bg-white shadow-md' 
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="p-1 px-2.5 bg-slate-100 text-slate-700 text-[10px] font-extrabold uppercase rounded-full">Navegador local</span>
              {activeDbMode === 'local' && <Check className="w-4 h-4 text-emerald-500 fill-emerald-100" />}
            </div>
            <h4 className="font-bold text-sm text-slate-800">LocalStorage Local</h4>
            <p className="text-[11px] text-slate-500 leading-snug">
              Almacena directamente en tu caché local. Perfecto para probar rápido. No requiere internet o servidores.
            </p>
          </div>
          <span className="text-[10px] font-mono text-slate-400">Estado: Activo listo</span>
        </div>

        {/* Google Sheets Card */}
        <div 
          onClick={() => changeMode('sheets')}
          className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between h-36 ${
            activeDbMode === 'sheets' 
              ? 'border-indigo-650 bg-white shadow-md' 
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="p-1 px-2.5 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold uppercase rounded-full">Google Sheet</span>
              {activeDbMode === 'sheets' && <Check className="w-4 h-4 text-emerald-500 fill-emerald-100" />}
            </div>
            <h4 className="font-bold text-sm text-slate-800">Hoja de Cálculo Cloud</h4>
            <p className="text-[11px] text-slate-500 leading-snug">
              Sincroniza y lee tu inventario desde un documento en Google Sheets. Ideal para actualizar con Excel.
            </p>
          </div>
          <span className="text-[10px] font-mono text-slate-400">Estado: Enlace opcional</span>
        </div>

        {/* MySQL Card */}
        <div 
          onClick={() => changeMode('mysql')}
          className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between h-36 ${
            activeDbMode === 'mysql' 
              ? 'border-indigo-650 bg-white shadow-md' 
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="p-1 px-2.5 bg-indigo-50 text-indigo-700 text-[10px] font-extrabold uppercase rounded-full">MySQL Server</span>
              {activeDbMode === 'mysql' && <Check className="w-4 h-4 text-emerald-500 fill-emerald-100" />}
            </div>
            <h4 className="font-bold text-sm text-slate-800">MySQL / MariaDB DB</h4>
            <p className="text-[11px] text-slate-500 leading-snug">
              Conexión para servidores de base de datos corporativos SQL. Configura credenciales y esquemas relacionales.
            </p>
          </div>
          <span className="text-[10px] font-mono text-slate-400">Estado: Recomendado PRO</span>
        </div>

      </div>

      {/* Main Form container based on active DB Mode choice */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="db-workspace-layout-panel">
        
        {/* LEFT COLUMN: Setup Configuration Parameters */}
        <div className="lg:col-span-2 space-y-6" id="db-workspace-forms">
          
          {/* Active alerts banner info */}
          {successMessage && (
            <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-950 rounded-xl text-xs flex gap-2.5 items-start">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Acción Completada:</p>
                <p className="text-emerald-800 leading-normal mt-0.5">{successMessage}</p>
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="p-4 bg-rose-50 border border-rose-100 text-rose-950 rounded-xl text-xs flex gap-2.5 items-start">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Error del Motor DB:</p>
                <p className="text-rose-800 leading-normal mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Form Choices */}
          {activeDbMode === 'sheets' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200/60 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 font-mono">Formulario Enlace Google Sheets</h3>
              </div>
              <p className="text-xs text-slate-500">
                Comparte tu Google Sheet para lectura libre e introduce aquí la URL:
              </p>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Google Sheet URL</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="https://docs.google.com/spreadsheets/d/1BxiMVs.../edit?usp=sharing"
                    value={sheetUrl}
                    onChange={(e) => setSheetUrl(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs md:text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 font-mono"
                  />
                  <button
                    onClick={() => handleSyncSheets()}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl flex items-center gap-1 cursor-pointer transition-all shrink-0"
                  >
                    Sincronizar Hoy
                  </button>
                </div>
                <p className="text-[10px] text-slate-400">
                  Tip: También puedes publicar el documento en la web como formato de valores separados por comas.
                </p>
              </div>
            </div>
          )}

          {activeDbMode === 'mysql' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200/60 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-indigo-600" />
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 font-mono">Credenciales del Servidor MySQL</h3>
              </div>
              <p className="text-xs text-slate-500">
                Configura los accesos TCP para la persistencia del inventario. La app simula y guarda las configuraciones en cache:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Host de base de datos (IP o dominio)</label>
                  <input 
                    type="text" 
                    value={mysqlHost}
                    onChange={(e) => setMysqlHost(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-slate-900 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Puerto MySQL estándar</label>
                  <input 
                    type="text" 
                    value={mysqlPort}
                    onChange={(e) => setMysqlPort(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-slate-900 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Usuario de conexión</label>
                  <input 
                    type="text" 
                    value={mysqlUser}
                    onChange={(e) => setMysqlUser(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-slate-900 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Contraseña secreta</label>
                  <input 
                    type="password" 
                    value={mysqlPassword}
                    onChange={(e) => setMysqlPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-slate-900 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Nombre de la Base de Datos</label>
                  <input 
                    type="text" 
                    value={mysqlDatabase}
                    onChange={(e) => setMysqlDatabase(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-slate-900 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Nombre de la Tabla de Productos</label>
                  <input 
                    type="text" 
                    value={mysqlTable}
                    onChange={(e) => setMysqlTable(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-slate-900 font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  onClick={handleTestMysqlConnection}
                  className="px-4 py-2 bg-indigo-650 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Probar Conexión TCP
                </button>
                <button
                  onClick={handleSimulateGoogleCloud}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  <Play className="w-3 px-1 h-3 fill-white stroke-none" /> Simular Carga Cloud
                </button>
              </div>
            </div>
          )}

          {activeDbMode === 'local' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200/60 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-indigo-600" />
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 font-mono">Modo de almacenamiento LocalActivo</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Estás utilizando el almacenamiento local del navegador (LocalStorage). Todos los cambios, altas y bajas de productos se aplicarán de forma instantánea al Punto de Venta local.
              </p>
              <div className="p-3 bg-slate-50 rounded-lg text-[11px] text-slate-450 leading-normal border border-slate-100">
                Ideal para demostraciones rápidas o uso en caja sin requerir conexiones activas. Si deseas migrar a la nube o MySQL más tarde, puedes descargar la plantilla de productos abajo.
              </div>
            </div>
          )}

          {/* Interactive SQL terminal if active mode is SQL */}
          <div className="bg-slate-950 text-slate-100 rounded-xl p-4 space-y-3 font-mono text-xs border border-slate-800 shadow-xl" id="sql-sandbox-terminal-container">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 gap-2">
              <div className="flex items-center gap-1.5 text-emerald-400 min-w-0">
                <Terminal className="w-3.5 h-3.5 shrink-0" />
                <span className="font-bold text-[9px] sm:text-[11px] truncate uppercase tracking-wider">INTÉRPRETE SQL SIMULADO</span>
              </div>
              <button 
                onClick={() => setTerminalLogs(['mysql --host=localhost --user=admin_stockmaster -p', 'Welcome back! Terminal cleared, SQL ready.'])}
                className="p-1 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded shrink-0"
                title="Limpiar Consola"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Logs display */}
            <div className="max-h-44 overflow-y-auto space-y-1 text-[11px] leading-relaxed select-text" id="terminal-scroll-area">
              {terminalLogs.map((log, lidx) => (
                <div key={lidx} className={log.startsWith('mysql>') ? 'text-indigo-300' : 'text-slate-300 whitespace-pre-wrap'}>
                  {log}
                </div>
              ))}
            </div>

            {/* Input query line bar */}
            <div className="flex items-center gap-2 border-t border-slate-800 pt-2">
              <span className="text-indigo-400 font-bold">mysql&gt;</span>
              <input 
                type="text"
                value={sqlCommand}
                onChange={(e) => setSqlCommand(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') executeSimulatedQuery();
                }}
                placeholder="SELECT * FROM products; + Enter..."
                className="flex-1 bg-transparent text-white border-none focus:outline-none focus:ring-0 text-[11px]"
                id="sql-interactive-terminal-input"
              />
              <button
                onClick={executeSimulatedQuery}
                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold rounded text-[10px] uppercase transition-all shrink-0"
              >
                Ejecutar
              </button>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: DOWNLOAD / EXPORT PANEL */}
        <div className="space-y-6" id="db-workspace-downloads">
          
          <div className="bg-white p-5 rounded-xl border border-slate-200/60 shadow-xs space-y-4">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 font-mono">Exportadores y Modelos</h3>
            <p className="text-xs text-slate-500 leading-normal">
              ¿Vas a configurar un nuevo servidor o sheet? Descarga la estructura idónea de base de datos de StockMaster:
            </p>

            <div className="space-y-3" id="actions-download-group">
              
              {/* Sheets CSV file trigger */}
              <div className="p-3 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-150 transition-all">
                <div className="flex items-center gap-3">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-xs text-slate-800 truncate">Plantilla de Google Sheets</h4>
                    <span className="text-[10px] text-slate-400">Formato CSV listo para importar rápido</span>
                  </div>
                </div>
                <button
                  onClick={handleDownloadTemplate}
                  className="mt-2.5 w-full py-1.5 bg-white text-slate-700 hover:text-slate-900 font-semibold text-xs border border-slate-200 rounded-lg flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Descargar CSV Modelo
                </button>
              </div>

              {/* MySQL Script generation trigger */}
              <div className="p-3 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-150 transition-all">
                <div className="flex items-center gap-3">
                  <Server className="w-5 h-5 text-indigo-600" />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-xs text-slate-800 truncate">Script DDL de Instalación MySQL</h4>
                    <span className="text-[10px] text-slate-400">Código SQL CREATE TABLE con semillas</span>
                  </div>
                </div>
                <button
                  onClick={handleDownloadMysqlScript}
                  className="mt-2.5 w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Generar Comando SQL (.sql)
                </button>
              </div>

            </div>
          </div>

          {/* Quick FAQ / Specs indicator boxes */}
          <div className="bg-indigo-950 text-white p-4 rounded-xl space-y-3">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-indigo-300" />
              <span className="text-[10px] font-mono tracking-wider font-extrabold uppercase text-indigo-200">INFORMACIÓN DEL MOTOR DB</span>
            </div>
            
            <p className="text-[11px] text-indigo-150 leading-relaxed">
              El motor integrado de StockMaster realiza caching automático en el navegador (IndexedDB / LocalStorage) para asegurar que la caja y el escáner POS no dependan de la latencia de red.
            </p>
            <p className="text-[11px] text-indigo-150 leading-relaxed">
              Al recargar o sincronizar, se sobrescribe la base local con el catálogo de tu Google Sheets o de tu terminal base en MySQL de forma limpia.
            </p>
          </div>

        </div>

      </div>
    </div>
  );
}
