import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔍 Testing MongoDB Connection...');
  console.log('📡 DATABASE_URL:', process.env.DATABASE_URL);

  try {
    // Attempt a basic "Raw" command or a model operation
    await prisma.$connect();
    console.log('✅ Successfully connected to MongoDB via Prisma!');
    
    const userCount = await prisma.user.count();
    console.log(`📊 Users in database: ${userCount}`);
  } catch (error: any) {
    console.error('\x1b[31m❌ Connection failed!\x1b[0m');
    
    if (error.message.includes('Server selection timeout')) {
      console.log('\n🚩 SUGGESTION: Check your MongoDB Atlas IP Whitelist.');
      console.log('Your current IP might be blocked by the cluster.');
    } else if (error.message.includes('Authentication failed')) {
      console.log('\n🚩 SUGGESTION: Check your DATABASE_URL password and username.');
    } else {
      console.log('\nFull Error Log:', error);
    }
    
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
