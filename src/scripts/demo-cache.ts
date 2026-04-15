import { ItemService } from '../modules/item/item.service';
import { CacheService } from '../services/cache/cache.service';
import { prisma } from '../config/prisma';
import { ensureRedisReady, closeRedisConnection } from '../services/cache/redis';

async function main() {
  console.log('🔄 Connecting to Redis and Database...');
  await ensureRedisReady('api');

  const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' }});
  if (!admin) throw new Error('No admin user found to execute request');

  const itemId = process.argv.slice(2).find(arg => !arg.startsWith('-'));

  console.log('\n=============================================');
  if (itemId) {
    console.log(`📦 Fetching Specific Item [${itemId}] from the Campus Portal`);
  } else {
    console.log('📦 Fetching All Items from the Campus Portal');
  }
  console.log('=============================================\n');

  const startTime = performance.now();
  
  let processedCount = 0;
  if (itemId) {
    const item = await ItemService.getItemById(itemId, admin);
    processedCount = 1;
  } else {
    const items = await ItemService.getItems({}, admin);
    processedCount = items.length;
  }
  
  const endTime = performance.now();
  const timeMs = endTime - startTime;

  console.log(`\n✅ Successfully processed ${processedCount} item(s)!`);
  
  console.log(`⏱️  Total Latency: \x1b[35m${timeMs.toFixed(2)} ms\x1b[0m\n`);
  
  if (timeMs > 1.5) {
    console.log('💡 Notice: That took a few milliseconds because the Database had to manually compile and index the data!');
    console.log('💡 Tip: Try running `npm run demo:cache` AGAIN right now to let Redis Cache intercept it seamlessly!');
  } else {
    console.log('⚡ WOW! Lightning fast! Redis successfully intercepted the request and bypassed the Database permanently!');
  }
}

main()
  .catch((error) => {
    console.error('❌ Demo failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await closeRedisConnection();
  });
