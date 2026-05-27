import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
try {
  const user = await prisma.user.findFirst();
  console.log("User:", user?.id, user?.email);
  const po = await prisma.purchaseOrder.findFirst();
  console.log("Existing PO:", po?.id, po?.poNumber);
  const newPO = await prisma.purchaseOrder.create({
    data: {
      poNumber: "PO-TEST-001",
      title: "Direct Test",
      vendorName: "Test Co",
      createdById: user.id,
    },
  });
  console.log("Created PO:", newPO.id, newPO.poNumber);
} catch (e) {
  console.error("Error:", e.message, e.meta ? JSON.stringify(e.meta) : "");
} finally {
  await prisma.$disconnect();
}
