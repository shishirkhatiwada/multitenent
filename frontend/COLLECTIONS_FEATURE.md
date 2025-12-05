# Collections Management Feature

## Overview
Complete collections management system for organizing products into curated groups.

## Features

### 1. Collections List Page (`/dashboard/collections`)
- View all collections in a grid layout
- Search collections by name
- See product count for each collection
- Quick edit and delete actions
- Empty state with call-to-action

### 2. Create Collection (`/dashboard/collections/new`)
- Create new collection with name and description
- Auto-generated URL-friendly slug
- Add products during creation
- Product search and selection
- Visual product preview with images and prices

### 3. Edit Collection (`/dashboard/collections/[id]/edit`)
- Update collection name and description
- Add/remove products
- Reorder products (via position)
- Product search interface
- Save changes with validation

## API Integration

### Backend Endpoints
- `GET /api/v1/collections` - List all collections
- `POST /api/v1/collections` - Create collection
- `GET /api/v1/collections/:id` - Get single collection
- `PATCH /api/v1/collections/:id` - Update collection
- `DELETE /api/v1/collections/:id` - Delete collection
- `POST /api/v1/collections/:id/products` - Add product
- `DELETE /api/v1/collections/:id/products/:productId` - Remove product

### Frontend API Client
Located in `frontend/lib/api.ts`:
```typescript
collectionsApi.getAll()
collectionsApi.getById(id)
collectionsApi.create(data)
collectionsApi.update(id, data)
collectionsApi.delete(id)
collectionsApi.addProduct(id, productId)
collectionsApi.removeProduct(id, productId)
```

## Database Schema
```prisma
model Collection {
  id          String              @id @default(cuid())
  storeId     String
  store       Store               @relation(fields: [storeId], references: [id])
  name        String
  slug        String              // Auto-generated
  description String?
  createdAt   DateTime            @default(now())
  products    ProductCollection[]
}

model ProductCollection {
  productId     String
  product       Product
  collectionId  String
  collection    Collection
  position      Int         @default(0)
}
```

## UI Components Used
- Button
- Input
- Label
- Textarea
- Lucide Icons (Plus, Search, Edit, Trash2, Package, ArrowLeft, X)

## Navigation
Collections link is available in the dashboard sidebar under "Catalog" section.

## Features Implemented
✅ List all collections with product counts
✅ Create new collections
✅ Edit existing collections
✅ Delete collections
✅ Add products to collections
✅ Remove products from collections
✅ Search collections
✅ Search products when adding
✅ Auto-generated slugs
✅ Responsive design
✅ Loading states
✅ Error handling
✅ Empty states

## Future Enhancements
- Drag-and-drop product reordering
- Bulk product operations
- Collection templates
- Featured collections
- Collection analytics
- Duplicate collection
- Collection images/banners
