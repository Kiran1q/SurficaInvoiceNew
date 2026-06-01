import { prisma } from "@/lib/prisma";
import { getFiscalYear } from "@/lib/utils";

const PREFIX_MAP: Record<string, string> = {
  ENQUIRY: "ENQ",
  QUOTATION: "QT",
  PI: "PI",
  WORKORDER: "WO",
  DISPATCH: "DN",
  INVOICE: "INV",
};

export async function generateDocumentNumber(type: string): Promise<string> {
  const prefix = PREFIX_MAP[type] ?? type;
  const year = getFiscalYear();

  const seq = await prisma.documentSequence.upsert({
    where: { prefix_year: { prefix, year } },
    update: { sequence: { increment: 1 } },
    create: { prefix, year, sequence: 1 },
  });

  const padded = String(seq.sequence).padStart(3, "0");
  return `${prefix}/${year}/${padded}`;
}
