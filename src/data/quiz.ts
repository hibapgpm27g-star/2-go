import { PRODUCTS } from "./products";
import { Product } from "../types";

export interface QuizOption {
  id: string;
  title: string;
  subtitle: string;
  accentColor: string;
  iconType: "coast" | "neon" | "alpine" | "rooftop" | "bolt" | "moon" | "compass" | "sun" | "citrus" | "vanilla" | "wood" | "berry" | "wave" | "spark" | "contrast" | "cloud";
  scores: Record<string, number>;
}

export interface QuizQuestion {
  id: string;
  numberLabel: string;
  prompt: string;
  options: QuizOption[];
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "q1",
    numberLabel: "QUESTION 01 / 04",
    prompt: "PICK YOUR DREAM ESCAPE",
    options: [
      {
        id: "q1-coast",
        title: "SUN-DRENCHED COASTLINE",
        subtitle: "Salt air, warm sand and golden waves.",
        accentColor: "#FFE100",
        iconType: "coast",
        scores: { escape: 4, nomad: 4, horizon: 2, daydream: 1 },
      },
      {
        id: "q1-neon",
        title: "NEON TOKYO MIDNIGHT",
        subtitle: "Electric lights, rooftop music and energy.",
        accentColor: "#F72585",
        iconType: "neon",
        scores: { "wild-card": 4, nightrider: 4, "off-grid": 1 },
      },
      {
        id: "q1-alpine",
        title: "HIGH-ALTITUDE ALPINE PEAK",
        subtitle: "Crisp pine air and endless horizons.",
        accentColor: "#A8E8ED",
        iconType: "alpine",
        scores: { trailblazer: 4, "off-grid": 3, horizon: 3, nomad: 1 },
      },
      {
        id: "q1-rooftop",
        title: "PASTEL SUNSET ROOFTOP",
        subtitle: "Pink skies, soft music and an easy evening.",
        accentColor: "#F6CADB",
        iconType: "rooftop",
        scores: { daydream: 4, escape: 2, "wild-card": 2, horizon: 1 },
      },
    ],
  },
  {
    id: "q2",
    numberLabel: "QUESTION 02 / 04",
    prompt: "WHAT ENERGY DO YOU BRING INTO A ROOM?",
    options: [
      {
        id: "q2-bright",
        title: "BRIGHT & SPONTANEOUS",
        subtitle: "Full of energy, quick to spark the vibe.",
        accentColor: "#D7FF43",
        iconType: "bolt",
        scores: { escape: 3, "wild-card": 4, nomad: 2 },
      },
      {
        id: "q2-calm",
        title: "CALM, MYSTERIOUS & OBSERVANT",
        subtitle: "Quietly magnetic with an edge nobody expects.",
        accentColor: "#7026F5",
        iconType: "moon",
        scores: { "off-grid": 4, nightrider: 3, trailblazer: 2 },
      },
      {
        id: "q2-bold",
        title: "CONFIDENT, BOLD & ADVENTUROUS",
        subtitle: "First to say yes to the detour.",
        accentColor: "#FF6B1A",
        iconType: "compass",
        scores: { nomad: 3, trailblazer: 4, nightrider: 3, "wild-card": 1 },
      },
      {
        id: "q2-warm",
        title: "WARM, RELAXED & CHARMING",
        subtitle: "Easygoing comfort that draws people close.",
        accentColor: "#F6CADB",
        iconType: "sun",
        scores: { daydream: 4, horizon: 4, escape: 2 },
      },
    ],
  },
  {
    id: "q3",
    numberLabel: "QUESTION 03 / 04",
    prompt: "CHOOSE YOUR PERFECT SCENT MEMORY",
    options: [
      {
        id: "q3-citrus",
        title: "FRESH CITRUS & OCEAN AIR",
        subtitle: "Crushed zest, cool spray and sunlit mornings.",
        accentColor: "#A8E8ED",
        iconType: "citrus",
        scores: { escape: 4, nomad: 4, horizon: 3 },
      },
      {
        id: "q3-vanilla",
        title: "WARM VANILLA & SOFT FLORALS",
        subtitle: "Airy petals, whipped creaminess and pastel dusk.",
        accentColor: "#F6CADB",
        iconType: "vanilla",
        scores: { daydream: 5, escape: 1, "wild-card": 1 },
      },
      {
        id: "q3-woody",
        title: "WOODY FORESTS & SMOKY EVENINGS",
        subtitle: "Cedar trails, sandalwood calm and hearth smoke.",
        accentColor: "#D7FF43",
        iconType: "wood",
        scores: { "off-grid": 4, trailblazer: 5, horizon: 2 },
      },
      {
        id: "q3-berry",
        title: "BERRIES, SPICES & UNEXPECTED TWISTS",
        subtitle: "Electric fruit, cracked pepper and glowing amber.",
        accentColor: "#FF6B1A",
        iconType: "berry",
        scores: { "wild-card": 4, nightrider: 5 },
      },
    ],
  },
  {
    id: "q4",
    numberLabel: "QUESTION 04 / 04",
    prompt: "HOW DO YOU WANT YOUR TWO SIDES TO FEEL?",
    options: [
      {
        id: "q4-fresh-warm",
        title: "ONE FRESH & ONE WARM",
        subtitle: "Daytime clarity that melts into golden evening ease.",
        accentColor: "#FFE100",
        iconType: "wave",
        scores: { escape: 4, horizon: 4, trailblazer: 2 },
      },
      {
        id: "q4-playful-myst",
        title: "ONE PLAYFUL & ONE MYSTERIOUS",
        subtitle: "Bright curiosity up front, intriguing depth underneath.",
        accentColor: "#7026F5",
        iconType: "spark",
        scores: { "wild-card": 4, "off-grid": 4, nightrider: 2 },
      },
      {
        id: "q4-soft-bold",
        title: "ONE SOFT & ONE BOLD",
        subtitle: "Switch from effortless approachability to full statement.",
        accentColor: "#F72585",
        iconType: "contrast",
        scores: { daydream: 3, nightrider: 4, "wild-card": 2, trailblazer: 2 },
      },
      {
        id: "q4-adv-comfort",
        title: "ONE ADVENTUROUS & ONE COMFORTING",
        subtitle: "Out there all day, grounded and calm by night.",
        accentColor: "#A8E8ED",
        iconType: "cloud",
        scores: { nomad: 4, trailblazer: 3, "off-grid": 3, daydream: 2 },
      },
    ],
  },
];

