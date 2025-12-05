# Theme Management Module

This module handles theme management for the eCommerce SaaS platform, allowing store owners to customize their storefront appearance.

## Features

- **Theme Selection**: Store owners can choose from predefined themes
- **Theme Application**: Apply themes to stores with immediate effect
- **Theme Settings**: Customize hero images, colors, and custom CSS
- **Default Themes**: Three default themes (Modern, Classic, Bold) are available

## API Endpoints

### Public Endpoints

#### GET /api/v1/themes
Get all available themes.

**Response:**
```json
{
  "success": true,
  "message": "Themes retrieved successfully",
  "data": [
    {
      "id": "theme_id",
      "name": "Modern",
      "description": "A clean and modern theme with minimalist design",
      "previewUrl": null,
      "isDefault": true,
      "config": {
        "layout": "grid",
        "headerStyle": "centered",
        "footerStyle": "minimal",
        "productCardStyle": "modern",
        "typography": {
          "headingFont": "Inter",
          "bodyFont": "Inter"
        }
      },
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

#### GET /api/v1/themes/:id
Get a specific theme by ID.

**Response:**
```json
{
  "success": true,
  "message": "Theme retrieved successfully",
  "data": {
    "id": "theme_id",
    "name": "Modern",
    "description": "A clean and modern theme with minimalist design",
    "previewUrl": null,
    "isDefault": true,
    "config": { ... },
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Protected Endpoints (Store Owner)

#### POST /api/v1/themes/:id/apply
Apply a theme to the authenticated store.

**Headers:**
- `Authorization: Bearer <token>`
- Requires tenant context (subdomain)

**Response:**
```json
{
  "success": true,
  "message": "Theme applied successfully",
  "data": {
    "themeId": "theme_id",
    "storeId": "store_id"
  }
}
```

#### GET /api/v1/themes/settings
Get theme settings for the authenticated store.

**Headers:**
- `Authorization: Bearer <token>`
- Requires tenant context (subdomain)

**Response:**
```json
{
  "success": true,
  "message": "Theme settings retrieved successfully",
  "data": {
    "id": "settings_id",
    "storeId": "store_id",
    "heroImage": "https://example.com/hero.jpg",
    "colors": {
      "primary": "#000000",
      "secondary": "#ffffff"
    },
    "customCSS": ".custom { color: red; }",
    "config": { ... },
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "store": {
      "id": "store_id",
      "name": "My Store",
      "theme": { ... }
    }
  }
}
```

#### PATCH /api/v1/themes/settings
Update theme settings for the authenticated store.

**Headers:**
- `Authorization: Bearer <token>`
- Requires tenant context (subdomain)

**Request Body:**
```json
{
  "heroImage": "https://example.com/new-hero.jpg",
  "colors": {
    "primary": "#ff0000",
    "secondary": "#00ff00"
  },
  "customCSS": ".custom { color: blue; }",
  "config": {
    "customSetting": "value"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Theme settings updated successfully",
  "data": { ... }
}
```

#### POST /api/v1/themes/settings/hero-image
Update hero image for the authenticated store.

**Headers:**
- `Authorization: Bearer <token>`
- Requires tenant context (subdomain)

**Request Body:**
```json
{
  "heroImage": "https://example.com/hero.jpg"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Hero image updated successfully",
  "data": { ... }
}
```

#### PATCH /api/v1/themes/settings/colors
Update theme colors for the authenticated store.

**Headers:**
- `Authorization: Bearer <token>`
- Requires tenant context (subdomain)

**Request Body:**
```json
{
  "colors": {
    "primary": "#000000",
    "secondary": "#ffffff",
    "accent": "#ff0000"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Theme colors updated successfully",
  "data": { ... }
}
```

#### PATCH /api/v1/themes/settings/custom-css
Update custom CSS for the authenticated store.

**Headers:**
- `Authorization: Bearer <token>`
- Requires tenant context (subdomain)

**Request Body:**
```json
{
  "customCSS": ".custom-class { color: red; font-size: 16px; }"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Custom CSS updated successfully",
  "data": { ... }
}
```

## Default Themes

The module provides three default themes:

### 1. Modern (Default)
- Clean and minimalist design
- Grid layout
- Centered header
- Minimal footer
- Modern product cards
- Typography: Inter font

### 2. Classic
- Traditional eCommerce layout
- Sidebar layout
- Traditional header
- Detailed footer
- Classic product cards
- Typography: Georgia/Arial

### 3. Bold
- Vibrant with bold colors
- Full-width layout
- Overlay header
- Compact footer
- Bold product cards
- Typography: Montserrat/Open Sans

## Database Models

### Theme
```prisma
model Theme {
  id          String    @id @default(cuid())
  name        String
  description String?
  previewUrl  String?
  isDefault   Boolean   @default(false)
  config      Json      // Default theme configuration
  createdAt   DateTime  @default(now())
  
  stores      Store[]
}
```

### ThemeSettings
```prisma
model ThemeSettings {
  id          String    @id @default(cuid())
  storeId     String    @unique
  store       Store     @relation(fields: [storeId], references: [id], onDelete: Cascade)
  heroImage   String?
  colors      Json      // {primary: "#000", secondary: "#fff"}
  customCSS   String?   @db.Text
  config      Json      // Theme-specific settings
  updatedAt   DateTime  @updatedAt
}
```

## Service Methods

### `getAllThemes()`
Get all available themes ordered by default status and name.

### `getThemeById(themeId: string)`
Get a specific theme by ID.

### `applyTheme(storeId: string, themeId: string)`
Apply a theme to a store. This updates the store's themeId and initializes/updates theme settings with the theme's default config.

### `getThemeSettings(storeId: string)`
Get theme settings for a store, including the store and theme information.

### `updateThemeSettings(storeId: string, data: UpdateThemeSettingsDto)`
Update theme settings for a store. Creates settings if they don't exist.

### `updateHeroImage(storeId: string, heroImageUrl: string)`
Update the hero image for a store.

### `updateColors(storeId: string, colors: any)`
Update theme colors for a store.

### `updateCustomCSS(storeId: string, customCSS: string)`
Update custom CSS for a store.

### `createDefaultThemes()`
Create the three default themes in the database. This should be called during initial setup/seeding.

## Usage Example

### Applying a Theme
```typescript
// In your seed script or setup
import { themeService } from './modules/themes';

// Create default themes
await themeService.createDefaultThemes();

// Apply a theme to a store
await themeService.applyTheme('store_id', 'theme_id');
```

### Customizing Theme Settings
```typescript
// Update colors
await themeService.updateColors('store_id', {
  primary: '#ff0000',
  secondary: '#00ff00',
  accent: '#0000ff'
});

// Update hero image
await themeService.updateHeroImage('store_id', 'https://example.com/hero.jpg');

// Update custom CSS
await themeService.updateCustomCSS('store_id', '.custom { color: red; }');
```

## Requirements Validation

This module implements the following requirements from the design document:

- **Requirement 11.1**: Theme selection and application
- **Requirement 11.2**: Hero image upload and management
- **Requirement 11.3**: Theme color customization
- **Requirement 11.4**: Custom CSS injection
- **Requirement 11.5**: Default themes initialization

## Correctness Properties

The module supports the following correctness properties:

- **Property 41**: Theme application immediacy - When a theme is selected, the storefront reflects the new theme on next page load
- **Property 42**: Theme color persistence - When theme colors are changed, the new colors are persisted and applied to storefront
- **Property 43**: Custom CSS injection - Custom CSS input is included in all storefront pages

## Testing

To test the theme module:

1. Create default themes:
```bash
# In your seed script
npm run prisma:seed
```

2. Test theme endpoints:
```bash
# Get all themes
curl http://localhost:4000/api/v1/themes

# Apply a theme (requires authentication and tenant context)
curl -X POST http://store.localhost:4000/api/v1/themes/:id/apply \
  -H "Authorization: Bearer <token>"

# Update theme settings
curl -X PATCH http://store.localhost:4000/api/v1/themes/settings \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"colors": {"primary": "#ff0000"}}'
```

## Notes

- Theme settings are automatically created when a theme is applied to a store
- If theme settings don't exist when updating, they will be created automatically
- All theme customization endpoints require authentication and tenant context
- Theme listing endpoints are public and don't require authentication
- Custom CSS should be sanitized on the frontend to prevent XSS attacks
