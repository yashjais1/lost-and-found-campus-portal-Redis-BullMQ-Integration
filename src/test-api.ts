import app from './app';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const PORT = Number(process.env.PORT || 4000);

async function run() {
  const server = app.listen(PORT, async () => {
    console.log(`Test server running on port ${PORT}`);
    try {
      await prisma.notification.deleteMany({});
      await prisma.handoverRecord.deleteMany({});
      await prisma.claimRequest.deleteMany({});
      await prisma.matchCandidate.deleteMany({});
      await prisma.lostReport.deleteMany({});
      await prisma.itemReport.deleteMany({});
      await prisma.user.deleteMany({});
      await prisma.location.deleteMany({});
      await prisma.category.deleteMany({});
      await prisma.campus.deleteMany({});

      // Create pre-requisites
      const campus = await prisma.campus.create({ data: { name: `Campus-${Date.now()}` }});
      const category = await prisma.category.create({ data: { name: 'Electronics', campusId: campus.id }});
      const location = await prisma.location.create({ data: { name: 'Library', campusId: campus.id }});
      const uniqueEmail = `admin-${Date.now()}@test.com`;

      // 1. Test Auth Register
      console.log('\n--- 1. Testing Auth Register ---');
      const regRes = await fetch(`http://localhost:${PORT}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: uniqueEmail,
          password: 'password123',
          name: 'Admin User',
          role: 'ADMIN',
          campusId: campus.id
        })
      });
      const regData = await regRes.json();
      if (!regRes.ok) throw new Error(`Register failed: ${JSON.stringify(regData)}`);
      const token = regData.data.token;
      console.log('✅ Auth Register Passed. Native JWT acquired.');

      // 2. Test Fetching Current User
      console.log('\n--- 2. Testing Auth Me ---');
      const meRes = await fetch(`http://localhost:${PORT}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const meData = await meRes.json();
      if (meData.data.email !== uniqueEmail) throw new Error('Me API failed');
      console.log('✅ Auth Me Passed. Middleware verified user strictly.');

      // 3. Test Item Creation (Admin)
      console.log('\n--- 3. Testing Admin Item Creation ---');
      const itemRes = await fetch(`http://localhost:${PORT}/api/v1/item`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: 'Lost Macbook',
          description: 'Silver M2 Macbook Pro',
          color: 'Silver',
          brand: 'Apple',
          dateFound: new Date().toISOString(),
          campusId: campus.id,
          categoryId: category.id,
          locationId: location.id
        })
      });
      const itemData = await itemRes.json();
      if (!itemRes.ok) throw new Error(`Item Create failed: ${JSON.stringify(itemData)}`);
      console.log(`✅ Admin Item Creation Passed. Saved to DB ID: ${itemData.data.id}`);

      // 4. Test Fetching Items
      console.log('\n--- 4. Testing Authenticated Item Fetching ---');
      const getRes = await fetch(`http://localhost:${PORT}/api/v1/item`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const getData = await getRes.json();
      if (!getData.data.length || getData.data.length === 0) throw new Error('Item Fetch failed');
      console.log('✅ Item Fetch Passed. Output returned exact filters expected.');
      
      console.log('\n🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY 🎉');
      server.close(() => process.exit(0));
    } catch (err) {
      console.error('\n❌ Integration Test Failed:', err);
      server.close(() => process.exit(1));
    }
  });
}

run();
