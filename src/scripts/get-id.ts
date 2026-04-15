import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const item = await prisma.item.findFirst();
  console.log(item?.id);
}
main().finally(() => prisma.$disconnect());
