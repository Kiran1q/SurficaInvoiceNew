import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatDate, numberToWords } from "@/lib/utils";
import { LOGO_BASE64 } from "@/lib/logo-base64";

const CO = {
  name: "M/S SURFICA INDIA LTD",
  fullName: "SURFICA INDIA LIMITED",
  addr1: "Plot No: 706/2-3, Village: Amodra,",
  addr2: "Near Rampura Cross Road, Sabar Dairy",
  addr3: "Talod Road, Ta: Pratij,",
  addr4: "Dist: S.K., Gujarat - 383210",
  gstin: "24AAYCS7958J1ZA",
  iec: "AAYCS7958J",
  website: "www.surfica.in",
  email: "info@surfica.in",
  phone: "1800 123 8991",
  bankAcctName: "SURFICA INDIA LIMITED",
  bankAcctNo: "99908991899199",
  bank: "HDFC BANK LTD",
  swift: "HDFCINBBXXX",
};

// ─── Proforma Invoice ────────────────────────────────────────────────────────

interface PIItem {
  productCode: string;
  designNumber?: string | null;
  productName: string;
  finish?: string | null;
  thickness?: string | null;
  hsCode?: string | null;
  quantity: number;
  unit: string;
  sqmPerSheet?: number | null;
  totalSqm?: number | null;
  netWeight?: number | null;
  pricePerUnit: number;
  totalValue: number;
}

interface ProformaInvoiceData {
  quotationNo: string;
  version: number;
  createdAt: Date | string;
  validityDate?: Date | string | null;
  paymentTerms?: string | null;
  incoterms?: string | null;
  portOfLoading?: string | null;
  portOfDischarge?: string | null;
  currency: string;
  freightAmount: number;
  insuranceAmount: number;
  notes?: string | null;
  customer: {
    companyName: string;
    contactPerson?: string | null;
    address?: string | null;
    country: string;
    email?: string | null;
    phone?: string | null;
  };
  items: PIItem[];
}

