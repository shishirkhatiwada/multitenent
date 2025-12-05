# 🚀 Deployment Guide - Multi-Tenant E-commerce Platform

## Overview

Your platform supports **multi-tenant architecture** where each store gets its own subdomain. Here's how it works in different environments:

---

## 🏠 Development (Current Setup)

### URLs:
- **Dashboard**: `http://localhost:3000/dashboard`
- **Storefront**: `http://localhost:3000/`
- **Backend API**: `http://localhost:4000/api/v1`

### How It Works:
- No subdomain routing (localhost limitation)
- Uses authenticated user's store data
- All features work, just without subdomain isolation
- Perfect for development and testing

### What You See:
✅ Your products, categories, collections  
✅ Your store theme and settings  
✅ Dashboard with all features  
✅ Storefront preview  

---

## 🌐 Production (After Hosting)

### Architecture:

```
Main Domain: yourdomain.com
├── Landing page (marketing site)
├── /login - User authentication
├── /register - Store creation
└── /dashboard - Store management

Store Subdomains: {subdomain}.yourdomain.com
├── test-store.yourdomain.com - Test Store's storefront
├── fashion-shop.yourdomain.com - Fashion Shop's storefront
└── tech-store.yourdomain.com - Tech Store's storefront

Custom Domains (optional):
└── www.customstore.com - Points to a specific store
```

### How Subdomains Work:

1. **Store Registration**:
   ```
   User registers → Chooses subdomain "test-store"
   → Store created with subdomain field
   → Accessible at test-store.yourdomain.com
   ```

2. **Subdomain Routing**:
   ```
   Request to test-store.yourdomain.com
   → Backend extracts "test-store" from hostname
   → Looks up store in database
   → Returns only that store's data
   ```

3. **Data Isolation**:
   - Each subdomain shows only its store's products
   - Themes are store-specific
   - Orders, customers, analytics are isolated
   - Complete multi-tenancy

---

## 📦 Deployment Steps

### 1. **Choose Hosting Provider**

**Recommended Options:**

**Option A: Vercel (Frontend) + Railway/Render (Backend)**
- ✅ Easy subdomain setup
- ✅ Automatic SSL certificates
- ✅ Good for Next.js
- ✅ Free tier available

**Option B: DigitalOcean/AWS/GCP**
- ✅ Full control
- ✅ Better for scaling
- ✅ More configuration required

**Option C: Heroku**
- ✅ Simple deployment
- ✅ Good for Node.js
- ⚠️ More expensive

---

### 2. **DNS Configuration**

After buying your domain (e.g., `mystore-platform.com`):

```dns
# Main domain
A     @              -> Your server IP (e.g., 123.45.67.89)

# Wildcard for all subdomains
A     *              -> Your server IP (e.g., 123.45.67.89)

# Or specific subdomains
CNAME test-store     -> mystore-platform.com
CNAME fashion-shop   -> mystore-platform.com
```

**Wildcard DNS** (`*`) is crucial - it routes all subdomains to your server.

---

### 3. **Environment Variables**

**Backend (.env):**
```env
# Production
NODE_ENV=production
PORT=4000

# Database
DATABASE_URL=postgresql://user:password@host:5432/dbname

# Domain
MAIN_DOMAIN=mystore-platform.com
FRONTEND_URL=https://mystore-platform.com

# CORS
CORS_ORIGIN=https://mystore-platform.com,https://*.mystore-platform.com

# JWT
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-refresh-secret
JWT_REFRESH_EXPIRES_IN=30d

# Other services...
```

**Frontend (.env.local):**
```env
NEXT_PUBLIC_API_URL=https://api.mystore-platform.com/api/v1
NEXT_PUBLIC_MAIN_DOMAIN=mystore-platform.com
```

---

### 4. **Backend Deployment**

The tenant middleware is already implemented! It:
- ✅ Extracts subdomain from hostname
- ✅ Looks up store in database
- ✅ Attaches store context to requests
- ✅ Handles localhost for development
- ✅ Returns 404 for non-existent stores
- ✅ Blocks suspended stores

**No code changes needed!**

---

### 5. **Frontend Deployment**

**Next.js Configuration:**

Update `next.config.js`:
```javascript
module.exports = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'https://api.mystore-platform.com/api/:path*',
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
        ],
      },
    ];
  },
};
```

---

### 6. **SSL Certificates**

**Option A: Let's Encrypt (Free)**
```bash
# Install certbot
sudo apt-get install certbot

# Get wildcard certificate
sudo certbot certonly --manual --preferred-challenges dns \
  -d mystore-platform.com -d *.mystore-platform.com
```

**Option B: Cloudflare (Recommended)**
- ✅ Free SSL
- ✅ CDN included
- ✅ DDoS protection
- ✅ Easy wildcard setup

---

## 🔄 How Data Flows in Production

