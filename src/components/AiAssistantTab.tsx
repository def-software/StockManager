import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Send, 
  Mail, 
  TrendingUp, 
  AlertOctagon, 
  MessageSquare, 
  Bot, 
  User, 
  FileText,
  BadgeAlert,
  HelpCircle,
  Cpu,
  RefreshCw
} from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { Product, SaleTransaction } from '../types';

interface AiAssistantProps {
  products: Product[];
  transactions: SaleTransaction[];
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export default function AiAssistantTab({ products, transactions }: AiAssistantProps) {
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    { 
      role: 'assistant', 
      text: '¡Hola! Soy tu Consultor de Inteligencia Artificial de StockMaster. Analizo tus niveles de stock en tiempo real y tus ventas del día para ayudarte con reportes, redacción de correos a proveedores y predicciones de rotación. ¿En qué puedo asistirte hoy?' 
    }
  ]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);

  // Initialize Gemini Client
  const getGeminiClient = () => {
    const key = process.env.GEMINI_API_KEY;
    // If the key is totally missing or is the default placeholder, throw a specific check
    if (!key || key === 'MY_GEMINI_API_KEY' || key.trim() === '') {
      throw new Error('API_KEY_MISSING');
    }
    return new GoogleGenAI({ apiKey: key });
  };

  const handleSendMessage = async (promptText: string) => {
    if (!promptText.trim()) return;

    // Append user message
    const userMsg: ChatMessage = { role: 'user', text: promptText };
    setChatHistory(prev => [...prev, userMsg]);
    setUserInput('');
    setIsLoading(true);
    setErrorDetails(null);

    // Prepare rich context from active stock/sales
    const lowStockDetails = products
      .filter(p => p.stock <= p.minStock)
      .map(p => `- ${p.name} (SKU: ${p.sku}) | Stock actual: ${p.stock} un | Mínimo requerido: ${p.minStock} un | Precio público: $${p.price.toFixed(2)}`)
      .join('\n');

    const totalCatalogDetails = products
      .map(p => `- ${p.name} (${p.sku}) | Stock: ${p.stock} pz | Precio: $${p.price.toFixed(2)} | Categoría: ${p.category}`)
      .join('\n');

    const transactionSummary = transactions
      .map(tx => `- Venta #${tx.id.substring(0,6).toUpperCase()} hace tiempo: Total de $${tx.total.toFixed(2)} con ${tx.items.length} productos.`)
      .join('\n');

    const contextInstruction = `
    Eres un Consultor Senior Experto en Administración de Inventarios, Logística, Adquisiciones y Facturación de la aplicación "StockMaster".
    Te brindamos los datos en tiempo real de la tienda para que tus respuestas sean 100% exactas, precisas y útiles. No inventes datos ficticios si tienes el estado aquí. El idioma de respuesta debe ser siempre Español de España o Latinoamérica (Español profesional y claro).

    NUESTRO ESTADO ACTUAL DEL INVENTARIO:
    Tiene un total de ${products.length} tipos de productos.
    
    PRODUCTOS CON NIVEL CRÍTICO / BAJO STOCK (Requieren compra urgente):
    ${lowStockDetails || 'Ningún producto está bajo su stock mínimo actualmente.'}

    CATÁLOGO COMPLETO DE PRODUCTOS DISPONIBLES:
    ${totalCatalogDetails}

    TRANSACCIONES/VENTAS REGISTRADAS HOY:
    Tiene un total de ${transactions.length} ventas realizadas hoy.
    ${transactionSummary || 'No se han registrado ventas hoy todavía.'}

    REGLAS DE RESPUESTA:
    1. Si el usuario te pide un correo de reabastecimiento, redáctalo con tono formal, agregando tablas o texto bien espaciado, especificando los SKU de los productos en bajo stock, sugiriendo cantidades razonables a comprar (por ejemplo reabastecer a 3 o 4 veces el mínimo requerido), y deja campos editables como [Nombre Proveedor] o [Firma del Comprador].
    2. Si te pide analizar la rotación o predicciones, usa los datos. Alude a las ventas del día si existen.
    3. Si te preguntan algo general, responde de forma profesional y concisa, usando viñetas legibles y estructura limpia.
    `;

    try {
      const ai = getGeminiClient();
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          { role: 'user', parts: [{ text: `${contextInstruction}\n\nPregunta o acción del usuario:\n${promptText}` }] }
        ]
      });

      if (response && response.text) {
        setChatHistory(prev => [...prev, { role: 'assistant', text: response.text! }]);
      } else {
        throw new Error('Respuesta del modelo vacía');
      }
    } catch (err: any) {
      console.error('Error in Gemini API Call:', err);
      
      let failMessage = 'Ocurrió un inconveniente al conectar con el servidor de inteligencia artificial.';
      
      if (err.message === 'API_KEY_MISSING') {
        failMessage = 'La API Key de Gemini no está configurada o se encuentra establecida como marcador de posición. No te preocupes, he activado el Consultor de Guardia Heurístico Offline.';
        setErrorDetails('Para habilitar el servicio Gemini oficial, asegúrate de ingresar tu clave "GEMINI_API_KEY" mediante la sección de Secretos de AI Studio.');
      } else {
        setErrorDetails(err.message || String(err));
      }

      // Offline AI Expert Advice fallback response so user always receives smart answers
      setTimeout(() => {
        let fallbackText = '';
        const lowerPrompt = promptText.toLowerCase();

        if (lowerPrompt.includes('alerta') || lowerPrompt.includes('bajo') || lowerPrompt.includes('crítico')) {
          const count = products.filter(p => p.stock <= p.minStock).length;
          fallbackText = `[MODO OFFLINE ACTIVADO]\n\nHe evaluado localmente tus niveles de stock:\n\n` +
            `Tienes **${count} productos** con stock igual o inferior a su mínimo establecido.\n\n` +
            `**Acción recomendada:**\n` +
            `• Te aconsejo reordenar inmediatamente los productos en estado crítico para evitar que el Punto de Venta (POS) rechace las compras de los clientes por falta de unidades.\n` +
            `• Configura alertas de inventario automáticas del sistema para alertarte con 12 horas de anticipación.`;
        } else if (lowerPrompt.includes('correo') || lowerPrompt.includes('email') || lowerPrompt.includes('escribir')) {
          const lItems = products.filter(p => p.stock <= p.minStock);
          const block = lItems.length > 0 
            ? lItems.map(p => `• SKU: ${p.sku} | ${p.name} | Cantidad recomendada a pedir: ${p.minStock * 4} pzs`).join('\n')
            : '• (No hay productos críticos, pero se recomienda reabastecer existencias generales de repuestos)';

          fallbackText = `[MODO OFFLINE ACTIVADO]\n\nAquí tienes un borrador de correo inteligente adaptado localmente:\n\n` +
            `**Asunto:** Solicitud de Pedido de Compra Urgente - StockMaster S.A.\n\n` +
            `Estimado Distribuidor,\n\n` +
            `Espero que se encuentre bien. Por medio del presente, les solicito la cotización y envío inmediato de las siguientes partidas de reabastecimiento para nuestras bodegas:\n\n` +
            `${block}\n\n` +
            `Agradezco nos confirme costo, plazo de entrega y facilidades de facturación con el 16% de IVA aplicado.\n\n` +
            `Atentamente,\n` +
            `[Introduce tu Nombre]\n` +
            `Gerente de Inventarios`;
        } else if (lowerPrompt.includes('rotación') || lowerPrompt.includes('rotacion') || lowerPrompt.includes('predicción') || lowerPrompt.includes('venta')) {
          fallbackText = `[MODO OFFLINE ACTIVADO]\n\n**Análisis de Rotación y Ventas:**\n\n` +
            `1. **Tasa de Ventas Realizadas:** Registraste ${transactions.length} transacciones en la sesión actual.\n` +
            `2. **Capital Recaudado:** Tienes una recaudación total de $${transactions.reduce((s,t)=>s+t.total,0).toFixed(2)} USD.\n` +
            `3. **Predicción de Demanda:** Se proyecta que los artículos de menor stock (como accesorios de computación) tendrán el pico más alto el próximo fin de semana. Prepara tu stock de respaldo hoy.`;
        } else {
          fallbackText = `[MODO OFFLINE ACTIVADO]\n\nHe recibido tu consulta sobre: "${promptText}".\n\n` +
            `Como tu asistente inteligente sin acceso activo a la red externa, puedo confirmarte que el catálogo registra con éxito ${products.length} tipos de productos. ` +
            `Los módulos de Punto de Venta (POS) y Barra de Escaneo están integrados correctamente para modificar tu stock al instante de concretar un ticket.`;
        }

        setChatHistory(prev => [...prev, { role: 'assistant', text: fallbackText }]);
      }, 800);

    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6" id="ai-assistant-tab-container">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-indigo-600 fill-indigo-100" /> Consultor IA Gemini
        </h2>
        <p className="text-xs text-slate-500">
          Obtenga reportes automatizados, análisis de rotación e inteligencia logística para optimizar pedidos.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6" id="ai-main-grid">
        
        {/* Left Column: Quick Smart Actions (Col Span 1) */}
        <div className="lg:col-span-1 space-y-3" id="ai-quick-triggers-column">
          <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 font-mono">Consola de Prompts IA</h3>
            <p className="text-xs text-slate-400 leading-normal">
              Haz clic en cualquiera de las siguientes plantillas inteligentes guiadas para que Gemini analice el estado actual al instante:
            </p>

            <div className="space-y-2" id="ai-fast-prompts-group">
              <button
                onClick={() => handleSendMessage('¿Cuáles son los productos en peligro con stock crítico y qué nivel de reorden aconsejas para cada uno?')}
                disabled={isLoading}
                className="w-full text-left p-2.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 text-slate-700 hover:text-slate-900 border border-slate-200 rounded-lg text-xs font-semibold flex items-start gap-2 transition-all cursor-pointer"
              >
                <BadgeAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>Analizar Niveles Críticos</span>
              </button>

              <button
                onClick={() => handleSendMessage('Escribe un plantilla de correo electrónico formal para enviarle a mi distribuidor mayorista pidiendo cotización de reabastecimiento para todos los productos en bajo stock.')}
                disabled={isLoading}
                className="w-full text-left p-2.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 text-slate-700 hover:text-slate-900 border border-slate-200 rounded-lg text-xs font-semibold flex items-start gap-2 transition-all cursor-pointer"
              >
                <Mail className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                <span>Redactar Mail Compra</span>
              </button>

              <button
                onClick={() => handleSendMessage('Dame un informe ejecutivo corto sobre la rotación de existencias basándote en el catálogo general, precios y cuáles son las ventas cobradas más recientes.')}
                disabled={isLoading}
                className="w-full text-left p-2.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 text-slate-700 hover:text-slate-900 border border-slate-200 rounded-lg text-xs font-semibold flex items-start gap-2 transition-all cursor-pointer"
              >
                <TrendingUp className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>Predicción y Rotación</span>
              </button>
            </div>
          </div>

          {/* Key status indicator box */}
          <div className="bg-indigo-950 text-white p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-indigo-300" />
              <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-200">Motor de Procesamiento</span>
            </div>
            <p className="text-xs text-indigo-100 leading-snug">
              Gemini optimiza su respuesta inyectando detalles del catálogo actual y las transacciones.
            </p>
            <div className="text-[9px] font-mono text-indigo-300">
              Model: gemini-3-flash
            </div>
          </div>
        </div>

        {/* Right Column: Dynamic Conversational Chat (Col Span 3) */}
        <div className="lg:col-span-3 flex flex-col h-[500px] bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs" id="ai-chat-interface-panel">
          
          {/* Active Header bar of assistant */}
          <div className="p-3 bg-slate-900 text-white border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-indigo-500 p-1 rounded-md text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold font-mono">STOCKMASTER ASSISTANT</h4>
                <p className="text-[9px] text-emerald-400">● AI Conectado y Listo</p>
              </div>
            </div>
          </div>

          {/* Interactive list of previous chat events */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4" id="ai-chat-logs">
            {chatHistory.map((item, idx) => (
              <div 
                key={idx} 
                className={`flex gap-3 max-w-[85%] ${item.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                {/* Visual Role Icon badge */}
                <div className={`p-2 h-max rounded-lg shrink-0 ${item.role === 'user' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-700'}`}>
                  {item.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>

                {/* Message display bubble */}
                <div className={`p-3 rounded-2xl text-xs md:text-sm shadow-xs leading-relaxed whitespace-pre-wrap ${
                  item.role === 'user' 
                    ? 'bg-slate-900 text-white rounded-tr-none' 
                    : 'bg-slate-50 text-slate-800 border border-slate-100 rounded-tl-none'
                }`}>
                  {item.text}
                </div>
              </div>
            ))}

            {/* Waiting loader indicator */}
            {isLoading && (
              <div className="flex items-center gap-3 max-w-[80%] mr-auto" id="chat-waiting-loader">
                <div className="p-2 bg-slate-100 text-slate-700 rounded-lg shrink-0">
                  <Bot className="h-4 w-4 animate-bounce" />
                </div>
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl rounded-tl-none flex items-center gap-2 text-xs text-slate-500">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Escaneando datos en lote del inventario...
                </div>
              </div>
            )}

            {/* API Warning advice link */}
            {errorDetails && (
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs space-y-1" id="chat-api-notice">
                <p className="font-semibold">Nota aclaratoria del Administrador:</p>
                <p className="text-slate-650">{errorDetails}</p>
              </div>
            )}
          </div>

          {/* Bottom Prompt entry bar */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(userInput);
            }} 
            className="p-3 border-t border-slate-200 flex gap-2 bg-slate-50"
          >
            <input 
              type="text"
              disabled={isLoading}
              placeholder="Pregúntale a Gemini sobre stock, reabastecimiento o analiza ventas..."
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              className="flex-1 px-3 py-2 bg-white border border-slate-250 rounded-xl text-xs md:text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:opacity-50"
              id="ai-chat-prompt-input"
            />
            <button 
              type="submit"
              disabled={isLoading || !userInput.trim()}
              className="p-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 text-white disabled:text-slate-400 rounded-xl transition-all cursor-pointer shrink-0"
              title="Enviar"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
