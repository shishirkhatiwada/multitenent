# 🔐 Security Checklist

## ✅ Pre-Deployment Security Checklist

### Environment Variables
- [ ] All `.env` files are in `.gitignore`
- [ ] No secrets in code (all in environment variables)
- [ ] `.env.example` files have placeholder values only
- [ ] Production secrets are different from development
- [ ] JWT secrets are 32+ characters
- [ ] All API keys are valid and active

### Git Repository
- [ ] No `.env` files committed to git
- [ ] No `node_modules/` in repository
- [ ] No build artifacts committed
- [ ] `.gitignore` files are properly configured
- [ ] Sensitive files are excluded

### Database
- [ ] Database has strong password
- [ ] Database is not publicly accessible
- [ ] SSL/TLS enabled for connections
- [ ] Regular backups configured
- [ ] Connection string uses environment variables

### API Security
- [ ] CORS properly configured
- [ ] Rate limiting enabled (recommended)
- [ ] Input validation on all endpoints
- [ ] SQL injection protection (Prisma ORM)
- [ ] XSS protection enabled
- [ ] HTTPS only in production

### Authentication
- [ ] JWT tokens expire appropriately
- [ ] Refresh tokens implemented
- [ ] Password hashing (bcrypt) enabled
- [ ] Email verification working
- [ ] Password reset flow secure
- [ ] Session management proper

### File Uploads
- [ ] File size limits enforced
- [ ] File type validation
- [ ] Malware scanning (recommended)
- [ ] Secure storage (Cloudinary/S3)
- [ ] No executable files allowed

### Payment Processing
- [ ] Using test keys in development
- [ ] Live keys only in production
- [ ] Webhook signatures verified
- [ ] PCI compliance considered
- [ ] Refund process secure

### Monitoring
- [ ] Error tracking configured (Sentry recommended)
- [ ] Logging implemented
- [ ] Uptime monitoring (UptimeRobot)
- [ ] Performance monitoring
- [ ] Security alerts configured

---

## 🚨 Critical Security Issues to Avoid

### ❌ NEVER Do This:

1. **Commit secrets to git**
   ```bash
   # Bad
   git add .env
   ```

2. **Hardcode credentials**
   ```javascript
   // Bad
   const apiKey = "sk_live_abc123";
   ```

3. **Use weak JWT secrets**
   ```env
   # Bad
   JWT_SECRET=secret123
   ```

4. **Expose database publicly**
   ```env
   # Bad - no password
   DATABASE_URL=postgresql://postgres@public-ip:5432/db
   ```

5. **Disable CORS in production**
   ```javascript
   // Bad
   app.use(cors({ origin: '*' }));
   ```

6. **Store passwords in plain text**
   ```javascript
   // Bad
   user.password = req.body.password;
   ```

7. **Skip input validation**
   ```javascript
   // Bad
   const query = `SELECT * FROM users WHERE id = ${req.params.id}`;
   ```

---

## ✅ Security Best Practices

### 1. Environment Variables

```env
# Good - Strong secrets
JWT_ACCESS_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6
JWT_REFRESH_SECRET=p6o5n4m3l2k1j0i9h8g7f6e5d4c3b2a1

# Good - Secure database
DATABASE_URL=postgresql://user:strong_pass@private-host:5432/db?sslmode=require
```

### 2. Password Hashing

```typescript
// Good
import bcrypt from 'bcrypt';
const hashedPassword = await bcrypt.hash(password, 10);
```

### 3. Input Validation

```typescript
// Good
import { z } from 'zod';
const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});
```

### 4. CORS Configuration

```typescript
// Good
app.use(cors({
  origin: process.env.CORS_ORIGIN,
  credentials: true,
}));
```

### 5. Rate Limiting

```typescript
// Good
import rateLimit from 'express-rate-limit';
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);
```

---

## 🔍 Security Audit Commands

### Check for Secrets in Code:

```bash
# Search for potential secrets
grep -r "password\|secret\|api_key\|token" --include="*.ts" --include="*.js" backend/src/

# Check git history for secrets
git log -p | grep -i "password\|secret\|api_key"

# Check for .env files in git
git ls-files | grep "\.env$"
```

### Check Dependencies:

```bash
# Check for vulnerabilities
npm audit

# Fix vulnerabilities
npm audit fix

# Check outdated packages
npm outdated
```

