import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

try {
  const user = await prisma.user.findFirst();
  console.log("User:", user.email);

  const body = { title: "PO Test", vendorName: "Vendor X" };
  const { poNumber: manualPoNumber, title, description, vendorName, vendorEmail, vendorPhone, vendorAddress, shipToAddress, billToAddress, paymentTerms, shippingMethod, expectedDelivery, taxRate, discountRate, notes, internalNotes, budgetCode, lineItems } = body;

  if (!title || !vendorName) {
    console.log("Validation failed");
    process.exit(1);
  }

  let poNumber = manualPoNumber;
  if (!poNumber) {
    const lastPO = await prisma.purchaseOrder.findFirst({ orderBy: { createdAt: "desc" } });
    const nextNum = lastPO ? parseInt(lastPO.poNumber.split("-")?.[1]) + 1 : 1;
    poNumber = "PO-" + String(nextNum).padStart(5, "0");
  }

  console.log("poNumber:", poNumber);

  const items = (lineItems || []).map((item) => ({
    description: item.description,
    quantity: Number(item.quantity) || 1,
    unitPrice: Number(item.unitPrice) || 0,
    total: (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0),
  }));

  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const discountAmount = Math.round(subtotal * ((taxRate || 0) / 100) * 100) / 100;
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = Math.round(taxableAmount * ((taxRate || 0) / 100) * 100) / 100;
  const total = Math.round((taxableAmount + taxAmount) * 100) / 100;
  const balance = total;
  const totals = { taxAmount, discountAmount, total, balance };

  console.log("totals:", totals);
  console.log("Creating PO...");
  console.log("data:", JSON.stringify({
    poNumber, title, description, vendorName, vendorEmail, vendorPhone, vendorAddress,
    shipToAddress, billToAddress, paymentTerms, shippingMethod,
    expectedDelivery: expectedDelivery ? new Date(expectedDelivery) : null,
    taxRate: taxRate || 0, discountRate: discountRate || 0,
    subtotal, ...totals, notes, internalNotes, budgetCode,
    createdById: user.id,
    lineItems: { create: items },
  }, null, 2));

  const po = await prisma.purchaseOrder.create({
    data: {
      poNumber, title, description, vendorName, vendorEmail, vendorPhone, vendorAddress,
      shipToAddress, billToAddress, paymentTerms, shippingMethod,
      expectedDelivery: expectedDelivery ? new Date(expectedDelivery) : null,
      taxRate: taxRate || 0, discountRate: discountRate || 0,
      subtotal, ...totals, notes, internalNotes, budgetCode,
      createdById: user.id,
      lineItems: { create: items },
    },
  });

  console.log("Created PO:", po.id, po.poNumber);
} catch (e) {
  console.error("Error:", e.message);
  if (e.meta) console.error("Meta:", JSON.stringify(e.meta));
} finally {
  await prisma.$disconnect();
}