export interface QuizResultMatch {
  primary: Product;
  runnerUp: Product;
  headline: string;
  explanation: string;
  vibeTraits: string[];
}

export function calculateQuizResult(answers: Record<string, string>): QuizResultMatch {
  const tally: Record<string, number> = {};
  for (const product of PRODUCTS) {
    tally[product.id] = 0;
  }

  const chosenTitles: string[] = [];

  for (const question of QUIZ_QUESTIONS) {
    const selectedId = answers[question.id];
    const opt = question.options.find((o) => o.id === selectedId);
    if (opt) {
      chosenTitles.push(opt.title.toLowerCase());
      for (const [productId, pts] of Object.entries(opt.scores)) {
        tally[productId] = (tally[productId] ?? 0) + pts;
      }
    }
  }

  // Deterministic ranking using score, then popularityRank tiebreaker
  const ranked = [...PRODUCTS].sort((a, b) => {
    const diff = (tally[b.id] ?? 0) - (tally[a.id] ?? 0);
    if (diff !== 0) return diff;
    return a.popularityRank - b.popularityRank;
  });

  const primary = ranked[0];
  const runnerUp = ranked[1];

  const headlineMap: Record<string, string> = {
    escape: "YOUR TWO SIDES: SUN CHASER + SUNSET DRIFTER",
    "wild-card": "YOUR TWO SIDES: ELECTRIC SPARK + VELVET AFTER-HOURS",
    "off-grid": "YOUR TWO SIDES: EARTHY REBEL + QUIET MYSTERY",
    daydream: "YOUR TWO SIDES: PASTEL OPTIMIST + COZY DREAMER",
    nomad: "YOUR TWO SIDES: RESTLESS EXPLORER + COASTAL COOL",
    trailblazer: "YOUR TWO SIDES: SHARP PIONEER + ALPINE GROUNDED",
    nightrider: "YOUR TWO SIDES: MIDNIGHT KINETIC + DEEP MAGNETISM",
    horizon: "YOUR TWO SIDES: CRISP MINIMALIST + WARM VERSATILITY",
  };

  const explanation = `You gravitated toward ${chosenTitles[0] || "new horizons"} and ${
    chosenTitles[2] || "expressive contrasts"
  }, balancing ${primary.sideA.name} (${primary.sideA.vibeLabel.toLowerCase()}) with ${
    primary.sideB.name
  } (${primary.sideB.vibeLabel.toLowerCase()}). ${primary.name} captures both poles in one travel-ready capsule.`;

  return {
    primary,
    runnerUp,
    headline: headlineMap[primary.id] || `YOUR MATCH: ${primary.name}`,
    explanation,
    vibeTraits: [primary.sideA.vibeLabel, primary.sideB.vibeLabel, primary.fragranceFamily],
  };
}
