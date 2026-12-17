export type CollectionType = "women" | "men";

export type CustomEditionId = "custom-trailblazer" | "custom-wild-card";

export interface CustomScentOption {
  id: string;
  vialNumber: string;
  name: string;
  vibeLabel: string;
  description: string;
  accordProfile: string[];
  mood: string;
  colorHex: string;
  textColorHex: string;
  mistTintHex: string;
}

export interface CustomKitEdition {
  id: CustomEditionId;
  slug: string;
  indexLabel: string;
  name: string;
  subtitle: string;
  tagline: string;
  description: string;
  packagingSummary: string;
  price: number;
  volumeLabel: string;
  primaryColorHex: string;
  secondaryColorHex: string;
  accentColorHex: string;
  logoColor: "#111111" | "#FFFDF5";
  cardGradientCss: string;
  heroImagePath: string;
  galleryImages: {
    src: string;
    label: string;
    alt: string;
  }[];
  scents: CustomScentOption[];
  defaultSideAId: string;
  defaultSideBId: string;
}

export interface CustomKitSelection {
  editionId: CustomEditionId;
  sideAScentId: string;
  sideBScentId: string;
  sideAScentName: string;
  sideBScentName: string;
  sideAColorHex: string;
  sideBColorHex: string;
}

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

export interface ProductGalleryImage {
  src: string;
  label: string;
  alt: string;
  fit?: "cover" | "contain";
}

export interface Product {
  id: string;
  indexLabel: string;
  slug: string;
  name: string;
  collection: CollectionType | "custom";
  fragranceFamily: FragranceFamily | "Custom Blend";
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
  galleryImages?: ProductGalleryImage[];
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
  cartItemKey?: string;
  productId: string;
  quantity: number;
  customSelection?: CustomKitSelection;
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
    customSelection?: CustomKitSelection;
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
  | { page: "customise"; edition?: CustomEditionId }
  | { page: "product"; slug: string }
  | { page: "studio"; slug?: string }
  | { page: "quiz" }
  | { page: "cart" }
  | { page: "checkout" }
  | { page: "confirmation" }
  | { page: "about" }
  | { page: "faq" };
