import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function debugLogin() {
  try {
    const email = 'test@example.com';
    const password = 'Test123!@#';
    
    console.log('🔍 Debugging login for:', email);
    console.log('   Password:', password);
    console.log('');
    
    const user = await prisma.user.findUnique({
      where: { email },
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
    console.log('   ID:', user.id);
    console.log('   Email:', user.email);
    console.log('   Role:', user.role);
    console.log('   Stores:', user.ownedStores.length);
    console.log('');
    
    // Test password
    const isValid = await bcrypt.compare(password, user.passwordHash);
    console.log('🔐 Password check:', isValid ? '✅ VALID' : '❌ INVALID');
    console.log('');
    
    if (user.ownedStores.length > 0) {
      console.log('📦 Owned Stores:');
      user.ownedStores.forEach((store) => {
        console.log(`   - ${store.name} (${store.subdomain}) [${store.status}] - ID: ${store.id}`);
      });
    } else {
      console.log('⚠️  No stores found');
    }
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugLogin();
