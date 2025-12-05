import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function resetTestUser() {
  try {
    const email = 'test@example.com';
    const password = 'Test123!@#';
    
    console.log('🔄 Resetting test user password...\n');
    
    // Delete existing user and their stores
    const existingUser = await prisma.user.findUnique({
      where: { email },
      include: { ownedStores: true },
    });

    if (existingUser) {
      console.log('🗑️  Deleting existing user and stores...');
      
      // Delete stores first (due to foreign key constraints)
      for (const store of existingUser.ownedStores) {
        await prisma.store.delete({ where: { id: store.id } });
        console.log(`   ✅ Deleted store: ${store.name}`);
      }
      
      // Delete user
      await prisma.user.delete({ where: { id: existingUser.id } });
      console.log('   ✅ Deleted user\n');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: 'STORE_OWNER',
        emailVerified: true,
      },
    });

    console.log('✅ User created:');
    console.log('   Email:', email);
    console.log('   Password:', password);
    console.log('   Role:', user.role);
    console.log('');

    // Create store
    const store = await prisma.store.create({
      data: {
        name: 'Test Store',
        subdomain: 'teststore',
        ownerId: user.id,
        status: 'ACTIVE',
      },
    });

    console.log('✅ Store created:');
    console.log('   Name:', store.name);
    console.log('   Subdomain:', store.subdomain);
    console.log('   ID:', store.id);
    console.log('');
    console.log('🎉 Test user is ready to use!');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

resetTestUser();
