import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkUserStore() {
  try {
    const user = await prisma.user.findUnique({
      where: { email: 'test@example.com' },
      include: {
        ownedStores: {
          select: {
            id: true,
            name: true,
            subdomain: true,
            status: true,
          },
        },
      },
    });

    if (!user) {
      console.log('❌ User not found');
      return;
    }

    console.log('✅ User found:');
    console.log('   Email:', user.email);
    console.log('   Role:', user.role);
    console.log('   Owned Stores:', user.ownedStores.length);
    
    if (user.ownedStores.length > 0) {
      console.log('\n📦 Stores:');
      user.ownedStores.forEach((store, index) => {
        console.log(`   ${index + 1}. ${store.name} (${store.subdomain}) - ${store.status}`);
      });
    } else {
      console.log('\n⚠️  User has no stores. Creating one...');
      
      const store = await prisma.store.create({
        data: {
          name: 'Test Store',
          subdomain: 'teststore',
          ownerId: user.id,
          status: 'ACTIVE',
        },
      });
      
      console.log('✅ Store created:', store.name, '(' + store.subdomain + ')');
    }
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUserStore();
