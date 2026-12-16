export type CollectionType = "women" | "men";

export type FragranceFamily =
  | "Citrus"
  | "Fruity"
  | "Woody"
  | "Floral"
  | "Aquatic"
  | "Spicy";

export interface FragranceSide {
  id: "A" | "B";
  name: string;
  vibeLabel: string;
  description: string;
  accordProfile: string[];
  mood: string;
  colorHex: string;
  textColorHex: string;
  mistTintHex: string;
}

export interface Product {
  id: string;
  indexLabel: string;
  slug: string;
  name: string;
  collection: CollectionType;
  fragranceFamily: FragranceFamily;
  pairingLabel: string;
  price: number;
  volumeLabel: string;
  popularityRank: number;
  bestSeller?: boolean;
  shortTagline: string;
  cardCaption: string;
  personalityTraits: [string, string];
  personalityDescription: string;
  packagingSummary: string;
  imagePath: string;
  scenicImagePath: string;
  cardImagePath: string;
  cardBgHex: string;
  cardGradientCss: string;
  logoColor: "#111111" | "#FFFDF5";
  boxColors: {
    primary: string;
    secondary: string;
    splash: string;
  };
  sideA: FragranceSide;
  sideB: FragranceSide;
  specifications: {
    volume: string;
    architecture: string;
    dimensions: string;
    refillability: string;
    travelSafe: string;
  };
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface CustomerInfo {
  fullName: string;
  email: string;
  mobile: string;
}

export interface DeliveryAddress {
  houseBuilding: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  instructions: string;
}

export type PaymentMethod = "upi" | "card" | "netbanking" | "cod";

export interface OrderRecord {
  orderNumber: string;
  createdAt: string;
  items: {
    product: Product;
    quantity: number;
  }[];
  customer: CustomerInfo;
  address: DeliveryAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: string;
  subtotal: number;
  discountCode: string | null;
  discountAmount: number;
  deliveryCharge: number;
  total: number;
  estimatedDelivery: string;
  isDemoOrder?: boolean;
  paymentConfirmed?: boolean;
  paymentGatewayTransactionId?: string;
}

export type AppRoute =
  | { page: "home" }
  | { page: "shop"; collection?: CollectionType | "all" }
  | { page: "product"; slug: string }
  | { page: "studio"; slug?: string }
  | { page: "quiz" }
  | { page: "cart" }
  | { page: "checkout" }
  | { page: "confirmation" }
  | { page: "about" }
  | { page: "faq" };
