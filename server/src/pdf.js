const PDFDocument = require("pdfkit");

function money(n) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(Number(n) || 0);
}

function buildQuotePdf(res, quote, settings) {
  const doc = new PDFDocument({ size: "A4", margin: 48 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="presupuesto-lema-sport-${quote.id}.pdf"`);
  doc.pipe(res);

  const lime = "#7AA800";
  const black = "#111111";

  doc.rect(0, 0, 595, 90).fill("#111111");
  doc.fillColor("#A1FD03").fontSize(22).text(settings.storeName || "Lema Sport", 48, 28);
  doc.fillColor("#ffffff").fontSize(11).text("Presupuesto comercial", 48, 56);

  doc.fillColor(black).fontSize(10);
  let y = 110;
  doc.text(settings.address || "", 48, y);
  doc.text(`Tel: ${settings.phone || ""}`, 48, y + 14);
  doc.text(`Email: ${settings.email || ""}`, 48, y + 28);
  doc.text(`Web / redes: ${settings.instagram || ""}`, 48, y + 42);

  y = 180;
  doc.fontSize(12).fillColor(lime).text("Datos del cliente", 48, y);
  doc.fillColor(black).fontSize(11);
  doc.text(`Cliente: ${quote.client_name}`, 48, y + 18);
  doc.text(`Fecha: ${quote.quote_date}`, 48, y + 34);
  doc.text(`N° presupuesto: LS-${String(quote.id).padStart(4, "0")}`, 320, y + 18);
  const payLabel =
    quote.payment_status === "approved"
      ? "Pagado (Mercado Pago)"
      : quote.payment_status === "pending"
        ? "Pago pendiente"
        : quote.payment_status === "rejected"
          ? "Pago rechazado"
          : "Sin pagar";
  doc.text(`Pago: ${payLabel}`, 320, y + 34);

  y = 250;
  doc.rect(48, y, 500, 22).fill("#111111");
  doc.fillColor("#A1FD03").fontSize(10);
  doc.text("Artículo", 56, y + 6);
  doc.text("Cant.", 320, y + 6);
  doc.text("P. unit.", 380, y + 6);
  doc.text("Subtotal", 470, y + 6);

  y += 28;
  const items = quote.items_json || [];
  doc.fillColor(black).fontSize(10);
  items.forEach((item, i) => {
    if (y > 700) {
      doc.addPage();
      y = 60;
    }
    if (i % 2 === 0) doc.rect(48, y - 4, 500, 20).fill("#f3f3f3");
    doc.fillColor(black);
    const sub = (Number(item.qty) || 0) * (Number(item.price) || 0);
    doc.text(item.name || "", 56, y, { width: 250 });
    doc.text(String(item.qty || 0), 320, y);
    doc.text(money(item.price), 380, y);
    doc.text(money(sub), 470, y);
    y += 20;
  });

  y += 16;
  doc.moveTo(48, y).lineTo(548, y).strokeColor("#A1FD03").lineWidth(2).stroke();
  y += 14;
  doc.fontSize(14).fillColor(black).text(`Total: ${money(quote.total)}`, 360, y);

  if (quote.notes) {
    y += 36;
    doc.fontSize(10).fillColor("#444444").text("Notas: " + quote.notes, 48, y, { width: 500 });
  }

  doc.fontSize(9).fillColor("#666666").text(
    "Presupuesto válido por 15 días. Los valores pueden variar según stock y personalización.",
    48,
    760,
    { width: 500 }
  );

  doc.end();
}

module.exports = { buildQuotePdf, money };
