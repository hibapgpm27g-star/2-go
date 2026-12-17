import {
  CartItem,
  CustomEditionId,
  CustomKitEdition,
  CustomKitSelection,
  CustomScentOption,
  Product,
} from "../types";
import { getProductById } from "./products";

export const CUSTOM_KIT_EDITIONS: CustomKitEdition[] = [
  {
    id: "custom-trailblazer",
    slug: "custom-trailblazer",
    indexLabel: "CUSTOM KIT 01 / 20 ML MIXING KIT",
    name: "THE TRAILBLAZER",
    subtitle: "CUSTOM MIXING KIT · CREAM & EMERALD EDITION",
    tagline: "Crisp woods, bright bergamot & untamed forest depth mixed by hand.",
    description:
      "Blend your own signature scent. Inside the cream and deep emerald collector box: one 20 ml 2/GO perfume bottle, four numbered glass dropper vials, and an independent fine-mist atomizer.",
    packagingSummary: "Cream & deep emerald green packaging with 4-vial collector tray",
    price: 1599,
    volumeLabel: "20 ml bottle + 4 scent vials",
    primaryColorHex: "#F4EDE0",
    secondaryColorHex: "#173326",
    accentColorHex: "#FF6B1A",
    logoColor: "#111111",
    cardGradientCss: "linear-gradient(135deg, #F5E6CD 0%, #D7FF43 52%, #173326 125%)",
    heroImagePath: "/assets/aistudio/Gemini_Generated_Image_6e81b5423d4d070d_b2f7d6b8.png",
    galleryImages: [
      {
        src: "/assets/aistudio/Gemini_Generated_Image_6e81b5423d4d070d_b2f7d6b8.png",
        label: "Collector Box",
        alt: "THE TRAILBLAZER custom perfume mixing kit open collector box with cream and emerald capsule and 4 fragrance vials",
      },
      {
        src: "/assets/aistudio/Gemini_Generated_Image_f9ac0f6fef2445cd__1__c293a311.png",
        label: "Dropper Mixing",
        alt: "Hand blending fragrance into THE TRAILBLAZER cream and emerald green dual perfume bottle with glass dropper",
      },
      {
        src: "/assets/aistudio/Gemini_Generated_Image_6e81b5423d4d070d__1__357c46c3.png",
        label: "Kit & Atomizer",
        alt: "THE TRAILBLAZER custom mixing kit packaging, standing bottle, atomizer pump, and 4 fragrance vials",
      },
    ],
    defaultSideAId: "bergamot",
    defaultSideBId: "cedarwood",
    scents: [
      {
        id: "bergamot",
        vialNumber: "01",
        name: "Bergamot",
        vibeLabel: "Driven",
        description:
          "Sun-lit Calabrian bergamot rind and crisp green zest engineered for sharp daytime clarity.",
        accordProfile: ["Bright Bergamot", "Lime Zest", "Crushed Sage"],
        mood: "Focused, kinetic, sharp daylight lift",
        colorHex: "#F4EDE0",
        textColorHex: "#111111",
        mistTintHex: "#FFF4C7",
      },
      {
        id: "cedarwood",
        vialNumber: "02",
        name: "Cedarwood",
        vibeLabel: "Ambitious",
        description:
          "Warm dry-cut Atlas cedar and golden ambered bark that anchor your signature with quiet confidence.",
        accordProfile: ["Atlas Cedar", "Warm Bark", "Spiced Resin"],
        mood: "Grounded, architectural, steady",
        colorHex: "#C96A2B",
        textColorHex: "#FFFDF5",
        mistTintHex: "#FFD3A3",
      },
      {
        id: "vetiver",
        vialNumber: "03",
        name: "Vetiver",
        vibeLabel: "Untamed",
        description:
          "Crisp smoky vetiver root and rain-washed botanicals for an edgy, green-earthy trail.",
        accordProfile: ["Haitian Vetiver", "Cool Grass", "Dry Root"],
        mood: "Independent, raw, open-road momentum",
        colorHex: "#89A34E",
        textColorHex: "#111111",
        mistTintHex: "#D7FF7A",
      },
      {
        id: "forest-moss",
        vialNumber: "04",
        name: "Forest Moss",
        vibeLabel: "Deep",
        description:
          "Lush emerald oakmoss, crushed pine needles, and shaded woodland air after rain.",
        accordProfile: ["Deep Oakmoss", "Alpine Pine", "Mineral Woods"],
        mood: "Magnetic, rugged, after-dusk calm",
        colorHex: "#173326",
        textColorHex: "#FFFDF5",
        mistTintHex: "#9ED9BC",
      },
    ],
  },
  {
    id: "custom-wild-card",
    slug: "custom-wild-card",
    indexLabel: "CUSTOM KIT 02 / 20 ML MIXING KIT",
    name: "THE WILD CARD",
    subtitle: "CUSTOM MIXING KIT · ORANGE & PURPLE EDITION",
    tagline: "Juicy electric fruit, molten amber & bold nocturnal contrast blended your way.",
    description:
      "Built for fearless rule-breakers. Inside the vibrant orange and deep purple collector box: one 20 ml 2/GO perfume bottle, four numbered glass dropper vials, and an independent fine-mist atomizer.",
    packagingSummary: "Vibrant orange & purple packaging with neon lime 4-vial tray",
    price: 1599,
    volumeLabel: "20 ml bottle + 4 scent vials",
    primaryColorHex: "#FF6B1A",
    secondaryColorHex: "#5B21B6",
    accentColorHex: "#D7FF43",
    logoColor: "#111111",
    cardGradientCss: "linear-gradient(135deg, #FF6B1A 0%, #F72585 52%, #5B21B6 125%)",
    heroImagePath: "/assets/aistudio/Gemini_Generated_Image_4419e70f8d58b457__1__75902319.png",
    galleryImages: [
      {
        src: "/assets/aistudio/Gemini_Generated_Image_4419e70f8d58b457__1__75902319.png",
        label: "Collector Box",
        alt: "THE WILD CARD custom perfume mixing kit open orange and purple collector box with bottle and 4 vials",
      },
      {
        src: "/assets/aistudio/Gemini_Generated_Image_f9ac0f6fef2445cd_cbf28a07.png",
        label: "Dropper Mixing",
        alt: "Hand pouring fragrance oil into THE WILD CARD vibrant orange and purple dual perfume capsule",
      },
      {
        src: "/assets/aistudio/Gemini_Generated_Image_26aff40c26b4dac4__2__f93a5ff3.png",
        label: "Kit & Tray",
        alt: "THE WILD CARD orange and purple custom mixing box, bottle, atomizer, and neon lime 4-vial tray",
      },
    ],
    defaultSideAId: "berry-pop",
    defaultSideBId: "amber-luxe",
    scents: [
      {
        id: "berry-pop",
        vialNumber: "01",
        name: "Berry Pop",
        vibeLabel: "Playful",
        description:
          "Loud, sparkling wild raspberry and crushed red currant with an electric pink-pepper snap.",
        accordProfile: ["Wild Raspberry", "Crushed Currant", "Pink Zest"],
        mood: "Spontaneous, vivid, unapologetic",
        colorHex: "#FF6B1A",
        textColorHex: "#111111",
        mistTintHex: "#FF9F6E",
      },
      {
        id: "amber-luxe",
        vialNumber: "02",
        name: "Amber Luxe",
        vibeLabel: "Bold",
        description:
          "Molten golden amber and velvet spiced resin engineered to command attention after sundown.",
        accordProfile: ["Golden Amber", "Spiced Resin", "Velvet Woods"],
        mood: "Fearless, warm, high-contrast",
        colorHex: "#7026F5",
        textColorHex: "#FFFDF5",
        mistTintHex: "#CFA8FF",
      },
      {
        id: "nomad",
        vialNumber: "03",
        name: "Nomad",
        vibeLabel: "Explorer",
        description:
          "Bright crushed citrus peel and brisk coastal ocean air for clean, unstoppable movement.",
        accordProfile: ["Crushed Lemon", "Sea Salt", "Green Basil"],
        mood: "Free-spirited, kinetic, breezy",
        colorHex: "#A3E635",
        textColorHex: "#111111",
        mistTintHex: "#D7FF43",
      },
      {
        id: "nightrider",
        vialNumber: "04",
        name: "Nightrider",
        vibeLabel: "Magnetic",
        description:
          "Black peppercorn spark layered over dark smoked amber and nocturnal spiced woods.",
        accordProfile: ["Black Pepper", "Dark Amber", "Smoked Wood"],
        mood: "Intense, midnight-city electricity",
        colorHex: "#4C1D95",
        textColorHex: "#FFFDF5",
        mistTintHex: "#B98EFF",
      },
    ],
  },
];