export function generateProformaInvoicePDF(data: ProformaInvoiceData): Buffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const ml = 14;
  const mr = 14;
  const cw = W - ml - mr;

  doc.setLineWidth(0.3);
  doc.setDrawColor(0, 0, 0);
  doc.rect(ml, 8, cw, H - 16);

  // Company logo (top right) — trimmed wide logo ~5.2:1 ratio
  try {
    doc.addImage(LOGO_BASE64, "PNG", W - ml - 58, 10, 52, 10);
  } catch {
    doc.setFontSize(22); doc.setFont("helvetica", "bold"); doc.setTextColor(20, 20, 20);
    doc.text("SURFICA", W - ml - 5, 25, { align: "right" });
  }

  doc.setLineWidth(0.2);
  doc.line(ml, 33, W - mr, 33);

  // To: address block
  let addrY = 40;
  doc.setFontSize(9);
  doc.setTextColor(20, 20, 20);
  if (data.customer.contactPerson) {
    doc.setFont("helvetica", "normal");
    doc.text(`To,  ${data.customer.contactPerson}`, ml + 4, addrY);
    addrY += 5.5;
  } else {
    doc.setFont("helvetica", "normal");
    doc.text("To,", ml + 4, addrY);
    addrY += 5.5;
  }
  doc.setFont("helvetica", "bold");
  doc.text(data.customer.companyName, ml + 4, addrY);
  addrY += 5.5;
  doc.setFont("helvetica", "normal");
  if (data.customer.address) {
    const lines = doc.splitTextToSize(data.customer.address, 90);
    (lines as string[]).forEach((l: string) => { doc.text(l, ml + 4, addrY); addrY += 5; });
  }
  doc.text(data.customer.country + ".", ml + 4, addrY);

  // Date + Invoice No (right side)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  const rightX = W - mr - 5;
  doc.text(`Date: ${formatDate(data.createdAt)}`, rightX, 50, { align: "right" });
  doc.text(`INVOICE NO: ${data.quotationNo}`, rightX, 57, { align: "right" });

  // PROFORMA INVOICE title
  const titleY = 73;
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("PROFORMA INVOICE", W / 2, titleY, { align: "center" });

  const fobTotal = data.items.reduce((s, i) => s + i.totalValue, 0);
  const totalQty = data.items.reduce((s, i) => s + i.quantity, 0);

  // Items table
  autoTable(doc, {
    startY: titleY + 2,
    head: [[
      { content: "CODE", styles: { halign: "center" } },
      { content: "DESIGN NO.", styles: { halign: "center" } },
      { content: "FINISH", styles: { halign: "center" } },
      { content: "THICKNESS", styles: { halign: "center" } },
      { content: "QUANTITY\n(NOS.)", styles: { halign: "center" } },
      { content: `RATE PER\nSHEET\n(${data.currency})`, styles: { halign: "center" } },
      { content: `TOTAL\n(${data.currency})`, styles: { halign: "center" } },
    ]],
    body: data.items.map((item) => [
      { content: item.productCode, styles: { halign: "center" } },
      { content: (item.designNumber || item.productName).toUpperCase(), styles: { halign: "left" } },
      { content: (item.finish || "").toUpperCase(), styles: { halign: "center" } },
      { content: item.thickness ? item.thickness.toUpperCase() : "", styles: { halign: "center" } },
      { content: item.quantity.toLocaleString(), styles: { halign: "center" } },
      { content: item.pricePerUnit.toFixed(2), styles: { halign: "right" } },
      { content: item.totalValue.toFixed(2), styles: { halign: "right" } },
    ]),
    foot: [[
      { content: "", colSpan: 3 },
      { content: "TOTAL", styles: { halign: "center", fontStyle: "bold" } },
      { content: totalQty.toLocaleString(), styles: { halign: "center" } },
      { content: "-", styles: { halign: "center" } },
      { content: fobTotal.toLocaleString(), styles: { halign: "right" } },
    ]],
    headStyles: {
      fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: "bold",
      fontSize: 8, lineColor: [0, 0, 0], lineWidth: 0.2, cellPadding: 2,
    },
    bodyStyles: {
      fontSize: 9, textColor: [30, 30, 30], lineColor: [0, 0, 0],
      lineWidth: 0.1, fillColor: [255, 255, 255],
    },
    footStyles: {
      fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: "bold",
      fontSize: 9, lineColor: [0, 0, 0], lineWidth: 0.2,
    },
    columnStyles: {
      0: { cellWidth: 16 },
      1: { cellWidth: 58 },
      2: { cellWidth: 22 },
      3: { cellWidth: 20 },
      4: { cellWidth: 22 },
      5: { cellWidth: 22 },
      6: { cellWidth: 22 },
    },
    margin: { left: ml, right: mr },
    tableLineColor: [0, 0, 0],
    tableLineWidth: 0.2,
  });

  const tY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

  // Amount in words box
  const awY = tY + 5;
  const awH = 16;
  doc.setLineWidth(0.2);
  doc.rect(ml, awY, cw, awH);
  const awDivX = ml + 48;
  doc.line(awDivX, awY, awDivX, awY + awH);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("AMOUNT IN WORD:", ml + 3, awY + 7);
  const amtWords = numberToWords(fobTotal).toUpperCase() + " " + data.currency;
  const wLines = doc.splitTextToSize(amtWords, cw - 52) as string[];
  doc.text(wLines, awDivX + 3, awY + 6);

  // Note
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("*This is a Quotation", ml + 6, awY + awH + 5);

  // Terms & Bank Details
  const tbY = awY + awH + 9;
  const tbH = 34;
  doc.setLineWidth(0.2);
  doc.rect(ml, tbY, cw, tbH);
  const tbMidX = W / 2;
  doc.line(tbMidX, tbY, tbMidX, tbY + tbH);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("Terms & Conditions:", ml + 3, tbY + 5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const portRef = data.portOfDischarge ? "EX " + data.portOfDischarge.toUpperCase() : "";
  const terms = [
    `1) PAYMENT TERMS:  ${data.paymentTerms || "100% BEFORE DISPATCH"}`,
    `2) Rates are ${data.incoterms || "CIF"} ${portRef}`.trim(),
    "3) Quality: Standard & As per approved by buyer",
    "4) Product Size: 1.22*2.44 Sq. Mtr.",
    "5) Thickness Variation (+/-3%)",
    "6) Quantity Variation (+/-2%)",
  ];
  terms.forEach((t, i) => doc.text(t, ml + 3, tbY + 11 + i * 4));

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("OUR BANK DETAILS:", tbMidX + 3, tbY + 5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  [
    `BANK ACCOUNT NAME: ${CO.bankAcctName}`,
    `BANK ACCOUNT NUMBER: ${CO.bankAcctNo}`,
    `BANK: ${CO.bank}`,
    `SWIFT CODE: ${CO.swift}`,
  ].forEach((t, i) => doc.text(t, tbMidX + 3, tbY + 11 + i * 5));

  // Footer bar
  const footY = H - 19;
  doc.setLineWidth(0.2);
  doc.line(ml, footY, W - mr, footY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(CO.fullName, W / 2, footY + 5, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  const addrFull = "Plot No: 706/2, 706/3, Village: Amodra, Nr. Rampur Cross Road, Sabar Dairy, Rampur, Gujarat 383210";
  doc.text(addrFull, W / 2, footY + 10, { align: "center" });
  doc.text(CO.website, ml + 5, footY + 15);
  doc.text(CO.email, W / 2, footY + 15, { align: "center" });
  doc.text(CO.phone, W - mr - 5, footY + 15, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("Page 1 of 1", W - mr - 5, footY - 3, { align: "right" });

  return Buffer.from(doc.output("arraybuffer"));
}

// ─── Commercial Invoice ───────────────────────────────────────────────────────

interface CIItem {
  productCode: string;
  designNumber?: string | null;
  productName: string;
  finish?: string | null;
  thickness?: string | null;
  size?: string | null;
  hsCode?: string | null;
  quantity: number;
  unit: string;
  sqm?: number | null;
  netWeight?: number | null;
  grossWeight?: number | null;
  pricePerUnit?: number | null;
  totalValue?: number | null;
}

interface CommercialInvoiceData {
  invoiceNo: string;
  invoiceDate: Date | string;
  paymentTerms?: string | null;
  countryOfOrigin: string;
  portOfLoading?: string | null;
  portOfDischarge?: string | null;
  placeOfReceipt?: string | null;
  finalDestination?: string | null;
  vesselDetails?: string | null;
  buyerOrderNo?: string | null;
  lcIssuingBank?: string | null;
  lcReferenceNo?: string | null;
  currency: string;
  freightAmount: number;
  insuranceAmount: number;
  totalFOB?: number | null;
  totalCIF?: number | null;
  advLicenseRefs?: string | null;
  declarations?: string | null;
  consignee?: string | null;
  notifyParty?: string | null;
  bankName?: string | null;
  bankAcctName?: string | null;
  bankAcctNo?: string | null;
  swiftCode?: string | null;
  bankBranch?: string | null;
  customer: {
    companyName: string;
    contactPerson?: string | null;
    address?: string | null;
    country: string;
  };
  dispatch?: {
    dispatchNo: string;
    containerNo?: string | null;
    sealNo?: string | null;
    packageCount?: number | null;
  } | null;
  items: CIItem[];
}

function drawCIPageHeader(doc: jsPDF, data: CommercialInvoiceData): number {
  const W = doc.internal.pageSize.getWidth();
  const ml = 10;
  const mr = 10;
  const cw = W - ml - mr;
  const lw = 0.15;
  doc.setLineWidth(lw);
  doc.setDrawColor(0, 0, 0);

  let y = 10;

  // Title row with logo — 14 mm tall to give logo room
  doc.rect(ml, y, cw, 14);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text("COMMERCIAL INVOICE", W / 2, y + 9, { align: "center" });
  try {
    // Trimmed logo — wide format ~5.2:1 ratio; 44mm wide × ~8.5mm tall
    doc.addImage(LOGO_BASE64, "PNG", W - ml - 46, y + 2.5, 42, 8);
  } catch { /* fallback: text already rendered */ }
  y += 14;

  // Exporter + Invoice No/Date row
  const lw2 = cw / 2;
  const rw2 = cw - lw2;
  const invNoW = rw2 * 0.55;
  const dateW = rw2 - invNoW;

  doc.rect(ml, y, lw2, 7);
  doc.rect(ml + lw2, y, invNoW, 7);
  doc.rect(ml + lw2 + invNoW, y, dateW, 7);

  doc.setFont("helvetica", "bold"); doc.setFontSize(6.5);
  doc.text("EXPORTER COMPANY NAME:", ml + 1.5, y + 3.5);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8);
  doc.text(CO.name, ml + 1.5, y + 6);

  doc.setFont("helvetica", "bold"); doc.setFontSize(6.5);
  doc.text("COMMERCIAL INVOICE NO. :", ml + lw2 + 1.5, y + 3.5);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8);
  doc.text(data.invoiceNo, ml + lw2 + 1.5, y + 6);

  doc.setFont("helvetica", "bold"); doc.setFontSize(6.5);
  doc.text("DATE :", ml + lw2 + invNoW + 1.5, y + 3.5);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8);
  doc.text(formatDate(data.invoiceDate), ml + lw2 + invNoW + 1.5, y + 6);
  y += 7;

  // Address + right fields (4 rows of height 5 each)
  const addrLines = [CO.addr1, CO.addr2, CO.addr3, CO.addr4];
  const rightFields = [
    { lbl: "BUYER'S ORDER NO. & DATE :", val: data.buyerOrderNo || "" },
    { lbl: "LC ISSUING BANK :", val: data.lcIssuingBank || "" },
    { lbl: "LC REFERENCE NO. :", val: data.lcReferenceNo || "" },
    { lbl: "", val: "" },
  ];

  addrLines.forEach((addrLine, i) => {
    doc.rect(ml, y, lw2, 7);
    doc.rect(ml + lw2, y, rw2, 7);
    if (i === 0) {
      doc.setFont("helvetica", "bold"); doc.setFontSize(6.5);
      doc.text("ADDRESS :", ml + 1.5, y + 2.5);
    }
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
    doc.text(addrLine, ml + (i === 0 ? 22 : 1.5), y + 5.5);

    const rf = rightFields[i];
    if (rf.lbl) {
      doc.setFont("helvetica", "bold"); doc.setFontSize(6.5);
      doc.text(rf.lbl, ml + lw2 + 1.5, y + 2.5);
    }
    if (rf.val) {
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
      doc.text(rf.val, ml + lw2 + 1.5, y + 5.5);
    }
    y += 7;
  });

  // GSTIN row
  doc.rect(ml, y, lw2, 6);
  doc.rect(ml + lw2, y, rw2, 6);
  doc.setFont("helvetica", "bold"); doc.setFontSize(6.5);
  doc.text("GSTIN :", ml + 1.5, y + 4);
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
  doc.text(CO.gstin, ml + 16, y + 4);
  y += 6;

  // IEC CODE row
  doc.rect(ml, y, lw2, 6);
  doc.rect(ml + lw2, y, rw2, 6);
  doc.setFont("helvetica", "bold"); doc.setFontSize(6.5);
  doc.text("IEC CODE :", ml + 1.5, y + 4);
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
  doc.text(CO.iec, ml + 20, y + 4);
  y += 6;

  // Empty separator
  doc.rect(ml, y, cw, 2);
  y += 2;

  // Consignee + Notify Party
  const consignee = data.consignee || "TO THE ORDER";
  const notifyRaw = data.notifyParty || data.customer.companyName;
  const notifyLines = doc.splitTextToSize(notifyRaw, lw2 - 3) as string[];
  const cnH = Math.max(notifyLines.length * 4 + 9, 16);

  doc.rect(ml, y, lw2, cnH);
  doc.rect(ml + lw2, y, rw2, cnH);
  doc.setFont("helvetica", "bold"); doc.setFontSize(6.5);
  doc.text("CONSIGNEE :", ml + 1.5, y + 4);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8);
  doc.text(consignee, ml + 1.5, y + 8);

  doc.setFont("helvetica", "bold"); doc.setFontSize(6.5);
  doc.text("NOTIFY PARTY :", ml + lw2 + 1.5, y + 4);
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
  notifyLines.forEach((nl: string, i: number) => doc.text(nl, ml + lw2 + 1.5, y + 8 + i * 4));
  y += cnH;

  // Shipping details grid (4 columns, 2 rows of labels+values)
  const sc = [ml, ml + 28, ml + 78, ml + 140];
  const sw = [28, 50, 62, 50];
  const incoterm = data.paymentTerms?.match(/\b(EXW|FOB|CIF|CFR|CPT|CIP|DAP|DDP)\b/i)?.[0]?.toUpperCase() || "CIF";
  const shRows: { lbl: string; val: string }[][] = [
    [
      { lbl: "PRE - CARRIAGE BY", val: "BY ROAD/RAIL" },
      { lbl: "PLACE OF RECEIPT :", val: data.placeOfReceipt || data.portOfLoading || "MUNDRA, INDIA" },
      { lbl: "COUNTRY OF ORIGIN : " + (data.countryOfOrigin || "INDIA"), val: "" },
      { lbl: "COUNTRY OF FINAL DESTINATION :", val: data.customer.country || "" },
    ],
    [
      { lbl: "VESSEL / FLIGHT NO. :", val: data.vesselDetails || "" },
      { lbl: "PORT OF LOADING :", val: data.portOfLoading || "" },
      { lbl: "GOODS : HIGH PRESSURE LAMINATE", val: "" },
      { lbl: "", val: "" },
    ],
    [
      { lbl: "", val: "" },
      { lbl: "", val: "" },
      { lbl: `INCOTERMS : ${incoterm} (COST, INSURANCE, FREIGHT)`, val: "" },
      { lbl: "", val: "" },
    ],
    [
      { lbl: "PORT OF DISCHARGE :", val: data.portOfDischarge || "" },
      { lbl: "FINAL DESTINATION :", val: data.finalDestination || data.portOfDischarge || "" },
      { lbl: "PAYMENT TERMS :", val: "" },
      { lbl: "", val: "" },
    ],
  ];

  shRows.forEach((row) => {
    row.forEach((cell, ci) => {
      doc.rect(sc[ci], y, sw[ci], 8);
      if (cell.lbl) {
        doc.setFont("helvetica", "bold"); doc.setFontSize(6.5);
        const lblLines = doc.splitTextToSize(cell.lbl, sw[ci] - 3) as string[];
        doc.text(lblLines[0], sc[ci] + 1.5, y + 3);
      }
      if (cell.val) {
        doc.setFont("helvetica", "normal"); doc.setFontSize(7);
        const valLines = doc.splitTextToSize(cell.val, sw[ci] - 3) as string[];
        doc.text(valLines[0], sc[ci] + 1.5, y + 6.5);
      }
    });
    y += 8;
  });

  // Payment terms spans full width below shipping grid
  if (data.paymentTerms) {
    doc.rect(ml, y, cw, 7);
    doc.setFont("helvetica", "bold"); doc.setFontSize(6.5);
    doc.text("PAYMENT TERMS :", ml + 1.5, y + 2.5);
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
    const ptLines = doc.splitTextToSize(data.paymentTerms, cw - 40) as string[];
    doc.text(ptLines[0], ml + 35, y + 5.5);
    y += 7;
  }

  return y;
}

