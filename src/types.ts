// the shapes shared by the whole app

export interface Colour {
  name: string;
  swatch: string;
  // wall colour the product is shown against
  room: string;
  image: string;
  imageAlt: string;
}

export interface ProductOption {
  label: string;
  price: number;
}

export interface GalleryView {
  src: string;
  alt: string;
  label: string;
}

// where the price was checked; demo means the brand shows no malaysian price
export interface PriceSource {
  store: string;
  url: string;
  checked: string;
  demo: boolean;
}

export interface Product {
  id: number;
  name: string;
  brand: string;
  category: string;
  price: number;
  discount: number;
  stock: number;
  added: string;
  featured: boolean;
  description: string;
  highlights: string[];
  image: string;
  imageAlt: string;
  imageFit: "cover" | "contain";
  colours: Colour[];
  options: ProductOption[];
  gallery: GalleryView[];
  specs: Record<string, string>;
  source: PriceSource;
}

// the parts of a product that decide its price
export interface PricedProduct {
  price: number;
  discount: number;
  options?: ProductOption[];
}

export interface Category {
  name: string;
  department: string;
}

export interface Catalog {
  products: Product[];
  categories: Category[];
}

export interface Department {
  name: string;
  slug: string;
  categories: string[];
  room: string;
  display: number[];
}

// the colour and configuration of one bag line
export interface Choice {
  colour: string | null;
  option: string | null;
}

export interface CartItem extends Choice {
  id: number;
  quantity: number;
}

// a bag line joined with its product data
export interface CartLine extends CartItem {
  key: string;
  product: Product;
  image: string;
  imageAlt: string;
  // wall colour of the chosen colour
  room: string;
  unitPrice: number;
  maxQuantity: number;
  lineTotal: number;
}

export interface CartTotals {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  itemCount: number;
  isFreeShipping: boolean;
  remainingForFree: number;
  progress: number;
}

export interface OrderItem extends CartItem {
  name: string;
  unitPrice: number;
}

export interface Order {
  number: string;
  date: string;
  payment: string;
  promoCode: string | null;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
}

// what the browser sends to the server to place an order.
// total is the amount on the button, the server refuses the order when it finds another one
export interface OrderRequest extends Pick<Order, "payment" | "promoCode" | "total"> {
  requestId: string;
  items: CartItem[];
}

// what the browser sends about a passkey, all bytes as base64url
export interface PasskeyAnswer {
  id: string;
  clientData: string;
  authenticatorData: string;
}

export interface NewPasskey extends PasskeyAnswer {
  publicKey: string;
  algorithm: number;
}

export interface PasskeyProof extends PasskeyAnswer {
  signature: string;
}

export type Availability = "all" | "in-stock" | "out-of-stock";
export type SortKey = "featured" | "price-low" | "price-high" | "newest" | "name";

// category and brand are lists (empty means all), min and max are prices in RM (null means no limit)
export interface Filters {
  q: string;
  category: string[];
  min: number | null;
  max: number | null;
  brand: string[];
  availability: Availability;
  sort: SortKey;
}

export interface FilterChip {
  key: string;
  label: string;
}

export interface ToastAction {
  label: string;
  onClick: () => void;
}