### Storefront Request Flow:

```
1. User visits: test-store.mystore-platform.com
   ↓
2. DNS resolves to your server
   ↓
3. Next.js receives request
   ↓
4. Frontend calls API: /api/v1/storefront/products
   ↓
5. Backend tenant middleware:
   - Extracts "test-store" from hostname
   - Finds store in database
   - Attaches storeId to request
   ↓
6. API returns only test-store's products
   ↓
7. Frontend displays products with test-store's theme
```

### Dashboard Request Flow:

```
1. User visits: mystore-platform.com/dashboard
   ↓
2. User logs in
   ↓
3. JWT token includes user's storeId
   ↓
4. All API calls include auth token
   ↓
5. Backend uses storeId from token
   ↓
6. Returns only that user's store data
```

---

## 🧪 Testing Subdomains Locally

You can test subdomains on localhost:

### 1. **Edit Hosts File**

**Windows**: `C:\Windows\System32\drivers\etc\hosts`  
**Mac/Linux**: `/etc/hosts`

Add:
```
127.0.0.1  test-store.localhost
127.0.0.1  fashion-shop.localhost
```

### 2. **Update Frontend Config**

```javascript
// next.config.js
module.exports = {
  async rewrites() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: '(?<subdomain>.*).localhost',
          },
        ],
        destination: '/storefront/:path*',
      },
    ];
  },
};
```

### 3. **Test**
- Visit: `http://test-store.localhost:3000`
- Should show test-store's products

---

## 📊 Database Considerations

### Store Table:
```sql
CREATE TABLE Store (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  subdomain       TEXT UNIQUE NOT NULL,  -- "test-store"
  customDomain    TEXT UNIQUE,           -- "www.customstore.com"
  ownerId         TEXT NOT NULL,
  status          TEXT DEFAULT 'ACTIVE',
  ...
);
```

### Key Points:
- ✅ `subdomain` is unique (no duplicates)
- ✅ `customDomain` is optional
- ✅ `status` controls store access
- ✅ All data is linked via `storeId`

---

## 🎯 Production Checklist

### Before Launch:
- [ ] Buy domain name
- [ ] Set up DNS with wildcard
- [ ] Deploy backend with production DB
- [ ] Deploy frontend
- [ ] Configure SSL certificates
- [ ] Set environment variables
- [ ] Test subdomain routing
- [ ] Test store isolation
- [ ] Set up monitoring
- [ ] Configure backups

### After Launch:
- [ ] Create your first store
- [ ] Test subdomain access
- [ ] Verify data isolation
- [ ] Test custom domain (if using)
- [ ] Monitor performance
- [ ] Set up analytics

---

## 🔒 Security Notes

### Already Implemented:
✅ Tenant isolation via middleware  
✅ JWT authentication  
✅ RBAC (Role-Based Access Control)  
✅ Store status checks  
✅ Input validation  

### Additional Recommendations:
- Use HTTPS only in production
- Enable rate limiting
- Set up CORS properly
- Use environment variables for secrets
- Regular security audits
- Database backups

---

## 💡 Key Takeaways

### Development:
- Works on localhost without subdomains
- Uses authenticated user's store
- All features functional

### Production:
- Each store gets unique subdomain
- Complete data isolation
- Scalable multi-tenant architecture
- Professional storefront URLs

### The System is Ready:
- ✅ Backend middleware implemented
- ✅ Database schema supports multi-tenancy
- ✅ Frontend can handle subdomains
- ✅ Just needs hosting and DNS setup

---

## 🆘 Common Issues

### Issue: Subdomain not working
**Solution**: Check DNS propagation (can take 24-48 hours)

### Issue: SSL certificate errors
**Solution**: Ensure wildcard certificate covers `*.yourdomain.com`

### Issue: CORS errors
**Solution**: Update CORS_ORIGIN to include wildcard subdomains

### Issue: Wrong store data showing
**Solution**: Check tenant middleware is applied to routes

---

## 📚 Resources

- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [Vercel Wildcard Domains](https://vercel.com/docs/concepts/projects/domains/wildcard-domains)
- [Let's Encrypt Wildcard](https://letsencrypt.org/docs/challenge-types/#dns-01-challenge)
- [Cloudflare Setup](https://www.cloudflare.com/learning/dns/glossary/what-is-a-dns-a-record/)

---

## 🎉 Summary

**Your platform is production-ready!** The multi-tenant architecture is fully implemented. Once you deploy and configure DNS:

1. **Main site**: `mystore-platform.com` - Landing, login, dashboard
2. **Store 1**: `test-store.mystore-platform.com` - Test Store's shop
3. **Store 2**: `fashion.mystore-platform.com` - Fashion Store's shop
4. **Store N**: `{any-subdomain}.mystore-platform.com` - Any store's shop

Each store is completely isolated with its own products, theme, and customers! 🚀