export function generateCommercialInvoicePDF(data: CommercialInvoiceData): Buffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const ml = 10;
  const mr = 10;

  const fobTotal = data.totalFOB ?? data.items.reduce((s, i) => s + (i.totalValue ?? 0), 0);
  const cifTotal = data.totalCIF ?? fobTotal + data.freightAmount + data.insuranceAmount;
  const totalQty = data.items.reduce((s, i) => s + i.quantity, 0);
  const totalSqm = data.items.reduce((s, i) => s + (i.sqm ?? 0), 0);
  const totalNetWt = data.items.reduce((s, i) => s + (i.netWeight ?? 0), 0);
  const totalGrossWt = data.items.reduce((s, i) => s + (i.grossWeight ?? 0), 0);

  const headerH = drawCIPageHeader(doc, data);

  // Column widths for items table — total must be 190mm (A4 210 - 10ml - 10mr)
  const colW = [15, 14, 30, 12, 13, 13, 10, 11, 14, 16, 12, 14, 16];

  // Meta column content (EXPORTER/CONSIGNEE/COMMODITY/WEIGHTS) – spans all item rows
  const metaLines = [
    `EXPORTER:  ${CO.name}`,
    `           LTD, INDIA`,
    `CONSIGNEE: ${data.consignee || "TO THE ORDER"}`,
    `           ${data.customer.companyName}`,
    `COMMODITY: HIGH PRESSURE`,
    `           LAMINATE`,
    `GROSS WT:  ${totalGrossWt > 0 ? totalGrossWt.toFixed(2) + " KGS" : ""}`,
    `NET WT:    ${totalNetWt > 0 ? totalNetWt.toFixed(2) + " KGS" : ""}`,
  ].join("\n");

  const packingText = `${data.dispatch?.packageCount || "-"}\nPACKAGES`;

  // Build table rows with rowSpan on first two columns
  type CellDef = { content: string; rowSpan?: number; styles?: Record<string, unknown> };
  const tableBody: CellDef[][] = data.items.map((item, i) => {
    const row: CellDef[] = [];
    if (i === 0) {
      row.push(
        { content: metaLines, rowSpan: data.items.length, styles: { fontSize: 6, valign: "top", cellPadding: 1 } },
        { content: packingText, rowSpan: data.items.length, styles: { fontSize: 7, valign: "top", halign: "center" } },
      );
    }
    row.push(
      { content: item.productName || "HIGH PRESSURE LAMINATE SHEET -\nWITHOUT BARRIER PAPER", styles: { fontSize: 6.5 } },
      { content: item.size || "1220 x\n2440 mm", styles: { fontSize: 6.5, halign: "center" } },
      { content: item.hsCode || "48239019", styles: { fontSize: 6.5, halign: "center" } },
      { content: item.designNumber || item.productCode, styles: { fontSize: 7, halign: "center" } },
      { content: (item.finish || "SF").toUpperCase(), styles: { fontSize: 6.5, halign: "center" } },
      { content: item.thickness || "0.8 mm", styles: { fontSize: 6.5, halign: "center" } },
      { content: item.quantity.toLocaleString(), styles: { fontSize: 7, halign: "right" } },
      { content: item.sqm ? item.sqm.toFixed(2) : "", styles: { fontSize: 7, halign: "right" } },
      { content: item.netWeight ? item.netWeight.toFixed(2) : "", styles: { fontSize: 7, halign: "right" } },
      { content: item.pricePerUnit != null ? item.pricePerUnit.toFixed(2) : "-", styles: { fontSize: 7, halign: "right" } },
      { content: item.totalValue != null ? item.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "", styles: { fontSize: 7, halign: "right" } },
    );
    return row;
  });

  // Track which page table ends on, for footer content
  let tableFinalY = 0;

  autoTable(doc, {
    startY: headerH,
    head: [[
      { content: "CONTAINER NO.\nSEAL NO. :", styles: { halign: "center", fontSize: 6 } },
      { content: "Nos. & KIND\nOF PACKING", styles: { halign: "center", fontSize: 6 } },
      { content: "DESCRIPTION", styles: { halign: "center", fontSize: 6 } },
      { content: "SIZE", styles: { halign: "center", fontSize: 6 } },
      { content: "HS Code", styles: { halign: "center", fontSize: 6 } },
      { content: "DESIGN NO", styles: { halign: "center", fontSize: 6 } },
      { content: "FINISH", styles: { halign: "center", fontSize: 6 } },
      { content: "THICKNESS", styles: { halign: "center", fontSize: 6 } },
      { content: "QUANTITY\n(Nos.)", styles: { halign: "center", fontSize: 6 } },
      { content: "QUANTITY\n(Sq. Mtrs.)", styles: { halign: "center", fontSize: 6 } },
      { content: "NET QTY.\n(Kgs)", styles: { halign: "center", fontSize: 6 } },
      { content: "RATE / Nos.\nUS $", styles: { halign: "center", fontSize: 6 } },
      { content: "AMOUNT\nUS $", styles: { halign: "center", fontSize: 6 } },
    ]],
    body: tableBody,
    headStyles: {
      fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: "bold",
      lineColor: [0, 0, 0], lineWidth: 0.15, cellPadding: 1,
    },
    bodyStyles: {
      fontSize: 7, textColor: [0, 0, 0], lineColor: [0, 0, 0],
      lineWidth: 0.1, fillColor: [255, 255, 255], cellPadding: 1,
    },
    columnStyles: colW.reduce((acc, w, i) => ({ ...acc, [i]: { cellWidth: w } }), {}),
    margin: { left: ml, right: mr, top: headerH },
    tableLineColor: [0, 0, 0],
    tableLineWidth: 0.15,
    willDrawPage: (hookData: { pageNumber: number }) => {
      if (hookData.pageNumber > 1) {
        drawCIPageHeader(doc, data);
      }
    },
    didDrawPage: () => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.text(`For. ${CO.fullName}`, W - mr - 2, H - 10, { align: "right" });
      doc.setFont("helvetica", "normal");
      doc.text("AUTHORISED SIGNATORY", W - mr - 2, H - 5, { align: "right" });
    },
  });

  tableFinalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

  type FS = "bold" | "normal" | "italic" | "bolditalic";
  type HA = "left" | "center" | "right";

  // SUB TOTAL row
  const stRow = [
    { content: "", colSpan: 6 },
    { content: "SUB TOTAL", colSpan: 2, styles: { halign: "center" as HA, fontStyle: "bold" as FS } },
    { content: totalQty.toLocaleString(), styles: { halign: "right" as HA } },
    { content: totalSqm.toFixed(2), styles: { halign: "right" as HA } },
    { content: totalNetWt.toFixed(2), styles: { halign: "right" as HA } },
    { content: "-", styles: { halign: "center" as HA } },
    { content: fobTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), styles: { halign: "right" as HA } },
  ];

  const advanceRow = [
    { content: "", colSpan: 6 },
    { content: "ADVANCE", colSpan: 2, styles: { halign: "center" as HA, fontStyle: "bold" as FS } },
    { content: "-", styles: { halign: "center" as HA } },
    { content: "-", styles: { halign: "center" as HA } },
    { content: "-", styles: { halign: "center" as HA } },
    { content: "-", styles: { halign: "center" as HA } },
    { content: "-", styles: { halign: "center" as HA } },
  ];

  const totalRow = [
    { content: "", colSpan: 6 },
    { content: "TOTAL", colSpan: 2, styles: { halign: "center" as HA, fontStyle: "bold" as FS } },
    { content: totalQty.toLocaleString(), styles: { halign: "right" as HA, fontStyle: "bold" as FS } },
    { content: totalSqm.toFixed(2), styles: { halign: "right" as HA, fontStyle: "bold" as FS } },
    { content: totalNetWt.toFixed(2), styles: { halign: "right" as HA, fontStyle: "bold" as FS } },
    { content: "-", styles: { halign: "center" as HA } },
    { content: cifTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), styles: { halign: "right" as HA, fontStyle: "bold" as FS } },
  ];

  autoTable(doc, {
    startY: tableFinalY,
    body: [stRow, advanceRow, totalRow],
    bodyStyles: {
      fontSize: 7.5, textColor: [0, 0, 0], lineColor: [0, 0, 0],
      lineWidth: 0.15, fillColor: [255, 255, 255], cellPadding: 1.5,
    },
    columnStyles: colW.reduce((acc, w, i) => ({ ...acc, [i]: { cellWidth: w } }), {}),
    margin: { left: ml, right: mr },
    tableLineColor: [0, 0, 0],
    tableLineWidth: 0.15,
  });

  const afterTotalsY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 3;

  // Total Amount + Payable Amount (full width rows)
  const amtWords = numberToWords(cifTotal).toUpperCase();
  doc.setLineWidth(0.15);
  doc.rect(ml, afterTotalsY, W - ml - mr, 6);
  doc.setFont("helvetica", "bold"); doc.setFontSize(7.5);
  doc.text("Total Amount :", ml + 2, afterTotalsY + 4);
  doc.setFont("helvetica", "normal");
  doc.text(`${data.currency} ${amtWords} ONLY`, ml + 32, afterTotalsY + 4);

  doc.rect(ml, afterTotalsY + 6, W - ml - mr, 6);
  doc.setFont("helvetica", "bold"); doc.setFontSize(7.5);
  doc.text("Payable Amount :", ml + 2, afterTotalsY + 10);
  doc.setFont("helvetica", "normal");
  doc.text(`${data.currency} ${amtWords} ONLY`, ml + 36, afterTotalsY + 10);

  // Cost Bifurcation + Declaration
  const cbY = afterTotalsY + 14;
  const cbW = (W - ml - mr) * 0.35;
  const declW = W - ml - mr - cbW;
  const cbH = 36;

  doc.rect(ml, cbY, cbW, cbH);
  doc.rect(ml + cbW, cbY, declW, cbH);

  doc.setFont("helvetica", "bold"); doc.setFontSize(8);
  doc.text("COST BIFURCATION:", ml + 2, cbY + 5);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8);
  [
    ["GOODS COST :", `${fobTotal.toFixed(2)} USD`],
    ["INSURANCE :", `${data.insuranceAmount.toFixed(2)} USD`],
    ["FREIGHT :", `${data.freightAmount.toFixed(2)} USD`],
    ["TOTAL :", `${cifTotal.toFixed(2)} USD`],
  ].forEach(([lbl, val], i) => {
    doc.setFont("helvetica", "bold");
    doc.text(lbl, ml + 2, cbY + 12 + i * 6);
    doc.setFont("helvetica", "normal");
    doc.text(val, ml + cbW - 3, cbY + 12 + i * 6, { align: "right" });
  });

  doc.setFont("helvetica", "bold"); doc.setFontSize(8);
  doc.text("DECLARATION:", ml + cbW + 2, cbY + 5);
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
  const declText = data.declarations || [
    "1) We declare that this invoice shows the actual price of the goods described.",
    "2) Goods are of Indian origin.",
    "3) Supply meant for export with payment of IGST",
  ].join("\n");
  const declLines = doc.splitTextToSize(declText, declW - 4) as string[];
  doc.text(declLines, ml + cbW + 2, cbY + 11);

  if (data.advLicenseRefs) {
    doc.setFont("helvetica", "bold");
    doc.text("4) Advance Authorisation Details :", ml + cbW + 2, cbY + 24);
    doc.setFont("helvetica", "normal");
    doc.text(`Advance Licence Number: ${data.advLicenseRefs}`, ml + cbW + 2, cbY + 29);
  }

  // Bank Details (bottom left of page 2)
  const sigY = cbY + cbH + 5;
  const bankLines = [
    `BANK: ${data.bankName || CO.bank}`,
    `A/C NAME: ${data.bankAcctName || CO.bankAcctName}`,
    `A/C NO: ${data.bankAcctNo || CO.bankAcctNo}`,
    `SWIFT: ${data.swiftCode || CO.swift}`,
    ...(data.bankBranch ? [`IFSC: ${data.bankBranch}`] : []),
  ];
  doc.setFont("helvetica", "bold"); doc.setFontSize(7.5);
  doc.text("OUR BANK DETAILS:", ml, sigY);
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
  bankLines.forEach((line, i) => doc.text(line, ml, sigY + 5 + i * 4));

  // Page 2 signature (bottom right)
  doc.setFont("helvetica", "bold"); doc.setFontSize(8);
  doc.text(`For. ${CO.fullName}`, W - mr - 2, sigY, { align: "right" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(8);
  doc.text("AUTHORISED SIGNATORY", W - mr - 2, sigY + 10, { align: "right" });

  // Retroactively stamp correct page numbers on every page
  const totalPages = doc.getNumberOfPages();
  for (let pg = 1; pg <= totalPages; pg++) {
    doc.setPage(pg);
    doc.setFillColor(255, 255, 255);
    doc.rect(W - mr - 40, H - 19, 38, 6, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(`Page ${pg} of ${totalPages}`, W - mr - 2, H - 15, { align: "right" });
  }

  return Buffer.from(doc.output("arraybuffer"));
}

// ─── Dispatch Note PDF ───────────────────────────────────────────────────────

interface DispatchNoteItem {
  productCode: string;
  productName: string;
  hsCode?: string | null;
  quantity: number;
  unit: string;
  sqm?: number | null;
  netWeight?: number | null;
  grossWeight?: number | null;
}

interface DispatchNoteData {
  dispatchNo: string;
  dispatchDate: Date | string;
  containerNo?: string | null;
  sealNo?: string | null;
  packageCount?: number | null;
  grossWeight?: number | null;
  netWeight?: number | null;
  notes?: string | null;
  quotationNo: string;
  customer: {
    companyName: string;
    address?: string | null;
    country: string;
    contactPerson?: string | null;
  };
  items: DispatchNoteItem[];
}

export function generateDispatchNotePDF(data: DispatchNoteData): Buffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const ml = 14;
  const mr = 14;
  const cw = W - ml - mr;

  doc.setLineWidth(0.2);
  doc.setDrawColor(0, 0, 0);

  let y = 12;

  // Logo + Title — trimmed wide logo ~5.2:1 ratio
  try {
    doc.addImage(LOGO_BASE64, "PNG", ml, y - 2, 52, 10);
  } catch {
    doc.setFont("helvetica", "bold"); doc.setFontSize(20);
    doc.text("SURFICA", ml, y + 10);
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("DISPATCH NOTE", W - mr, y + 4, { align: "right" });
  y += 16;

  // Exporter block
  doc.setFont("helvetica", "bold"); doc.setFontSize(9);
  doc.text(CO.name, ml, y);
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
  y += 4.5;
  [CO.addr1, CO.addr2, CO.addr3, CO.addr4].forEach((line) => {
    doc.text(line, ml, y); y += 3.5;
  });
  doc.text(`GSTIN: ${CO.gstin}  |  IEC: ${CO.iec}  |  ${CO.website}`, ml, y);
  y += 5;

  // Divider
  doc.line(ml, y, W - mr, y);
  y += 5;

  // Info grid
  const col2X = ml + cw / 2;
  const rowH = 8;

  const infoRows = [
    ["Dispatch No.", data.dispatchNo, "PI Reference", data.quotationNo],
    ["Dispatch Date", formatDate(data.dispatchDate), "Container No.", data.containerNo || "—"],
    ["Seal No.", data.sealNo || "—", "No. of Packages", data.packageCount ? String(data.packageCount) : "—"],
    ["Gross Weight", data.grossWeight ? `${data.grossWeight.toFixed(2)} kg` : "—",
     "Net Weight", data.netWeight ? `${data.netWeight.toFixed(2)} kg` : "—"],
  ];

  doc.rect(ml, y, cw, rowH * infoRows.length);
  doc.line(col2X, y, col2X, y + rowH * infoRows.length);

  infoRows.forEach((row, ri) => {
    const rowY = y + ri * rowH;
    if (ri > 0) doc.line(ml, rowY, W - mr, rowY);
    doc.setFont("helvetica", "bold"); doc.setFontSize(6.5);
    doc.text(row[0] + ":", ml + 2, rowY + 3.5);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8);
    doc.text(String(row[1]), ml + 2, rowY + 6.5);

    doc.setFont("helvetica", "bold"); doc.setFontSize(6.5);
    doc.text(row[2] + ":", col2X + 2, rowY + 3.5);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8);
    doc.text(String(row[3]), col2X + 2, rowY + 6.5);
  });

  y += rowH * infoRows.length + 5;

  // Consignee block
  doc.setFont("helvetica", "bold"); doc.setFontSize(7);
  doc.text("CONSIGNEE / BUYER:", ml, y);
  y += 4;
  doc.setFont("helvetica", "bold"); doc.setFontSize(8.5);
  doc.text(data.customer.companyName, ml, y);
  y += 4;
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
  if (data.customer.address) {
    const addrLines = doc.splitTextToSize(data.customer.address, cw / 2) as string[];
    doc.text(addrLines, ml, y);
    y += addrLines.length * 3.5;
  }
  doc.text(data.customer.country, ml, y);
  y += 8;

  // Items table
  const totQty = data.items.reduce((s, i) => s + i.quantity, 0);
  const totSqm = data.items.reduce((s, i) => s + (i.sqm ?? 0), 0);
  const totNet = data.items.reduce((s, i) => s + (i.netWeight ?? 0), 0);
  const totGross = data.items.reduce((s, i) => s + (i.grossWeight ?? 0), 0);

  autoTable(doc, {
    startY: y,
    margin: { left: ml, right: mr },
    styles: { fontSize: 7.5, cellPadding: 1.5, lineColor: [0, 0, 0], lineWidth: 0.15 },
    headStyles: { fillColor: [30, 30, 30], textColor: 255, fontStyle: "bold", fontSize: 7 },
    head: [["#", "Product Code", "Product Name", "HS Code", "Qty", "Unit", "Sq.M", "Net Wt (kg)", "Gross Wt (kg)"]],
    body: [
      ...data.items.map((item, idx) => [
        idx + 1,
        item.productCode,
        item.productName,
        item.hsCode || "",
        item.quantity,
        item.unit,
        item.sqm ? item.sqm.toFixed(3) : "",
        item.netWeight ? item.netWeight.toFixed(2) : "",
        item.grossWeight ? item.grossWeight.toFixed(2) : "",
      ]),
      [
        { content: "TOTAL", colSpan: 4, styles: { fontStyle: "bold", halign: "right" } },
        { content: totQty, styles: { fontStyle: "bold" } },
        "",
        { content: totSqm > 0 ? totSqm.toFixed(3) : "", styles: { fontStyle: "bold" } },
        { content: totNet > 0 ? totNet.toFixed(2) : "", styles: { fontStyle: "bold" } },
        { content: totGross > 0 ? totGross.toFixed(2) : "", styles: { fontStyle: "bold" } },
      ],
    ],
    columnStyles: {
      0: { cellWidth: 8, halign: "center" },
      1: { cellWidth: 25 },
      2: { cellWidth: 50 },
      3: { cellWidth: 20 },
      4: { cellWidth: 12, halign: "right" },
      5: { cellWidth: 16 },
      6: { cellWidth: 18, halign: "right" },
      7: { cellWidth: 18, halign: "right" },
      8: { cellWidth: 18, halign: "right" },
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let finalY = (doc as any).lastAutoTable.finalY + 6;

  if (data.notes) {
    doc.setFont("helvetica", "bold"); doc.setFontSize(7);
    doc.text("Notes:", ml, finalY);
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
    const noteLines = doc.splitTextToSize(data.notes, cw - 16) as string[];
    doc.text(noteLines, ml + 16, finalY);
    finalY += noteLines.length * 4 + 4;
  }

  // Signature
  doc.setFont("helvetica", "bold"); doc.setFontSize(8);
  doc.text(`For. ${CO.fullName}`, W - mr, finalY + 15, { align: "right" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
  doc.text("AUTHORISED SIGNATORY", W - mr, finalY + 22, { align: "right" });

  // Footer on every page
  const totalPagesD = doc.getNumberOfPages();
  for (let pg = 1; pg <= totalPagesD; pg++) {
    doc.setPage(pg);
    doc.setFont("helvetica", "normal"); doc.setFontSize(7);
    doc.setTextColor(130, 130, 130);
    doc.text(`${CO.name} | ${CO.addr1} ${CO.addr2} | ${CO.email}`, W / 2, H - 8, { align: "center" });
    doc.text(`Page ${pg} of ${totalPagesD}`, W - mr, H - 8, { align: "right" });
    doc.setTextColor(0, 0, 0);
  }

  return Buffer.from(doc.output("arraybuffer"));
}
