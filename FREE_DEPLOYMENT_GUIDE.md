# 🆓 Free Deployment Guide - Complete Setup

## 🎯 Best Free Hosting Stack

### Recommended Setup (100% Free):

```
Frontend: Vercel (Free)
Backend: Render (Free)
Database: Neon PostgreSQL (Free)
File Storage: Cloudinary (Free)
Domain: Freenom (Free) or use Vercel's domain
```

---

## 📋 Step-by-Step Deployment

### 1️⃣ Database Setup (Neon PostgreSQL)

**Why Neon?**
- ✅ Free PostgreSQL database
- ✅ 0.5 GB storage (enough for testing)
- ✅ Serverless (auto-scales)
- ✅ No credit card required

**Steps:**

1. **Sign up**: Go to [neon.tech](https://neon.tech)
2. **Create Project**: Click "Create Project"
3. **Get Connection String**:
   ```
   postgresql://user:password@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
4. **Save it** - You'll need this for backend

---

### 2️⃣ Backend Deployment (Render)

**Why Render?**
- ✅ Free tier (750 hours/month)
- ✅ Auto-deploys from GitHub
- ✅ Built-in SSL
- ✅ Environment variables support

**Steps:**

#### A. Prepare Backend

1. **Create `render.yaml`** in backend folder:

```yaml
services:
  - type: web
    name: ecommerce-backend
    env: node
    region: oregon
    plan: free
    buildCommand: npm install && npx prisma generate && npx prisma migrate deploy
    startCommand: npm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: PORT
        value: 4000
      - key: DATABASE_URL
        sync: false
      - key: JWT_SECRET
        generateValue: true
      - key: JWT_REFRESH_SECRET
        generateValue: true
```

2. **Update `package.json`** scripts:

```json
{
  "scripts": {
    "start": "node dist/app.js",
    "build": "tsc",
    "dev": "nodemon src/app.ts",
    "postinstall": "npm run build"
  }
}
```

3. **Push to GitHub**:
```bash
cd backend
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/yourusername/ecommerce-backend.git
git push -u origin main
```

#### B. Deploy on Render

1. **Sign up**: Go to [render.com](https://render.com)
2. **New Web Service**: Click "New +" → "Web Service"
3. **Connect GitHub**: Authorize and select your backend repo
4. **Configure**:
   - Name: `ecommerce-backend`
   - Environment: `Node`
   - Build Command: `npm install && npx prisma generate && npx prisma migrate deploy`
   - Start Command: `npm start`
   - Plan: `Free`

5. **Environment Variables**:
   ```
   NODE_ENV=production
   PORT=4000
   DATABASE_URL=your-neon-connection-string
   JWT_SECRET=your-super-secret-key-min-32-chars
   JWT_REFRESH_SECRET=your-refresh-secret-key-min-32-chars
   JWT_EXPIRES_IN=7d
   JWT_REFRESH_EXPIRES_IN=30d
   CORS_ORIGIN=https://your-frontend.vercel.app
   ```

6. **Deploy**: Click "Create Web Service"

7. **Get URL**: After deployment, you'll get:
   ```
   https://ecommerce-backend.onrender.com
   ```

⚠️ **Important**: Free tier sleeps after 15 min of inactivity. First request takes ~30 seconds to wake up.

---

### 3️⃣ Frontend Deployment (Vercel)

**Why Vercel?**
- ✅ Made for Next.js
- ✅ Unlimited bandwidth
- ✅ Auto SSL
- ✅ Subdomain support
- ✅ Free custom domain

**Steps:**

#### A. Prepare Frontend

1. **Update `.env.local`**:
```env
NEXT_PUBLIC_API_URL=https://ecommerce-backend.onrender.com/api/v1
```

2. **Create `vercel.json`**:
```json
{
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "framework": "nextjs",
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://ecommerce-backend.onrender.com/api/v1/:path*"
    }
  ]
}
```

3. **Push to GitHub**:
```bash
cd frontend
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/yourusername/ecommerce-frontend.git
git push -u origin main
```

#### B. Deploy on Vercel

1. **Sign up**: Go to [vercel.com](https://vercel.com)
2. **Import Project**: Click "Add New" → "Project"
3. **Connect GitHub**: Select your frontend repo
4. **Configure**:
   - Framework Preset: `Next.js`
   - Root Directory: `./`
   - Build Command: `npm run build`
   - Output Directory: `.next`

5. **Environment Variables**:
   ```
   NEXT_PUBLIC_API_URL=https://ecommerce-backend.onrender.com/api/v1
   ```

6. **Deploy**: Click "Deploy"

7. **Get URL**: After deployment:
   ```
   https://your-project.vercel.app
   ```

---

### 4️⃣ Subdomain Setup (Vercel)

**Option A: Use Vercel's Free Subdomain**

1. Go to Project Settings → Domains
2. Add domain: `test-store.your-project.vercel.app`
3. Vercel automatically handles wildcard subdomains!

**Option B: Free Custom Domain (Freenom)**

1. **Get Free Domain**:
   - Go to [freenom.com](https://www.freenom.com)
   - Search for available `.tk`, `.ml`, `.ga`, `.cf`, or `.gq` domains
   - Register for free (1 year)

2. **Add to Vercel**:
   - Vercel → Project → Settings → Domains
   - Add your domain: `mystore.tk`
   - Follow DNS instructions

3. **Configure DNS** (in Freenom):
   ```
   Type    Name    Value
   A       @       76.76.21.21 (Vercel IP)
   CNAME   *       cname.vercel-dns.com
   ```

4. **Wait**: DNS propagation takes 1-24 hours

---

### 5️⃣ File Storage (Cloudinary)

**Why Cloudinary?**
- ✅ Free 25 GB storage
- ✅ Free 25 GB bandwidth/month
- ✅ Image optimization
- ✅ CDN included

**Steps:**

1. **Sign up**: Go to [cloudinary.com](https://cloudinary.com)
2. **Get Credentials**: Dashboard → Account Details
3. **Add to Backend** `.env`:
   ```
   CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=your-api-key
   CLOUDINARY_API_SECRET=your-api-secret
   ```

---

## 🔧 Post-Deployment Configuration

### 1. Update Backend CORS

In Render environment variables:
```
CORS_ORIGIN=https://your-project.vercel.app,https://*.your-project.vercel.app
```

### 2. Run Database Migrations

Render automatically runs migrations on deploy, but if needed:

```bash
# In Render Shell (Dashboard → Shell)
npx prisma migrate deploy
```

### 3. Create First User

Use the API directly:
```bash
curl -X POST https://ecommerce-backend.onrender.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "SecurePassword123!",
    "storeName": "My Test Store"
  }'
