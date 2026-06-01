import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Starting data migration...");

  // Users
  await prisma.user.upsert({
    where: { email: `admin@surfica.com` },
    update: {},
    create: {
      id: `cmpv9eo4900002opg7twdrq5d`,
      email: `admin@surfica.com`,
      name: `Admin`,
      password: `$2a$12$0YzPUkJY.f/LULF7oHlD2uR1gYsviDV/pCaw0jb8HYy8ATLm4Urui`,
      createdAt: new Date(1780321420952),
      updatedAt: new Date(1780321420952),
    },
  });
  console.log("✓ Users");

  // Customers
  await prisma.customer.upsert({
    where: { id: `cmps6a6tz004gyigugckyj7ki` },
    update: {},
    create: {
      id: `cmps6a6tz004gyigugckyj7ki`,
      companyName: `tp pvt ltd`,
      contactPerson: `Vaidehi`,
      email: `test@gmail.com`,
      phone: `7383244900`,
      country: `United States`,
      address: `Science City Rd, Sola, Ahmedabad California`,
      shippingAddress: `Science City Rd, Sola, Ahmedabad`,
      paymentTerms: `30% Advance, 70% Against BL`,
      incotermPref: `CIF`,
      notes: ``,
      currency: `USD`,
      status: `ACTIVE`,
      createdAt: new Date(1780134774552),
      updatedAt: new Date(1780134774552),
    },
  });
  await prisma.customer.upsert({
    where: { id: `cmps83bs7005hyiguepfuq1xw` },
    update: {},
    create: {
      id: `cmps83bs7005hyiguepfuq1xw`,
      companyName: `New Age PVT LTD`,
      contactPerson: `Naval`,
      email: `test@gmail.com`,
      phone: `7383244900`,
      country: `UK`,
      address: `UK LONDON`,
      shippingAddress: `UK LONDON`,
      paymentTerms: `30% Advance, 70% Against BL`,
      incotermPref: `CIF`,
      notes: ``,
      currency: `GBP`,
      status: `ACTIVE`,
      createdAt: new Date(1780137813607),
      updatedAt: new Date(1780137813607),
    },
  });
  await prisma.customer.upsert({
    where: { id: `sample-customer-1` },
    update: {},
    create: {
      id: `sample-customer-1`,
      companyName: `Al Rashed Trading Co.`,
      contactPerson: `Ahmed Al Rashed`,
      email: `ahmed@alrashed.ae`,
      phone: `+971-50-1234567`,
      country: `UAE`,
      address: `Dubai, UAE`,
      shippingAddress: null,
      paymentTerms: `30% Advance, 70% Against BL`,
      incotermPref: `CIF`,
      notes: null,
      currency: `USD`,
      status: `ACTIVE`,
      createdAt: new Date(1780321420962),
      updatedAt: new Date(1780321420962),
    },
  });
  console.log("✓ Customers");

  // Products
  await prisma.product.upsert({
    where: { id: `cmps65hs4004eyiguf727fwee` },
    update: {},
    create: {
      id: `cmps65hs4004eyiguf727fwee`,
      productCode: `1`,
      designNumber: `5001`,
      productName: `GREEN`,
      finish: `SF`,
      thickness: `1`,
      size: `8x4`,
      hsCode: `123456`,
      sheetDimensions: `2440X1220`,
      sqmPerSheet: 2.98,
      weightPerSheet: 3.45,
      category: `Solid`,
      status: `ACTIVE`,
      createdAt: new Date(1780134555461),
      updatedAt: new Date(1780134555461),
    },
  });
  await prisma.product.upsert({
    where: { id: `cmps68pss004fyiguepzkissp` },
    update: {},
    create: {
      id: `cmps68pss004fyiguepzkissp`,
      productCode: `2`,
      designNumber: `5002`,
      productName: `OAK WOOD`,
      finish: `VA`,
      thickness: `1`,
      size: `8x4`,
      hsCode: `2345`,
      sheetDimensions: `2440X1220`,
      sqmPerSheet: 3.2,
      weightPerSheet: 5.4,
      category: `Wood`,
      status: `ACTIVE`,
      createdAt: new Date(1780134705820),
      updatedAt: new Date(1780134705820),
    },
  });
  await prisma.product.upsert({
    where: { id: `cmpv9eo4f00012opglpy6zm9r` },
    update: {},
    create: {
      id: `cmpv9eo4f00012opglpy6zm9r`,
      productCode: `5127`,
      designNumber: `5127`,
      productName: `LATTE WOOD VA`,
      finish: `VA`,
      thickness: `0.8mm`,
      size: `8x4`,
      hsCode: `48239090`,
      sheetDimensions: null,
      sqmPerSheet: 2.976,
      weightPerSheet: 3.2,
      category: `Wood Series`,
      status: `ACTIVE`,
      createdAt: new Date(1780321420960),
      updatedAt: new Date(1780321420960),
    },
  });
  await prisma.product.upsert({
    where: { id: `cmpv9eo4g00022opg9wcz5tjo` },
    update: {},
    create: {
      id: `cmpv9eo4g00022opg9wcz5tjo`,
      productCode: `5183`,
      designNumber: `5183`,
      productName: `DESERT LIGHT VA`,
      finish: `VA`,
      thickness: `0.8mm`,
      size: `8x4`,
      hsCode: `48239090`,
      sheetDimensions: null,
      sqmPerSheet: 2.976,
      weightPerSheet: 3.2,
      category: `Stone Series`,
      status: `ACTIVE`,
      createdAt: new Date(1780321420961),
      updatedAt: new Date(1780321420961),
    },
  });
  await prisma.product.upsert({
    where: { id: `cmpv9eo4h00032opg6pwzoyju` },
    update: {},
    create: {
      id: `cmpv9eo4h00032opg6pwzoyju`,
      productCode: `5179`,
      designNumber: `5179`,
      productName: `SYRCO LIGHT VNR`,
      finish: `VNR`,
      thickness: `0.8mm`,
      size: `8x4`,
      hsCode: `48239090`,
      sheetDimensions: null,
      sqmPerSheet: 2.976,
      weightPerSheet: 3.2,
      category: `Veneer Series`,
      status: `ACTIVE`,
      createdAt: new Date(1780321420961),
      updatedAt: new Date(1780321420961),
    },
  });
  console.log("✓ Products");

  // Customer Pricing
  await prisma.customerPricing.upsert({
    where: { id: `cmps81krf004oyiguxturawht` },
    update: {},
    create: {
      id: `cmps81krf004oyiguxturawht`,
      customerId: `cmps6a6tz004gyigugckyj7ki`,
      productId: `cmps65hs4004eyiguf727fwee`,
      price: 2.0,
      currency: `USD`,
      createdAt: new Date(1780137731931),
      updatedAt: new Date(1780137748545),
    },
  });
  await prisma.customerPricing.upsert({
    where: { id: `cmps81r2k004uyigukd882u4r` },
    update: {},
    create: {
      id: `cmps81r2k004uyigukd882u4r`,
      customerId: `cmps6a6tz004gyigugckyj7ki`,
      productId: `cmps68pss004fyiguepzkissp`,
      price: 2.0,
      currency: `USD`,
      createdAt: new Date(1780137740108),
      updatedAt: new Date(1780137751532),
    },
  });
  await prisma.customerPricing.upsert({
    where: { id: `cmps8hasg0001ll2nwlpbigzp` },
    update: {},
    create: {
      id: `cmps8hasg0001ll2nwlpbigzp`,
      customerId: `cmps83bs7005hyiguepfuq1xw`,
      productId: `cmps65hs4004eyiguf727fwee`,
      price: 1.1,
      currency: `GBP`,
      createdAt: new Date(1780138465502),
      updatedAt: new Date(1780139147717),
    },
  });
  await prisma.customerPricing.upsert({
    where: { id: `cmpsarktw0015ll2norzbkvgv` },
    update: {},
    create: {
      id: `cmpsarktw0015ll2norzbkvgv`,
      customerId: `cmps83bs7005hyiguepfuq1xw`,
      productId: `cmps68pss004fyiguepzkissp`,
      price: 1.5,
      currency: `GBP`,
      createdAt: new Date(1780142304309),
      updatedAt: new Date(1780142304309),
    },
  });
  console.log("✓ Customer Pricing");

  // Document Sequences
  await prisma.documentSequence.upsert({
    where: { prefix_year: { prefix: `ENQ`, year: `26-27` } },
    update: { sequence: 3 },
    create: {
      id: `cmps6awdx004hyigu1j7xad5h`,
      prefix: `ENQ`,
      year: `26-27`,
      sequence: 3,
    },
  });
  await prisma.documentSequence.upsert({
    where: { prefix_year: { prefix: `PI`, year: `26-27` } },
    update: { sequence: 1 },
    create: {
      id: `cmps97hdd000gll2nwz989mdc`,
      prefix: `PI`,
      year: `26-27`,
      sequence: 1,
    },
  });
  await prisma.documentSequence.upsert({
    where: { prefix_year: { prefix: `WO`, year: `26-27` } },
    update: { sequence: 1 },
    create: {
      id: `cmps98tn1000mll2njx31svmk`,
      prefix: `WO`,
      year: `26-27`,
      sequence: 1,
    },
  });
  await prisma.documentSequence.upsert({
    where: { prefix_year: { prefix: `DN`, year: `26-27` } },
    update: { sequence: 1 },
    create: {
      id: `cmps99djr000sll2n5t4vvrk5`,
      prefix: `DN`,
      year: `26-27`,
      sequence: 1,
    },
  });
  await prisma.documentSequence.upsert({
    where: { prefix_year: { prefix: `INV`, year: `26-27` } },
    update: { sequence: 1 },
    create: {
      id: `cmps9ac5v000yll2n94qm3oir`,
      prefix: `INV`,
      year: `26-27`,
      sequence: 1,
    },
  });
  console.log("✓ Document Sequences");

  // Enquiries
  await prisma.enquiry.upsert({
    where: { id: `cmps6awdz004jyigu3sd7x2mg` },
    update: {},
    create: {
      id: `cmps6awdz004jyigu3sd7x2mg`,
      enquiryNo: `ENQ/26-27/001`,
      customerId: `cmps6a6tz004gyigugckyj7ki`,
      notes: ``,
      status: `CONVERTED`,
      createdAt: new Date(1780134807672),
      updatedAt: new Date(1780139687094),
    },
  });
  await prisma.enquiry.upsert({
    where: { id: `cmpsarxb7001all2nedy1qbvv` },
    update: {},
    create: {
      id: `cmpsarxb7001all2nedy1qbvv`,
      enquiryNo: `ENQ/26-27/002`,
      customerId: `cmps83bs7005hyiguepfuq1xw`,
      notes: ``,
      status: `CONVERTED`,
      createdAt: new Date(1780142320483),
      updatedAt: new Date(1780142325672),
    },
  });
  await prisma.enquiry.upsert({
    where: { id: `cmpsie9wf001ill2no5yib21n` },
    update: {},
    create: {
      id: `cmpsie9wf001ill2no5yib21n`,
      enquiryNo: `ENQ/26-27/003`,
      customerId: `cmps83bs7005hyiguepfuq1xw`,
      notes: ``,
      status: `OPEN`,
      createdAt: new Date(1780155120543),
      updatedAt: new Date(1780155120543),
    },
  });
  console.log("✓ Enquiries");

  // Enquiry Items
  await prisma.enquiryItem.upsert({
    where: { id: `cmps6awdz004lyigujwvevcro` },
    update: {},
    create: {
      id: `cmps6awdz004lyigujwvevcro`,
      enquiryId: `cmps6awdz004jyigu3sd7x2mg`,
      productId: `cmps65hs4004eyiguf727fwee`,
      quantity: 1000.0,
      unit: `SHEETS`,
      notes: null,
    },
  });
  await prisma.enquiryItem.upsert({
    where: { id: `cmps6awdz004myiguvgarfz0n` },
    update: {},
    create: {
      id: `cmps6awdz004myiguvgarfz0n`,
      enquiryId: `cmps6awdz004jyigu3sd7x2mg`,
      productId: `cmps68pss004fyiguepzkissp`,
      quantity: 5000.0,
      unit: `SHEETS`,
      notes: null,
    },
  });
  await prisma.enquiryItem.upsert({
    where: { id: `cmpsarxb7001cll2n44oiecxj` },
    update: {},
    create: {
      id: `cmpsarxb7001cll2n44oiecxj`,
      enquiryId: `cmpsarxb7001all2nedy1qbvv`,
      productId: `cmps65hs4004eyiguf727fwee`,
      quantity: 2000.0,
      unit: `SHEETS`,
      notes: null,
    },
  });
  await prisma.enquiryItem.upsert({
    where: { id: `cmpsie9wf001kll2na31nc6j0` },
    update: {},
    create: {
      id: `cmpsie9wf001kll2na31nc6j0`,
      enquiryId: `cmpsie9wf001ill2no5yib21n`,
      productId: `cmps65hs4004eyiguf727fwee`,
      quantity: 9.0,
      unit: `SHEETS`,
      notes: null,
    },
  });
  await prisma.enquiryItem.upsert({
    where: { id: `cmpsie9wf001lll2nfs365fy7` },
    update: {},
    create: {
      id: `cmpsie9wf001lll2nfs365fy7`,
      enquiryId: `cmpsie9wf001ill2no5yib21n`,
      productId: `cmps65hs4004eyiguf727fwee`,
      quantity: 9.0,
      unit: `SHEETS`,
      notes: null,
    },
  });
  await prisma.enquiryItem.upsert({
    where: { id: `cmpsie9wf001mll2nv6linviz` },
    update: {},
    create: {
      id: `cmpsie9wf001mll2nv6linviz`,
      enquiryId: `cmpsie9wf001ill2no5yib21n`,
      productId: `cmps65hs4004eyiguf727fwee`,
      quantity: 9.0,
      unit: `SHEETS`,
      notes: null,
    },
  });
  console.log("✓ Enquiry Items");

  // Quotations
  await prisma.quotation.upsert({
    where: { id: `cmps97hdf000ill2n4njyykb4` },
    update: {},
    create: {
      id: `cmps97hdf000ill2n4njyykb4`,
      quotationNo: `PI/26-27/001`,
      version: 1,
      type: `PI`,
      customerId: `cmps6a6tz004gyigugckyj7ki`,
      enquiryId: `cmps6awdz004jyigu3sd7x2mg`,
      validityDate: null,
      paymentTerms: `30% Advance, 70% Against BL`,
      incoterms: ``,
      portOfLoading: ``,
      portOfDischarge: ``,
      currency: `USD`,
      freightAmount: 0.0,
      insuranceAmount: 0.0,
      notes: ``,
      status: `APPROVED`,
      isImmutable: true,
      pdfPath: null,
      parentId: null,
      createdAt: new Date(1780139687091),
      updatedAt: new Date(1780139749651),
    },
  });
  console.log("✓ Quotations");

  // Quotation Items
  await prisma.quotationItem.upsert({
    where: { id: `cmps97hdf000kll2nw7c0ywgl` },
    update: {},
    create: {
      id: `cmps97hdf000kll2nw7c0ywgl`,
      quotationId: `cmps97hdf000ill2n4njyykb4`,
      productId: `cmps65hs4004eyiguf727fwee`,
      quantity: 1000.0,
      unit: `SHEETS`,
      pricePerUnit: 2.0,
      sqmPerSheet: 2.98,
      totalSqm: 2980.0,
      netWeight: 3450.0,
    },
  });
  await prisma.quotationItem.upsert({
    where: { id: `cmps97hdf000lll2nkg32s8o2` },
    update: {},
    create: {
      id: `cmps97hdf000lll2nkg32s8o2`,
      quotationId: `cmps97hdf000ill2n4njyykb4`,
      productId: `cmps68pss004fyiguepzkissp`,
      quantity: 5000.0,
      unit: `SHEETS`,
      pricePerUnit: 2.0,
      sqmPerSheet: 3.2,
      totalSqm: 16000.0,
      netWeight: 27000.0,
    },
  });
  console.log("✓ Quotation Items");

  // Work Orders
  await prisma.workOrder.upsert({
    where: { id: `cmps98tn4000oll2ny03ob0tq` },
    update: {},
    create: {
      id: `cmps98tn4000oll2ny03ob0tq`,
      workOrderNo: `WO/26-27/001`,
      quotationId: `cmps97hdf000ill2n4njyykb4`,
      deadline: new Date(1780531200000),
      notes: ``,
      status: `READY`,
      createdAt: new Date(1780139749649),
      updatedAt: new Date(1780139754101),
    },
  });
  console.log("✓ Work Orders");

  // Work Order Items
  await prisma.workOrderItem.upsert({
    where: { id: `cmps98tn4000qll2npzngwoja` },
    update: {},
    create: {
      id: `cmps98tn4000qll2npzngwoja`,
      workOrderId: `cmps98tn4000oll2ny03ob0tq`,
      productId: `cmps65hs4004eyiguf727fwee`,
      quantity: 1000.0,
      unit: `SHEETS`,
      instructions: ``,
    },
  });
  await prisma.workOrderItem.upsert({
    where: { id: `cmps98tn4000rll2ntacx2p0w` },
    update: {},
    create: {
      id: `cmps98tn4000rll2ntacx2p0w`,
      workOrderId: `cmps98tn4000oll2ny03ob0tq`,
      productId: `cmps68pss004fyiguepzkissp`,
      quantity: 5000.0,
      unit: `SHEETS`,
      instructions: ``,
    },
  });
  console.log("✓ Work Order Items");

  // Dispatches
  await prisma.dispatch.upsert({
    where: { id: `cmps99djt000ull2nxw1k90xm` },
    update: {},
    create: {
      id: `cmps99djt000ull2nxw1k90xm`,
      dispatchNo: `DN/26-27/001`,
      quotationId: `cmps97hdf000ill2n4njyykb4`,
      dispatchDate: new Date(1780099200000),
      containerNo: ``,
      sealNo: ``,
      packageCount: null,
      grossWeight: null,
      netWeight: null,
      notes: ``,
      status: `DISPATCHED`,
      createdAt: new Date(1780139775449),
      updatedAt: new Date(1780139775449),
    },
  });
  console.log("✓ Dispatches");

  // Dispatch Items
  await prisma.dispatchItem.upsert({
    where: { id: `cmps99djt000wll2n3jgjgrrd` },
    update: {},
    create: {
      id: `cmps99djt000wll2n3jgjgrrd`,
      dispatchId: `cmps99djt000ull2nxw1k90xm`,
      productId: `cmps65hs4004eyiguf727fwee`,
      quantity: 1000.0,
      unit: `SHEETS`,
      sqm: 2980.0,
      netWeight: 3450.0,
      grossWeight: 3622.5,
    },
  });
  await prisma.dispatchItem.upsert({
    where: { id: `cmps99djt000xll2ni8ofi8w0` },
    update: {},
    create: {
      id: `cmps99djt000xll2ni8ofi8w0`,
      dispatchId: `cmps99djt000ull2nxw1k90xm`,
      productId: `cmps68pss004fyiguepzkissp`,
      quantity: 5000.0,
      unit: `SHEETS`,
      sqm: 16000.0,
      netWeight: 27000.0,
      grossWeight: 28350.0,
    },
  });
  console.log("✓ Dispatch Items");

  // Commercial Invoices
  await prisma.commercialInvoice.upsert({
    where: { id: `cmps9ac5w0010ll2nynjivw9k` },
    update: {},
    create: {
      id: `cmps9ac5w0010ll2nynjivw9k`,
      invoiceNo: `INV/26-27/001`,
      invoiceDate: new Date(1780099200000),
      customerId: `cmps6a6tz004gyigugckyj7ki`,
      quotationId: `cmps97hdf000ill2n4njyykb4`,
      dispatchId: `cmps99djt000ull2nxw1k90xm`,
      consignee: ``,
      notifyParty: ``,
      countryOfOrigin: `India`,
      portOfLoading: ``,
      portOfDischarge: ``,
      vesselDetails: ``,
      paymentTerms: `30% Advance, 70% Against BL`,
      currency: `USD`,
      freightAmount: 0.0,
      insuranceAmount: 0.0,
      totalFOB: 12000.0,
      totalCIF: 12000.0,
      advLicenseRefs: ``,
      declarations: ``,
      buyerOrderNo: null,
      lcIssuingBank: null,
      lcReferenceNo: null,
      finalDestination: null,
      placeOfReceipt: null,
      isImmutable: true,
      bankName: `HDFC BANK LTD`,
      bankAcctName: `SURFICA INDIA LIMITED`,
      bankAcctNo: `99908991899199`,
      swiftCode: `HDFCINBBXXX`,
      bankBranch: ``,
      createdAt: new Date(1780139820308),
      updatedAt: new Date(1780139820308),
    },
  });
  console.log("✓ Commercial Invoices");

  // Invoice Items
  await prisma.commercialInvoiceItem.upsert({
    where: { id: `cmps9ac5w0012ll2nk7wutct8` },
    update: {},
    create: {
      id: `cmps9ac5w0012ll2nk7wutct8`,
      invoiceId: `cmps9ac5w0010ll2nynjivw9k`,
      productId: `cmps65hs4004eyiguf727fwee`,
      quantity: 1000.0,
      unit: `SHEETS`,
      sqm: 2980.0,
      netWeight: 3450.0,
      grossWeight: 3622.5,
      pricePerSqm: 2.0,
      totalValue: 2000.0,
    },
  });
  await prisma.commercialInvoiceItem.upsert({
    where: { id: `cmps9ac5w0013ll2nydubiylo` },
    update: {},
    create: {
      id: `cmps9ac5w0013ll2nydubiylo`,
      invoiceId: `cmps9ac5w0010ll2nynjivw9k`,
      productId: `cmps68pss004fyiguepzkissp`,
      quantity: 5000.0,
      unit: `SHEETS`,
      sqm: 16000.0,
      netWeight: 27000.0,
      grossWeight: 28350.0,
      pricePerSqm: 2.0,
      totalValue: 10000.0,
    },
  });
  console.log("✓ Invoice Items");

  // Advance Licenses
  await prisma.advanceLicense.upsert({
    where: { id: `cmpsaz9rk001dll2nibw8vvub` },
    update: {},
    create: {
      id: `cmpsaz9rk001dll2nibw8vvub`,
      licenseNumber: `123`,
      issueDate: new Date(1780012800000),
      expiryDate: new Date(1785888000000),
      notes: ``,
      status: `ACTIVE`,
      createdAt: new Date(1780142663216),
      updatedAt: new Date(1780142663216),
    },
  });
  console.log("✓ Advance Licenses");

  // Advance License Products
  await prisma.advanceLicenseProduct.upsert({
    where: { id: `cmpsaz9rk001fll2nymhttjp7` },
    update: {},
    create: {
      id: `cmpsaz9rk001fll2nymhttjp7`,
      licenseId: `cmpsaz9rk001dll2nibw8vvub`,
      productId: `cmps65hs4004eyiguf727fwee`,
      allowedQuantity: 10000.0,
      utilizedQty: 0.0,
      unit: `SHEETS`,
    },
  });
  console.log("✓ Advance License Products");

  console.log("\n✅ Migration complete!");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());