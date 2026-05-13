export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  stock: number;
  minStock: number; // For low stock alerts
  description: string;
  badge: 'EN STOCK' | 'BAJO STOCK' | 'NUEVO' | 'SIN STOCK';
  colorCode: string; // Tailind class for visual tagging (e.g., 'emerald', 'indigo', 'amber')
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface SaleTransaction {
  id: string;
  timestamp: string; // ISO String
  items: {
    productId: string;
    productName: string;
    sku: string;
    price: number;
    quantity: number;
  }[];
  subtotal: number;
  tax: number;
  total: number;
}