```

---

## 🎨 Alternative Free Options

### Option 2: Railway

**Pros:**
- ✅ $5 free credit/month
- ✅ PostgreSQL included
- ✅ Easier than Render

**Cons:**
- ⚠️ Requires credit card
- ⚠️ Limited free tier

**Deploy:**
```bash
# Install Railway CLI
npm i -g @railway/cli

# Login
railway login

# Deploy
railway up
```

### Option 3: Fly.io

**Pros:**
- ✅ Free tier (3 VMs)
- ✅ PostgreSQL included
- ✅ Global CDN

**Cons:**
- ⚠️ Requires credit card
- ⚠️ More complex setup

---

## 📊 Free Tier Limits

### Vercel (Frontend):
- ✅ Unlimited bandwidth
- ✅ 100 GB-hours compute
- ✅ 6,000 build minutes/month
- ✅ Unlimited projects

### Render (Backend):
- ✅ 750 hours/month (enough for 1 service)
- ✅ 512 MB RAM
- ✅ Sleeps after 15 min inactivity
- ⚠️ Cold starts (~30 seconds)

### Neon (Database):
- ✅ 0.5 GB storage
- ✅ 1 project
- ✅ Unlimited queries
- ⚠️ Auto-suspend after 5 min inactivity

### Cloudinary (Storage):
- ✅ 25 GB storage
- ✅ 25 GB bandwidth/month
- ✅ 25,000 transformations/month

---

## 🚀 Deployment Checklist

### Pre-Deployment:
- [ ] Code pushed to GitHub
- [ ] Environment variables documented
- [ ] Database schema finalized
- [ ] API endpoints tested locally

### Database:
- [ ] Neon account created
- [ ] Database created
- [ ] Connection string saved

### Backend:
- [ ] Render account created
- [ ] GitHub connected
- [ ] Environment variables set
- [ ] Build successful
- [ ] Migrations run
- [ ] API accessible

### Frontend:
- [ ] Vercel account created
- [ ] GitHub connected
- [ ] Environment variables set
- [ ] Build successful
- [ ] Site accessible

### Domain (Optional):
- [ ] Domain registered
- [ ] DNS configured
- [ ] SSL certificate active
- [ ] Subdomain routing works

### Testing:
- [ ] Can register new user
- [ ] Can login
- [ ] Dashboard loads
- [ ] Can create products
- [ ] Storefront displays products
- [ ] Cart works
- [ ] Checkout works

---

## 🐛 Troubleshooting

### Issue: Backend not responding
**Solution**: 
- Check Render logs
- Verify DATABASE_URL is correct
- Wait 30 seconds for cold start

### Issue: CORS errors
**Solution**:
- Update CORS_ORIGIN in Render
- Include both main domain and wildcard

### Issue: Database connection failed
**Solution**:
- Check Neon database is active
- Verify connection string format
- Ensure `?sslmode=require` is in URL

### Issue: Build fails on Vercel
**Solution**:
- Check build logs
- Verify all dependencies in package.json
- Check Node version compatibility

### Issue: Images not uploading
**Solution**:
- Verify Cloudinary credentials
- Check file size limits
- Ensure CORS is configured

---

## 💰 Cost Breakdown

### Completely Free Setup:
```
Frontend (Vercel):        $0/month
Backend (Render):         $0/month
Database (Neon):          $0/month
Storage (Cloudinary):     $0/month
Domain (Freenom):         $0/year
SSL (Included):           $0/month
-----------------------------------
TOTAL:                    $0/month
```

### Limitations:
- Backend sleeps after 15 min (30s wake time)
- 0.5 GB database storage
- 25 GB file storage
- No custom domain (unless using Freenom)

### When to Upgrade:
- More than 100 users/day → Upgrade Render ($7/month)
- More than 0.5 GB data → Upgrade Neon ($19/month)
- Need faster response → Upgrade Render
- Need custom domain → Buy domain ($10-15/year)

---

## 🎯 Production-Ready Upgrade Path

### Starter ($7/month):
- Render Starter: $7/month (no sleep)
- Keep Neon free tier
- Keep Vercel free tier
- Buy domain: $12/year

### Growth ($30/month):
- Render Standard: $25/month
- Neon Scale: $19/month
- Vercel Pro: $20/month (optional)
- Domain: $12/year

---

## 📱 Mobile App (Future)

Your API is ready for mobile apps:
- React Native
- Flutter
- Swift/Kotlin

Just use the same API endpoints!

---

## 🔐 Security Checklist

- [ ] Use HTTPS only
- [ ] Strong JWT secrets (32+ chars)
- [ ] Environment variables secured
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] Input validation active
- [ ] SQL injection protected (Prisma)
- [ ] XSS protection enabled

---

## 📈 Monitoring (Free)

### Vercel Analytics:
- Built-in performance monitoring
- Real-time logs
- Error tracking

### Render Logs:
- Real-time application logs
- Error tracking
- Performance metrics

### UptimeRobot (Free):
- Monitor uptime
- Get alerts when down
- 50 monitors free

---

## 🎉 You're Ready to Deploy!

Your app is production-ready with:
- ✅ Multi-tenant architecture
- ✅ Subdomain support
- ✅ Complete e-commerce features
- ✅ Scalable infrastructure
- ✅ Free hosting options

**Next Steps:**
1. Follow the deployment steps above
2. Test thoroughly
3. Share your store URL
4. Start selling! 🚀

---

## 🆘 Need Help?

Common resources:
- [Vercel Docs](https://vercel.com/docs)
- [Render Docs](https://render.com/docs)
- [Neon Docs](https://neon.tech/docs)
- [Next.js Deployment](https://nextjs.org/docs/deployment)

Your platform is ready for the world! 🌍
