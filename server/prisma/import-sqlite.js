const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const { PrismaClient } = require("@prisma/client");

const sqlitePath = path.join(__dirname, "dev.db");
const { applyLemaSchema } = require("../src/neon-schema");

applyLemaSchema();

const prisma = new PrismaClient();

function rows(db, sql) {
  return db.prepare(sql).all();
}

async function resetSeq(table) {
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 1))`
  );
}

async function main() {
  if (!fs.existsSync(sqlitePath)) {
    console.log("No hay SQLite previo para importar");
    return;
  }

  const users = await prisma.user.count();
  if (users > 0) {
    console.log("Postgres ya tiene datos; no se importa SQLite");
    return;
  }

  const db = new DatabaseSync(sqlitePath, { readOnly: true });
  const sqliteUsers = rows(db, "SELECT * FROM User");
  const products = rows(db, "SELECT * FROM Product");
  const supplies = rows(db, "SELECT * FROM Supply");
  const sales = rows(db, "SELECT * FROM Sale");
  const orders = rows(db, 'SELECT * FROM "Order"');
  const quotes = rows(db, "SELECT * FROM Quote");
  const settings = rows(db, "SELECT * FROM Setting");

  for (const u of sqliteUsers) {
    await prisma.user.create({
      data: {
        id: Number(u.id),
        email: u.email,
        name: u.name,
        passwordHash: u.passwordHash,
        role: u.role,
      },
    });
  }
  for (const p of products) {
    await prisma.product.create({
      data: {
        id: Number(p.id),
        name: p.name,
        description: p.description || "",
        price: Number(p.price) || 0,
        category: p.category || "disenos",
        imageHint: p.imageHint || "",
        imageUrl: p.imageUrl || "",
        stock: Number(p.stock) || 0,
        sortOrder: Number(p.sortOrder) || 0,
        active: Number(p.active) ? 1 : 0,
      },
    });
  }
  for (const s of supplies) {
    await prisma.supply.create({
      data: {
        id: Number(s.id),
        name: s.name,
        unit: s.unit,
        stockQty: Number(s.stockQty) || 0,
        usedQty: Number(s.usedQty) || 0,
      },
    });
  }
  for (const s of sales) {
    await prisma.sale.create({
      data: {
        id: Number(s.id),
        clientName: s.clientName,
        saleDate: s.saleDate,
        total: Number(s.total) || 0,
        adelantado: Number(s.adelantado) || 0,
        cancelado: Number(s.cancelado) || 0,
        notes: s.notes || "",
        itemsJson: s.itemsJson || "[]",
      },
    });
  }
  for (const o of orders) {
    await prisma.order.create({
      data: {
        id: Number(o.id),
        clientName: o.clientName,
        orderDate: o.orderDate,
        status: o.status || "abierto",
        total: Number(o.total) || 0,
        notes: o.notes || "",
        itemsJson: o.itemsJson || "[]",
      },
    });
  }
  for (const q of quotes) {
    await prisma.quote.create({
      data: {
        id: Number(q.id),
        clientName: q.clientName,
        clientEmail: q.clientEmail || "",
        clientPhone: q.clientPhone || "",
        quoteDate: q.quoteDate,
        total: Number(q.total) || 0,
        notes: q.notes || "",
        itemsJson: q.itemsJson || "[]",
        orderId: q.orderId == null ? null : Number(q.orderId),
        publicToken: q.publicToken || null,
        source: q.source || "panel",
        paymentStatus: q.paymentStatus || "unpaid",
        mpPreferenceId: q.mpPreferenceId || "",
        mpPaymentId: q.mpPaymentId || "",
        mpInitPoint: q.mpInitPoint || "",
      },
    });
  }
  for (const s of settings) {
    await prisma.setting.upsert({
      where: { k: s.k },
      create: { k: s.k, v: String(s.v ?? "") },
      update: { v: String(s.v ?? "") },
    });
  }

  for (const table of ["User", "Product", "Supply", "Sale", "Order", "Quote"]) {
    await resetSeq(table);
  }

  console.log(
    `Importé SQLite → Postgres: ${sqliteUsers.length} usuarios, ${products.length} productos, ${settings.length} ajustes`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
