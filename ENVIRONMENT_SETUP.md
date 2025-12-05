# 🔐 Environment Setup Guide

## ⚠️ Security Warning

**NEVER commit `.env` files to git!** They contain sensitive credentials.

The `.gitignore` files are configured to exclude:
- `.env`
- `.env.local`
- `.env.*.local`
- All environment variable files

---

## 📋 Quick Setup

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
```

Then edit `backend/.env` with your actual values.

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env.local
```

Then edit `frontend/.env.local` with your actual values.

---

## 🔑 Required Environment Variables

### Backend (.env)

#### 🗄️ Database (Required)

**PostgreSQL:**
```env
DATABASE_URL="postgresql://username:password@host:port/database?schema=public"
```

**Local PostgreSQL:**
```env
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/ecommerce_saas?schema=public"
```

**Neon (Free Cloud PostgreSQL):**
```env
DATABASE_URL="postgresql://user:password@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require"
```

#### 🔐 JWT Secrets (Required)

Generate secure secrets:
```bash
# Run this command twice to get two different secrets
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

```env
JWT_ACCESS_SECRET=your-generated-secret-here
JWT_REFRESH_SECRET=your-other-generated-secret-here
```

#### 🌐 CORS (Required)

```env
CORS_ORIGIN=http://localhost:3000
```

For production with subdomains:
```env
CORS_ORIGIN=https://yourdomain.com,https://*.yourdomain.com
```

---

## 🎨 Optional Services

### 📸 Cloudinary (Image Uploads)

**Sign up:** https://cloudinary.com (Free tier: 25GB)

```env
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

**How to get:**
1. Sign up at cloudinary.com
2. Go to Dashboard
3. Copy Cloud Name, API Key, and API Secret

---

### 💳 Stripe (Payment Processing)

**Sign up:** https://stripe.com (Free for testing)

```env
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

**How to get:**
1. Sign up at stripe.com
2. Go to Developers → API Keys
3. Copy Secret Key (starts with `sk_test_`)
4. For webhooks: Developers → Webhooks → Add endpoint

**Frontend:**
```env
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key
```

---

### 🇳🇵 Khalti (Nepal Payment)

**Sign up:** https://khalti.com

```env
KHALTI_SECRET_KEY=your-khalti-secret-key
```

---

### 🇳🇵 eSewa (Nepal Payment)

**Sign up:** https://esewa.com.np

```env
ESEWA_MERCHANT_ID=your-merchant-id
ESEWA_SECRET_KEY=your-secret-key
```

---

### 📧 Email (SMTP)

**Gmail Setup:**

1. Enable 2-Factor Authentication
2. Generate App Password:
   - Google Account → Security → 2-Step Verification → App passwords
   - Select "Mail" and your device
   - Copy the 16-character password

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-16-char-app-password
SMTP_FROM_EMAIL=noreply@yourdomain.com
SMTP_FROM_NAME=Your Store Name
```

**Other SMTP Providers:**
- **SendGrid:** smtp.sendgrid.net:587
- **Mailgun:** smtp.mailgun.org:587
- **AWS SES:** email-smtp.region.amazonaws.com:587

---

### 🤖 AI Features (OpenRouter)

**Sign up:** https://openrouter.ai (Pay-as-you-go)

```env
OPENROUTER_API=sk-or-v1-your-api-key
```

**How to get:**
1. Sign up at openrouter.ai
2. Go to Keys
3. Create new key
4. Add credits ($5 minimum)

**Alternative: Groq (Free tier available)**
```env
GROQ_API_KEY=your-groq-api-key
```

---

## 🚀 Production Environment Variables

### Backend (Render/Railway/Heroku)

```env
NODE_ENV=production
PORT=4000
DATABASE_URL=your-production-database-url
JWT_ACCESS_SECRET=your-production-secret
JWT_REFRESH_SECRET=your-production-refresh-secret
CORS_ORIGIN=https://yourdomain.com,https://*.yourdomain.com
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
STRIPE_SECRET_KEY=sk_live_your_live_key
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
```