export function getCustomEditionById(id: string): CustomKitEdition | undefined {
  return CUSTOM_KIT_EDITIONS.find((e) => e.id === id);
}

export function getScentFromEdition(
  edition: CustomKitEdition,
  scentId: string
): CustomScentOption {
  return edition.scents.find((s) => s.id === scentId) ?? edition.scents[0];
}

export function makeCustomCartItemKey(selection: CustomKitSelection): string {
  return `${selection.editionId}::${selection.sideAScentId}+${selection.sideBScentId}`;
}

export function getCartItemKey(item: CartItem): string {
  if (item.cartItemKey) return item.cartItemKey;
  if (item.customSelection) return makeCustomCartItemKey(item.customSelection);
  return item.productId;
}

export function buildCustomKitProduct(
  edition: CustomKitEdition,
  selection?: CustomKitSelection
): Product {
  const scentA = selection
    ? getScentFromEdition(edition, selection.sideAScentId)
    : getScentFromEdition(edition, edition.defaultSideAId);
  const scentB = selection
    ? getScentFromEdition(edition, selection.sideBScentId)
    : getScentFromEdition(edition, edition.defaultSideBId);

  return {
    id: edition.id,
    indexLabel: edition.indexLabel,
    slug: edition.slug,
    name: `${edition.name} — CUSTOM MIXING KIT`,
    collection: "custom",
    fragranceFamily: "Custom Blend",
    pairingLabel: selection
      ? `${scentA.name} + ${scentB.name}`
      : `Includes: ${edition.scents.map((s) => s.name).join(" · ")}`,
    price: edition.price,
    volumeLabel: edition.volumeLabel,
    popularityRank: 1,
    shortTagline: edition.tagline,
    cardCaption: "MIX BOTH SIDES YOUR WAY.",
    personalityTraits: [scentA.vibeLabel, scentB.vibeLabel],
    personalityDescription: edition.description,
    packagingSummary: edition.packagingSummary,
    imagePath: edition.heroImagePath,
    scenicImagePath: edition.galleryImages[1]?.src ?? edition.heroImagePath,
    cardImagePath: edition.heroImagePath,
    cardBgHex: edition.primaryColorHex,
    cardGradientCss: edition.cardGradientCss,
    logoColor: edition.logoColor,
    boxColors: {
      primary: edition.primaryColorHex,
      secondary: edition.secondaryColorHex,
      splash: edition.accentColorHex,
    },
    sideA: {
      id: "A",
      name: scentA.name,
      vibeLabel: scentA.vibeLabel,
      description: scentA.description,
      accordProfile: scentA.accordProfile,
      mood: scentA.mood,
      colorHex: edition.primaryColorHex,
      textColorHex: edition.id === "custom-wild-card" ? "#111111" : "#111111",
      mistTintHex: scentA.mistTintHex,
    },
    sideB: {
      id: "B",
      name: scentB.name,
      vibeLabel: scentB.vibeLabel,
      description: scentB.description,
      accordProfile: scentB.accordProfile,
      mood: scentB.mood,
      colorHex: edition.secondaryColorHex,
      textColorHex: "#FFFDF5",
      mistTintHex: scentB.mistTintHex,
    },
    specifications: {
      volume: "20 ml bottle + 4 fragrance dropper vials",
      architecture: "Refillable 20 ml custom bottle + detachable fine-mist atomizer",
      dimensions: "Collector Kit Box + Pocket-sized bottle (128 mm × 28 mm)",
      refillability: "Mix & refill directly using the 4 numbered glass droppers",
      travelSafe: "Leak-resistant screw neck & protective cap",
    },
  };
}

export function resolveCartProduct(item: CartItem): Product | undefined {
  const customEdition = getCustomEditionById(item.productId as CustomEditionId);
  if (customEdition) {
    return buildCustomKitProduct(customEdition, item.customSelection);
  }
  return getProductById(item.productId);
}
