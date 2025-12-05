import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkProducts() {
  try {
    console.log('🔍 Checking products in database...\n');
    
    const products = await prisma.product.findMany({
      include: {
        variants: true,
        images: true,
        category: true,
        store: {
          select: {
            id: true,
            name: true,
            subdomain: true,
          },
        },
      },
    });

    console.log(`📦 Total products: ${products.length}\n`);

    if (products.length === 0) {
      console.log('⚠️  No products found in database');
    } else {
      products.forEach((product, index) => {
        console.log(`${index + 1}. ${product.title}`);
        console.log(`   ID: ${product.id}`);
        console.log(`   Store: ${product.store.name} (${product.store.subdomain})`);
        console.log(`   Status: ${product.status}`);
        console.log(`   Category: ${product.category?.name || 'None'}`);
        console.log(`   Variants: ${product.variants.length}`);
        console.log(`   Images: ${product.images.length}`);
        console.log('');
      });
    }
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkProducts();