### Frontend (Vercel)

```env
NEXT_PUBLIC_API_URL=https://your-backend.onrender.com/api/v1
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_your_live_key
```

---

## 🔒 Security Best Practices

### ✅ DO:
- Use strong, random secrets (32+ characters)
- Use different secrets for development and production
- Use environment variables for all sensitive data
- Rotate secrets regularly
- Use `.env.example` files with placeholder values
- Keep `.env` files in `.gitignore`

### ❌ DON'T:
- Commit `.env` files to git
- Share secrets in chat/email
- Use simple/guessable secrets
- Hardcode secrets in code
- Use production secrets in development
- Reuse secrets across projects

---

## 🧪 Testing Environment

Create a separate `.env.test`:

```env
NODE_ENV=test
DATABASE_URL="postgresql://postgres:password@localhost:5432/ecommerce_saas_test?schema=public"
JWT_ACCESS_SECRET=test-secret-key
JWT_REFRESH_SECRET=test-refresh-key
```

---

## 🐳 Docker Environment

Create `.env.docker`:

```env
NODE_ENV=development
PORT=4000
DATABASE_URL="postgresql://postgres:postgres@db:5432/ecommerce_saas?schema=public"
MONGODB_URI="mongodb://mongo:27017/ecommerce_saas"
```

---

## 📝 Environment Variable Checklist

### Minimum Required (Development):
- [ ] `DATABASE_URL` - PostgreSQL connection
- [ ] `JWT_ACCESS_SECRET` - JWT secret
- [ ] `JWT_REFRESH_SECRET` - Refresh token secret
- [ ] `CORS_ORIGIN` - Frontend URL
- [ ] `NEXT_PUBLIC_API_URL` - Backend URL (frontend)

### Recommended (Development):
- [ ] `CLOUDINARY_*` - Image uploads
- [ ] `SMTP_*` - Email functionality
- [ ] `OPENROUTER_API` - AI features

### Required (Production):
- [ ] All development variables
- [ ] `NODE_ENV=production`
- [ ] Production database URL
- [ ] Production secrets (different from dev)
- [ ] `STRIPE_SECRET_KEY` - Live key
- [ ] Production CORS origins

---

## 🆘 Troubleshooting

### Issue: "DATABASE_URL is not defined"
**Solution:** Check `.env` file exists and has `DATABASE_URL`

### Issue: "JWT secret must be at least 32 characters"
**Solution:** Generate new secret with crypto command above

### Issue: "CORS error"
**Solution:** Add frontend URL to `CORS_ORIGIN`

### Issue: "Cloudinary upload failed"
**Solution:** Verify Cloudinary credentials are correct

### Issue: "Email not sending"
**Solution:** 
- Check Gmail App Password (not regular password)
- Verify 2FA is enabled
- Check SMTP settings

---

## 🔄 Migrating Environments

### Development → Staging:
1. Copy `.env.example` to `.env.staging`
2. Update with staging credentials
3. Use staging database
4. Test thoroughly

### Staging → Production:
1. Copy `.env.staging` to `.env.production`
2. Update with production credentials
3. Use production database
4. Enable monitoring
5. Test payment processing

---

## 📚 Additional Resources

- [Neon PostgreSQL](https://neon.tech/docs)
- [Cloudinary Setup](https://cloudinary.com/documentation)
- [Stripe Testing](https://stripe.com/docs/testing)
- [Gmail App Passwords](https://support.google.com/accounts/answer/185833)
- [OpenRouter Docs](https://openrouter.ai/docs)

---

## ✅ Setup Complete!

Once you've configured all environment variables:

1. **Backend:**
   ```bash
   cd backend
   npm install
   npx prisma generate
   npx prisma migrate dev
   npm run dev
   ```

2. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. **Access:**
   - Frontend: http://localhost:3000
   - Backend: http://localhost:5000
   - API Docs: http://localhost:5000/api/v1

Your platform is ready to use! 🎉
