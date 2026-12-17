const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const { applyLemaSchema } = require("../src/neon-schema");
const { DEFAULT_CATEGORIES, serializeCategories } = require("../src/categories");

applyLemaSchema();

const prisma = new PrismaClient();

const defaultSettings = {
  storeName: "Lema Sport",
  tagline: "Indumentaria y personalización deportiva",
  phone: "+54 9 11 5555-0101",
  email: "contacto@lemasport.com",
  address: "Av. del Deporte 1230, Buenos Aires",
  hours: "Lun a Sáb 9:00 – 19:00",
  instagram: "https://instagram.com/lemasport",
  facebook: "https://facebook.com/lemasport",
  whatsapp: "https://wa.me/5491155550101",
  tiktok: "https://www.tiktok.com/@lemasport",
  footer_brand: "Lema Sport",
  footer_left: "Av. del Deporte 1230, Buenos Aires",
  footer_right: "+54 9 11 5555-0101 · contacto@lemasport.com",
  logo_url: "",
  hero_url: "",
  hero_slides: "[]",
  hero_interval_seconds: "10",
  hero_kicker: "Envíos gratis a todo el país",
  hero_line1: "Entrená",
  hero_line2: "Ganá",
  hero_line3: "Superá tus límites",
  planilla_url: "",
  talles_url: "",
  footer_care: [
    "En LEMA SPORTS queremos que disfrutes de tu indumentaria por mucho más tiempo. Para conservar la calidad de los tejidos, la intensidad de los colores y el buen estado de los estampados, escudos y apliques termotransferibles, te recomendamos seguir estos consejos.",
    "Lavado",
    "Lavá las prendas a mano o en lavarropas con un programa delicado, utilizando agua fría o a una temperatura máxima de 30 °C.",
    "Colocá las prendas del revés antes de lavarlas para proteger los estampados y apliques.",
    "Utilizá jabón neutro o detergente suave. Evitá el uso de lavandina, blanqueadores y productos abrasivos.",
    "No retuerzas ni estrujes las prendas para eliminar el exceso de agua.",
    "Evitá dejarlas en remojo durante períodos prolongados.",
    "Secado",
    "Dejá secar las prendas de manera natural, preferentemente del revés, a la sombra y en un ambiente ventilado.",
    "Evitá la exposición prolongada al sol para preservar la intensidad de los colores.",
    "No utilices secadora, ya que las altas temperaturas pueden deteriorar los tejidos, escudos y estampados.",
    "Planchado",
    "Recomendamos evitar el planchado de las prendas deportivas de poliéster.",
    "Si fuera necesario, realizalo del revés y a temperatura mínima.",
    "Nunca apliques calor directamente sobre escudos, vinilos, estampas o apliques termotransferibles.",
    "Cuidados adicionales",
    "Evitá el contacto con superficies rugosas, abrojos, cierres metálicos y elementos que puedan dañar o enganchar la tela.",
    "No guardes las prendas húmedas ni transpiradas.",
    "Respetá las indicaciones de cuidado específicas de cada producto.",
    "Un buen cuidado prolonga la vida útil de tu indumentaria y conserva su calidad, comodidad y apariencia original.",
    "LEMA SPORTS | Calidad que te acompaña en cada desafío.",
  ].join("\n"),
  club_logos: "[]",
  clients: JSON.stringify([
    { id: "c1", name: "Brujas Voley", place: "Posadas, Misiones", image_url: "" },
    { id: "c2", name: "Club de Amigos", place: "Posadas, Misiones", image_url: "" },
    { id: "c3", name: "Club Atlético", place: "Posadas, Misiones", image_url: "" },
    { id: "c4", name: "Real Zafra", place: "Sáenz Peña, Chaco", image_url: "" },
  ]),
  categories: serializeCategories(DEFAULT_CATEGORIES),
};

