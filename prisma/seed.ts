import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash("admin123", 12);

  await prisma.user.upsert({
    where: { email: "admin@surfica.com" },
    update: {},
    create: {
      email: "admin@surfica.com",
      name: "Admin",
      password: hashedPassword,
    },
  });

  // Seed sample products
  const products = [
    {
      productCode: "5127",
      designNumber: "5127",
      productName: "LATTE WOOD VA",
      finish: "VA",
      thickness: "0.8mm",
      size: "8x4",
      hsCode: "48239090",
      sqmPerSheet: 2.976,
      weightPerSheet: 3.2,
      category: "Wood Series",
    },
    {
      productCode: "5183",
      designNumber: "5183",
      productName: "DESERT LIGHT VA",
      finish: "VA",
      thickness: "0.8mm",
      size: "8x4",
      hsCode: "48239090",
      sqmPerSheet: 2.976,
      weightPerSheet: 3.2,
      category: "Stone Series",
    },
    {
      productCode: "5179",
      designNumber: "5179",
      productName: "SYRCO LIGHT VNR",
      finish: "VNR",
      thickness: "0.8mm",
      size: "8x4",
      hsCode: "48239090",
      sqmPerSheet: 2.976,
      weightPerSheet: 3.2,
      category: "Veneer Series",
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { productCode: product.productCode },
      update: {},
      create: product,
    });
  }

  // Seed sample customer
  await prisma.customer.upsert({
    where: { id: "sample-customer-1" },
    update: {},
    create: {
      id: "sample-customer-1",
      companyName: "Al Rashed Trading Co.",
      contactPerson: "Ahmed Al Rashed",
      email: "ahmed@alrashed.ae",
      phone: "+971-50-1234567",
      country: "UAE",
      address: "Dubai, UAE",
      paymentTerms: "30% Advance, 70% Against BL",
      incotermPref: "CIF",
      currency: "USD",
    },
  });

  console.log("✓ Seed completed");
  console.log("✓ Admin login: admin@surfica.com / admin123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