### Check File Permissions:

```bash
# .env files should not be world-readable
ls -la backend/.env
# Should show: -rw------- (600)

# Fix if needed
chmod 600 backend/.env
```

---

## 🛡️ Production Security Hardening

### 1. HTTPS Only

```javascript
// Redirect HTTP to HTTPS
app.use((req, res, next) => {
  if (req.header('x-forwarded-proto') !== 'https') {
    res.redirect(`https://${req.header('host')}${req.url}`);
  } else {
    next();
  }
});
```

### 2. Security Headers

```javascript
import helmet from 'helmet';
app.use(helmet());
```

### 3. Rate Limiting

```javascript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP'
});

app.use('/api/', limiter);
```

### 4. Request Size Limits

```javascript
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
```

### 5. SQL Injection Protection

```typescript
// Good - Using Prisma ORM
const user = await prisma.user.findUnique({
  where: { id: userId }
});

// Bad - Raw SQL
const user = await db.query(`SELECT * FROM users WHERE id = ${userId}`);
```

---

## 📋 Regular Security Tasks

### Daily:
- [ ] Monitor error logs
- [ ] Check for failed login attempts
- [ ] Review API usage

### Weekly:
- [ ] Run `npm audit`
- [ ] Check uptime reports
- [ ] Review access logs

### Monthly:
- [ ] Update dependencies
- [ ] Rotate API keys (if needed)
- [ ] Review user permissions
- [ ] Check database backups

### Quarterly:
- [ ] Security audit
- [ ] Penetration testing
- [ ] Update security policies
- [ ] Review and rotate secrets

---

## 🚨 Incident Response Plan

### If Secrets Are Compromised:

1. **Immediate Actions:**
   - [ ] Rotate all affected secrets
   - [ ] Revoke compromised API keys
   - [ ] Change all passwords
   - [ ] Notify affected users (if applicable)

2. **Investigation:**
   - [ ] Check git history
   - [ ] Review access logs
   - [ ] Identify breach source
   - [ ] Document incident

3. **Prevention:**
   - [ ] Update security measures
   - [ ] Implement additional monitoring
   - [ ] Train team on security
   - [ ] Review and update policies

---

## 🔐 Secret Rotation Schedule

### Rotate Immediately:
- Compromised secrets
- Secrets in git history
- Shared secrets
- Default secrets

### Rotate Regularly:
- JWT secrets: Every 90 days
- API keys: Every 180 days
- Database passwords: Every 180 days
- Admin passwords: Every 90 days

---

## 📚 Security Resources

### Tools:
- [npm audit](https://docs.npmjs.com/cli/v8/commands/npm-audit) - Vulnerability scanning
- [Snyk](https://snyk.io/) - Security monitoring
- [OWASP ZAP](https://www.zaproxy.org/) - Security testing
- [Helmet.js](https://helmetjs.github.io/) - Security headers

### Learning:
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Express Security](https://expressjs.com/en/advanced/best-practice-security.html)

---

## ✅ Security Status

Your platform has:
- ✅ Proper `.gitignore` configuration
- ✅ Environment variable management
- ✅ Password hashing (bcrypt)
- ✅ JWT authentication
- ✅ Input validation (Zod)
- ✅ SQL injection protection (Prisma)
- ✅ CORS configuration
- ✅ Role-based access control

### Recommended Additions:
- ⏳ Rate limiting
- ⏳ Helmet.js security headers
- ⏳ Request size limits
- ⏳ Error monitoring (Sentry)
- ⏳ Uptime monitoring
- ⏳ Regular security audits

---

## 🎯 Quick Security Check

Run this before deploying:

```bash
# 1. Check for secrets in git
git log -p | grep -i "password\|secret\|api_key" | head -20

# 2. Check for .env files
git ls-files | grep "\.env$"

# 3. Check dependencies
npm audit

# 4. Verify .gitignore
git status --ignored

# 5. Check environment variables
cat backend/.env.example
cat frontend/.env.example
```

If all checks pass, you're ready to deploy! 🚀

---

## 🆘 Security Contacts

### Report Security Issues:
- Email: security@yourdomain.com
- Bug Bounty: (if applicable)
- Responsible Disclosure Policy

### Emergency Contacts:
- DevOps Team
- Security Team
- Database Administrator

---

**Remember: Security is not a one-time task, it's an ongoing process!** 🔐
