export type Product = {
  slug: string;
  name: string;
  description: string;
  priceCents: number; // EUR cents; the only place prices exist
  image: string; // path under /public
};

export const products: Product[] = [
  {
    slug: "almendra-y-miel",
    name: "Almendra y Miel",
    description:
      "Almendra marcona molida a la piedra y miel de azahar de la Subbética. Crujiente por fuera, tierna por dentro: la galleta con la que empezó todo.",
    priceCents: 1400,
    image: "/galletas/almendra-y-miel.svg",
  },
  {
    slug: "chocolate-70",
    name: "Chocolate 70%",
    description:
      "Chocolate negro de origen único al 70%, sal en escamas y masa reposada 24 horas. Intensa, profunda y nada dulzona.",
    priceCents: 1500,
    image: "/galletas/chocolate-70.svg",
  },
  {
    slug: "naranja-confitada",
    name: "Naranja Confitada",
    description:
      "Naranja confitada en casa a fuego lento, ralladura fresca y un toque de canela. El sabor del sur en cada bocado.",
    priceCents: 1450,
    image: "/galletas/naranja-confitada.svg",
  },
  {
    slug: "limon-y-romero",
    name: "Limón y Romero",
    description:
      "Limón de la huerta y romero recién cortado. Fresca, herbácea y sorprendente: nuestra galleta más atrevida.",
    priceCents: 1350,
    image: "/galletas/limon-y-romero.svg",
  },
  {
    slug: "pistacho",
    name: "Pistacho",
    description:
      "Pistacho tostado y molido en el obrador, con un corazón de crema de pistacho puro. La favorita de quienes ya lo han probado todo.",
    priceCents: 1650,
    image: "/galletas/pistacho.svg",
  },
  {
    slug: "vainilla-de-madagascar",
    name: "Vainilla de Madagascar",
    description:
      "Vaina de vainilla bourbon infusionada en mantequilla fresca. Sencilla en apariencia, inolvidable en el paladar.",
    priceCents: 1400,
    image: "/galletas/vainilla-de-madagascar.svg",
  },
];