const products = [
  { name: "Camiseta training Dry-Fit", description: "Tela respirable, corte atlético. Ideal para entrenamientos.", price: 28900, category: "disenos", imageHint: "jersey", stock: 42 },
  { name: "Short de juego pro", description: "Calce holgado, bolsillos laterales y elástico con cordón.", price: 19800, category: "disenos", imageHint: "shorts", stock: 36 },
  { name: "Buzo térmico Lema", description: "Interior cepillado, cuello alto. Temporada otoño-invierno.", price: 45400, category: "disenos", imageHint: "hoodie", stock: 18 },
  { name: "Medias de fútbol antideslizantes", description: "Pack x2 pares. Agarre en planta y media caña.", price: 8900, category: "disenos", imageHint: "socks", stock: 80 },
  { name: "Botines césped sintético", description: "Suela FG/AG, capellada sintética reforzada.", price: 79900, category: "disenos", imageHint: "boots", stock: 12 },
  { name: "Mochila deportiva 30L", description: "Compartimento para calzado y bolsillo para hidratación.", price: 32600, category: "disenos", imageHint: "bag", stock: 22 },
  { name: "Campera rompeviento", description: "Liviana, plegable, con capucha. Resistente a llovizna.", price: 51200, category: "algodon", imageHint: "jacket", stock: 14 },
  { name: "Gorra visera curva", description: "Bordado Lema Sport. Ajuste posterior.", price: 12400, category: "algodon", imageHint: "cap", stock: 40 },
  { name: "Canilleras slim", description: "Perfil bajo con strap elástico. Talles S/M/L.", price: 15600, category: "algodon", imageHint: "pads", stock: 28 },
  { name: "Bolso de viaje club", description: "60 litros, correas reforzadas y bolsillo húmedo.", price: 38900, category: "algodon", imageHint: "duffel", stock: 9 },
  { name: "Estampado dorsal + número", description: "Vinilo textil de alta durabilidad. Incluye nombre y número.", price: 6500, category: "gorras", imageHint: "print", stock: 999 },
  { name: "Personalización de equipo", description: "Diseño de juego completo para planteles. Consultar mínimo.", price: 0, category: "gorras", imageHint: "team", stock: 999 },
  { name: "Pelota profesional N°5", description: "Cosida a máquina, cámara butilo. Entrenamiento y partido.", price: 27400, category: "gorras", imageHint: "ball", stock: 16 },
  { name: "Tobillera de neoprene", description: "Soporte lateral, talle único ajustable.", price: 9800, category: "gorras", imageHint: "brace", stock: 25 },
];

async function main() {
  const users = await prisma.user.count();
  if (users === 0) {
    await prisma.user.create({
      data: {
        email: "admin@lemasport.com",
        name: "Administrador",
        passwordHash: bcrypt.hashSync("admin123", 10),
        role: "admin",
      },
    });
    console.log("Usuario admin creado: admin@lemasport.com / admin123");
  }

  const productCount = await prisma.product.count();
  if (productCount === 0) {
    for (const [i, p] of products.entries()) {
      await prisma.product.create({
        data: { ...p, sortOrder: i, active: 1, imageUrl: "" },
      });
    }
    console.log(`Se cargaron ${products.length} productos de ejemplo`);
  }

  const supplyCount = await prisma.supply.count();
  if (supplyCount === 0) {
    await prisma.supply.createMany({
      data: [
        { name: "Tela dry-fit negra", unit: "metro", stockQty: 80, usedQty: 12.5 },
        { name: "Tela dry-fit verde lima", unit: "metro", stockQty: 45, usedQty: 6 },
        { name: "Hilo poliéster 40/2", unit: "kilo", stockQty: 8, usedQty: 1.2 },
        { name: "Vinilo textil de corte", unit: "metro", stockQty: 30, usedQty: 4.75 },
        { name: "Goma eva para canilleras", unit: "kilo", stockQty: 12, usedQty: 2 },
      ],
    });
  }

  for (const [k, v] of Object.entries(defaultSettings)) {
    await prisma.setting.upsert({
      where: { k },
      create: { k, v: String(v) },
      update: {},
    });
  }

  console.log("Seed OK");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
