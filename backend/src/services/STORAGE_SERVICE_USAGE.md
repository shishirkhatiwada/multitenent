# Storage Service Usage Guide

## Overview
The Storage Service provides image upload and management functionality using Cloudinary as the storage provider.

## Features
- Upload single or multiple images
- Delete images from Cloudinary
- Generate optimized image URLs with transformations
- Automatic image optimization (quality, format, size)

## API Endpoints

### Upload Product Image
```
POST /api/v1/products/:id/images
```

**Headers:**
- `Authorization: Bearer <access_token>`
- `Content-Type: multipart/form-data`

**Body (form-data):**
- `image`: Image file (required)
- `altText`: Alternative text for the image (optional)

**Response:**
```json
{
  "success": true,
  "message": "Image uploaded successfully",
  "data": {
    "id": "image_id",
    "productId": "product_id",
    "url": "https://res.cloudinary.com/.../image.jpg",
    "altText": "Product image",
    "position": 0,
    "publicId": "products/store_id/product_id/xyz123",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Delete Product Image
```
DELETE /api/v1/products/:id/images/:imageId
```

**Headers:**
- `Authorization: Bearer <access_token>`

**Response:**
```json
{
  "success": true,
  "message": "Image deleted successfully",
  "data": null
}
```

## Storage Service Methods

### uploadImage(file, folder, publicId?)
Uploads an image to Cloudinary with automatic optimization.

**Parameters:**
- `file`: Buffer or base64 string
- `folder`: Cloudinary folder path (default: 'products')
- `publicId`: Optional custom public ID

**Returns:**
```typescript
{
  url: string;
  publicId: string;
  secureUrl: string;
}
```

### deleteImage(publicId)
Deletes an image from Cloudinary.

**Parameters:**
- `publicId`: The public ID of the image to delete

**Returns:**
```typescript
{
  result: string; // 'ok' or 'not found'
}
```

### generateOptimizedUrl(publicId, options?)
Generates an optimized image URL with transformations.

**Parameters:**
- `publicId`: The public ID of the image
- `options`: Transformation options
  - `width`: Image width (default: 800)
  - `height`: Image height (default: 800)
  - `crop`: Crop mode (default: 'limit')
  - `quality`: Image quality (default: 'auto')
  - `format`: Image format (default: 'auto')

**Returns:** Optimized image URL string

### uploadMultipleImages(files, folder)
Uploads multiple images in parallel.

**Parameters:**
- `files`: Array of Buffers or base64 strings
- `folder`: Cloudinary folder path (default: 'products')

**Returns:** Array of upload results

### deleteMultipleImages(publicIds)
Deletes multiple images in parallel.

**Parameters:**
- `publicIds`: Array of public IDs to delete

**Returns:** Array of deletion results

## Configuration

The service uses the following environment variables:
- `CLOUDINARY_CLOUD_NAME`: Your Cloudinary cloud name
- `CLOUDINARY_API_KEY`: Your Cloudinary API key
- `CLOUDINARY_API_SECRET`: Your Cloudinary API secret

## Image Optimization

All uploaded images are automatically optimized with:
- Maximum dimensions: 1200x1200 (maintains aspect ratio)
- Quality: Auto (Cloudinary determines optimal quality)
- Format: Auto (Cloudinary serves best format for browser)

## Error Handling

The service throws errors for:
- Upload failures
- Delete failures
- Invalid file types
- Missing configuration

All errors include descriptive messages for debugging.

## Testing with cURL

### Upload Image
```bash
curl -X POST http://localhost:5000/api/v1/products/{product_id}/images \
  -H "Authorization: Bearer {access_token}" \
  -F "image=@/path/to/image.jpg" \
  -F "altText=Product image"
```

### Delete Image
```bash
curl -X DELETE http://localhost:5000/api/v1/products/{product_id}/images/{image_id} \
  -H "Authorization: Bearer {access_token}"
```

## Notes

- Maximum file size: 5MB
- Supported formats: All image formats (jpg, png, gif, webp, etc.)
- Images are stored in Cloudinary folders: `products/{storeId}/{productId}/`
- Image position is automatically assigned based on existing image count
- Deleting an image removes it from both Cloudinary and the database
