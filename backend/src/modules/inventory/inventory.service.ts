import { prisma } from '../../config/database';
import { emailService } from '../../services/email.service';

export interface InventoryDeductionItem {
  variantId: string;
  quantity: number;
}

export interface InventoryUpdateData {
  variantId: string;
  change: number;
  reason: string;
  userId?: string;
}

export class InventoryService {
  /**
   * Deduct inventory for multiple variants within a transaction
   * This ensures atomicity - either all deductions succeed or none do
   */
  async deductInventory(
    items: InventoryDeductionItem[],
    reason: string,
    userId?: string
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      for (const item of items) {
        // Lock the variant row for update to prevent race conditions
        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
          select: { id: true, inventory: true, sku: true },
        });

        if (!variant) {
          throw new Error(`Variant ${item.variantId} not found`);
        }

        // Check if sufficient inventory is available
        if (variant.inventory < item.quantity) {
          throw new Error(
            `Insufficient inventory for variant ${variant.sku}. Available: ${variant.inventory}, Required: ${item.quantity}`
          );
        }

        // Decrement inventory
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: {
            inventory: {
              decrement: item.quantity,
            },
          },
        });

        // Create inventory log entry
        await tx.inventoryLog.create({
          data: {
            variantId: item.variantId,
            change: -item.quantity,
            reason,
            userId,
          },
        });

        // Check if inventory is now low and send alert
        const newInventory = variant.inventory - item.quantity;
        const LOW_STOCK_THRESHOLD = 10;
        
        if (newInventory <= LOW_STOCK_THRESHOLD && newInventory > 0) {
          // Get product and store details for email
          const variantDetails = await tx.productVariant.findUnique({
            where: { id: item.variantId },
            include: {
              product: {
                include: {
                  store: {
                    include: {
                      owner: {
                        select: {
                          email: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          });

          if (variantDetails?.product.store.owner?.email) {
            // Send low stock alert email asynchronously
            emailService.sendLowStockAlert(
              {
                productName: variantDetails.product.title,
                variantTitle: variantDetails.title,
                currentStock: newInventory,
                sku: variantDetails.sku,
                storeOwnerName: variantDetails.product.store.owner.email.split('@')[0],
              },
              variantDetails.product.store.owner.email
            ).catch((error) => {
              console.error('Failed to send low stock alert email:', error);
            });
          }
        }
      }
    });
  }

  /**
   * Restore inventory for multiple variants (e.g., after order cancellation)
   */
  async restoreInventory(
    items: InventoryDeductionItem[],
    reason: string,
    userId?: string
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      for (const item of items) {
        // Verify variant exists
        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
          select: { id: true, sku: true },
        });

        if (!variant) {
          throw new Error(`Variant ${item.variantId} not found`);
        }

        // Increment inventory
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: {
            inventory: {
              increment: item.quantity,
            },
          },
        });

        // Create inventory log entry
        await tx.inventoryLog.create({
          data: {
            variantId: item.variantId,
            change: item.quantity,
            reason,
            userId,
          },
        });
      }
    });
  }

  /**
   * Update inventory for a single variant with logging
   */
  async updateInventory(data: InventoryUpdateData): Promise<void> {
    await prisma.$transaction(async (tx) => {
      // Get current inventory
      const variant = await tx.productVariant.findUnique({
        where: { id: data.variantId },
        select: { id: true, inventory: true, sku: true },
      });

      if (!variant) {
        throw new Error(`Variant ${data.variantId} not found`);
      }

      // Calculate new inventory
      const newInventory = variant.inventory + data.change;

      // Prevent negative inventory
      if (newInventory < 0) {
        throw new Error(
          `Cannot update inventory for variant ${variant.sku}. Change would result in negative inventory: ${newInventory}`
        );
      }

      // Update inventory
      await tx.productVariant.update({
        where: { id: data.variantId },
        data: {
          inventory: newInventory,
        },
      });

      // Create inventory log entry
      await tx.inventoryLog.create({
        data: {
          variantId: data.variantId,
          change: data.change,
          reason: data.reason,
          userId: data.userId,
        },
      });
    });
  }

  /**
   * Check if variants have low stock based on threshold
   */
  async checkLowStock(storeId: string, threshold: number = 10): Promise<
    Array<{
      variantId: string;
      sku: string;
      productTitle: string;
      inventory: number;
    }>
  > {
    const lowStockVariants = await prisma.productVariant.findMany({
      where: {
        inventory: {
          lte: threshold,
          gt: 0, // Exclude out of stock items
        },
        product: {
          storeId,
        },
      },
      select: {
        id: true,
        sku: true,
        inventory: true,
        product: {
          select: {
            title: true,
          },
        },
      },
    });

    return lowStockVariants.map((variant) => ({
      variantId: variant.id,
      sku: variant.sku,
      productTitle: variant.product.title,
      inventory: variant.inventory,
    }));
  }

  /**
   * Mark variants as out of stock (inventory = 0)
   * Returns list of variant IDs that were marked as out of stock
   */
  async markOutOfStock(storeId: string): Promise<string[]> {
    // Find all variants with 0 inventory for the store
    const outOfStockVariants = await prisma.productVariant.findMany({
      where: {
        inventory: 0,
        product: {
          storeId,
        },
      },
      select: {
        id: true,
      },
    });

    return outOfStockVariants.map((v) => v.id);
  }

  /**
   * Get inventory logs for a variant
   */
  async getInventoryLogs(
    variantId: string,
    limit: number = 50
  ): Promise<
    Array<{
      id: string;
      change: number;
      reason: string;
      userId: string | null;
      createdAt: Date;
    }>
  > {
    const logs = await prisma.inventoryLog.findMany({
      where: { variantId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        id: true,
        change: true,
        reason: true,
        userId: true,
        createdAt: true,
      },
    });

    return logs;
  }

  /**
   * Get current inventory for a variant
   */
  async getVariantInventory(variantId: string): Promise<number> {
    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      select: { inventory: true },
    });

    if (!variant) {
      throw new Error(`Variant ${variantId} not found`);
    }

    return variant.inventory;
  }

  /**
   * Check if a variant is in stock
   */
  async isInStock(variantId: string): Promise<boolean> {
    const inventory = await this.getVariantInventory(variantId);
    return inventory > 0;
  }

  /**
   * Check if sufficient inventory is available for multiple items
   */
  async checkInventoryAvailability(
    items: InventoryDeductionItem[]
  ): Promise<{
    available: boolean;
    insufficientItems: Array<{
      variantId: string;
      sku: string;
      required: number;
      available: number;
    }>;
  }> {
    const insufficientItems: Array<{
      variantId: string;
      sku: string;
      required: number;
      available: number;
    }> = [];

    for (const item of items) {
      const variant = await prisma.productVariant.findUnique({
        where: { id: item.variantId },
        select: { inventory: true, sku: true },
      });

      if (!variant) {
        throw new Error(`Variant ${item.variantId} not found`);
      }

      if (variant.inventory < item.quantity) {
        insufficientItems.push({
          variantId: item.variantId,
          sku: variant.sku,
          required: item.quantity,
          available: variant.inventory,
        });
      }
    }

    return {
      available: insufficientItems.length === 0,
      insufficientItems,
    };
  }
}
