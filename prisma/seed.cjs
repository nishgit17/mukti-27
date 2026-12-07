const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  await prisma.event.upsert({
    where: { slug: "showdownn-2-0" },
    update: {},
    create: {
      slug: "showdownn-2-0",
      name: "Showdownn 2.0",
      registrationFeePaise: 25000,
      merchUnitPricePaise: 35000,
      registrationOpen: true,
    },
  });
}

main()
  .catch((error) => {
    console.error("Failed to seed the Showdownn event.", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
