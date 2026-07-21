export type Product = {
  slug: string;
  name: string;
  description: string;
  sensory: string; // adjective string shown under the name
  notes: string[]; // exactly 3 tasting notes
  ingredients: string[]; // 2-3 "ingredient as character" lines
  priceCents: number; // EUR cents; the only place prices exist
  image: string; // path under /public
};

export const products: Product[] = [
  {
    slug: "almendra-y-miel",
    name: "Almendra y Miel",
    description:
      "Almendra marcona molida a la piedra y miel de azahar de la Subbética. Crujiente por fuera, tierna por dentro: la galleta con la que empezó todo.",
    sensory: "Mantequilla dorada, corazón tierno, un final de miel de azahar.",
    notes: ["Miel de azahar", "Almendra marcona", "Canela"],
    ingredients: [
      "Almendra marcona — molida a la piedra, da el corazón tierno",
      "Miel de azahar de la Subbética — el dulzor que no empalaga",
    ],
    priceCents: 1400,
    image: "/galletas/almendra-y-miel.svg",
  },
  {
    slug: "chocolate-70",
    name: "Chocolate 70%",
    description:
      "Chocolate negro de origen único al 70%, sal en escamas y masa reposada 24 horas. Intensa, profunda y nada dulzona.",
    sensory: "Intensa, profunda, con sal en escamas y nada de estridencia.",
    notes: ["Cacao de origen único", "Sal en escamas", "Masa reposada"],
    ingredients: [
      "Chocolate 70% de origen único — fundido lento, nunca quemado",
      "Sal en escamas — despierta el cacao en el último bocado",
    ],
    priceCents: 1500,
    image: "/galletas/chocolate-70.svg",
  },
  {
    slug: "naranja-confitada",
    name: "Naranja Confitada",
    description:
      "Naranja confitada en casa a fuego lento, ralladura fresca y un toque de canela. El sabor del sur en cada bocado.",
    sensory: "Cítrica y luminosa, confitada a fuego lento.",
    notes: ["Naranja confitada", "Ralladura fresca", "Canela suave"],
    ingredients: [
      "Naranja de la vega — confitada en casa durante seis horas",
      "Canela de Ceilán — un susurro, no un grito",
    ],
    priceCents: 1450,
    image: "/galletas/naranja-confitada.svg",
  },
  {
    slug: "limon-y-romero",
    name: "Limón y Romero",
    description:
      "Limón de la huerta y romero recién cortado. Fresca, herbácea y sorprendente: nuestra galleta más atrevida.",
    sensory: "Fresca, herbácea, inesperada.",
    notes: ["Limón de la huerta", "Romero recién cortado", "Aceite de oliva"],
    ingredients: [
      "Limón de la huerta — ralladura del día",
      "Romero — cortado la misma mañana del horneado",
    ],
    priceCents: 1350,
    image: "/galletas/limon-y-romero.svg",
  },
  {
    slug: "pistacho",
    name: "Pistacho",
    description:
      "Pistacho tostado y molido en el obrador, con un corazón de crema de pistacho puro. La favorita de quienes ya lo han probado todo.",
    sensory: "Tostado, cremoso, verde profundo.",
    notes: ["Pistacho tostado", "Crema pura", "Flor de sal"],
    ingredients: [
      "Pistacho — tostado y molido en el obrador",
      "Crema de pistacho pura — sin aceites añadidos",
    ],
    priceCents: 1650,
    image: "/galletas/pistacho.svg",
  },
  {
    slug: "vainilla-de-madagascar",
    name: "Vainilla de Madagascar",
    description:
      "Vaina de vainilla bourbon infusionada en mantequilla fresca. Sencilla en apariencia, inolvidable en el paladar.",
    sensory: "Sencilla en apariencia, inolvidable en el paladar.",
    notes: ["Vainilla bourbon", "Mantequilla fresca", "Azúcar mascabado"],
    ingredients: [
      "Vaina de vainilla bourbon — infusionada 24 horas en mantequilla",
      "Mantequilla fresca — de lechería, no de fábrica",
    ],
    priceCents: 1400,
    image: "/galletas/vainilla-de-madagascar.svg",
  },
];

// Shared craft facts shown on every product page
export const FICHA = [
  { label: "Reposo de la masa", value: "24 horas" },
  { label: "Horneado", value: "En lotes de 40" },
  { label: "Ingredientes", value: "7, nada más" },
] as const;

// Build-your-own box: size and fixed price (above every single box, on purpose)
export const ESTUCHE_SIZE = 12;
export const ESTUCHE_PRICE_CENTS = 1750;
