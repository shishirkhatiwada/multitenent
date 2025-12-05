# 🔧 Git Setup & Best Practices

## 🚀 Initial Git Setup

### 1. Initialize Repository

```bash
# In project root
git init
git branch -M main
```

### 2. Verify .gitignore

Check that sensitive files are ignored:

```bash
# Should show .gitignore files
git status

# Should NOT show:
# - .env files
# - node_modules/
# - dist/ or build/
# - .next/
```

### 3. First Commit

```bash
# Add all files
git add .

# Check what will be committed
git status

# Commit
git commit -m "Initial commit: E-commerce SaaS Platform"
```

---

## 🔐 Security Check Before Pushing

### ⚠️ CRITICAL: Check for Sensitive Data

Run these commands to ensure no secrets are committed:

```bash
# Check for .env files
git ls-files | grep "\.env$"
# Should return nothing!

# Check for potential secrets
git grep -i "password\|secret\|api_key\|token" -- '*.env'
# Should return nothing!

# Check staged files
git diff --cached --name-only
# Should NOT include .env files
```

### If .env Files Are Tracked:

```bash
# Remove from git (keeps local file)
git rm --cached backend/.env
git rm --cached frontend/.env.local

# Commit the removal
git commit -m "Remove sensitive .env files from git"
```

---

## 📤 Push to GitHub

### 1. Create GitHub Repository

1. Go to https://github.com/new
2. Name: `ecommerce-saas-platform`
3. Description: "Multi-tenant e-commerce SaaS platform"
4. **DO NOT** initialize with README (you already have one)
5. Click "Create repository"

### 2. Add Remote and Push

```bash
# Add remote
git remote add origin https://github.com/yourusername/ecommerce-saas-platform.git

# Push
git push -u origin main
```

---

## 🌿 Branching Strategy

### Recommended Branches:

```
main (production)
├── develop (development)
├── staging (pre-production)
└── feature/* (feature branches)
```

### Create Branches:

```bash
# Create develop branch
git checkout -b develop

# Create feature branch
git checkout -b feature/new-feature

# Switch back to main
git checkout main
```

---

## 📝 Commit Message Guidelines

### Format:

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Formatting
- `refactor`: Code restructuring
- `test`: Adding tests
- `chore`: Maintenance

### Examples:

```bash
git commit -m "feat(products): add product variant support"
git commit -m "fix(auth): resolve JWT token expiration issue"
git commit -m "docs: update deployment guide"
git commit -m "chore: update dependencies"
```

---

## 🔍 What's Ignored

### Root .gitignore:
```
node_modules/
.env
.env.local
.env*.local
dist/
build/
.next/
logs/
*.log
.DS_Store
.vscode/
.idea/
```

### Backend .gitignore:
```
node_modules/
.env
dist/
*.log
uploads/
prisma/dev.db
```

### Frontend .gitignore:
```
node_modules/
.env.local
.next/
out/
build/
.vercel/
```

---

## 🚫 Files That Should NEVER Be Committed

### ❌ Sensitive Files:
- `.env` (all variants)
- `*.pem`, `*.key`, `*.cert`
- `secrets/`, `keys/`
- Database files (`.db`, `.sqlite`)
- `config/production.json` (if contains secrets)

### ❌ Generated Files:
- `node_modules/`
- `dist/`, `build/`, `out/`
- `.next/`, `.nuxt/`
- `coverage/`
- `*.log`

### ❌ IDE Files:
- `.vscode/` (except shared settings)
- `.idea/`
- `*.swp`, `*.swo`

### ❌ OS Files:
- `.DS_Store` (Mac)
- `Thumbs.db` (Windows)
- `desktop.ini`

---

## ✅ Files That SHOULD Be Committed

### ✅ Configuration Templates:
- `.env.example`
- `config.example.json`
- `docker-compose.example.yml`

### ✅ Documentation:
- `README.md`
- `DEPLOYMENT_GUIDE.md`
- `ENVIRONMENT_SETUP.md`
- API documentation

### ✅ Source Code:
- All `.ts`, `.tsx`, `.js`, `.jsx` files
- All `.css`, `.scss` files
- All `.json` config files (without secrets)

### ✅ Database:
- Prisma schema (`schema.prisma`)
- Migrations (`prisma/migrations/`)
- Seeds (`prisma/seed.ts`)

---

## 🔄 Workflow

### Daily Development:

```bash
# 1. Pull latest changes
git pull origin develop

# 2. Create feature branch
git checkout -b feature/my-feature

# 3. Make changes and commit
git add .
git commit -m "feat: add new feature"

# 4. Push to remote
git push origin feature/my-feature

# 5. Create Pull Request on GitHub
```

### Before Committing:

```bash
# Check status
git status

# Review changes
git diff

# Check for secrets
git diff | grep -i "password\|secret\|api_key"

# Stage files
git add <files>

# Commit
git commit -m "descriptive message"
```

---

## 🛡️ Git Hooks (Optional)

### Pre-commit Hook

Create `.git/hooks/pre-commit`:

```bash
#!/bin/sh

# Check for .env files
if git diff --cached --name-only | grep -q "\.env$"; then
    echo "❌ Error: Attempting to commit .env file!"
    echo "Please remove .env files from staging area."
    exit 1
fi

# Check for secrets in staged files
if git diff --cached | grep -iE "password|secret|api_key|token" | grep -v ".env.example"; then
    echo "⚠️  Warning: Potential secrets detected in staged files!"
    echo "Please review your changes carefully."
    read -p "Continue anyway? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

echo "✅ Pre-commit checks passed"
```

Make it executable:
```bash
chmod +x .git/hooks/pre-commit
```

---

## 🔧 Useful Git Commands

### Undo Changes:

```bash
# Undo last commit (keep changes)
git reset --soft HEAD~1

# Undo last commit (discard changes)
git reset --hard HEAD~1

# Discard local changes
git checkout -- <file>

# Discard all local changes
git reset --hard HEAD
```

### View History:

```bash
# View commit history
git log --oneline

# View changes in a file
git log -p <file>

# View who changed what
git blame <file>
```

### Stash Changes:

```bash
# Save changes temporarily
git stash

# List stashes
git stash list

# Apply stashed changes
git stash pop
```

---

## 🚨 Emergency: Committed Secrets

If you accidentally committed secrets:

### 1. Remove from Latest Commit:

```bash
# Remove file from git
git rm --cached backend/.env

# Amend commit
git commit --amend

# Force push (if already pushed)
git push --force origin main
```

### 2. Remove from History:

```bash
# Use BFG Repo-Cleaner
# Download from: https://rtyley.github.io/bfg-repo-cleaner/

# Remove .env files from history
bfg --delete-files .env

# Clean up
git reflog expire --expire=now --all
git gc --prune=now --aggressive

# Force push
git push --force origin main
```

### 3. Rotate All Secrets:

After removing secrets from git:
- ✅ Change all passwords
- ✅ Regenerate all API keys
- ✅ Create new JWT secrets
- ✅ Update all services

---

## 📊 Repository Structure

```
ecommerce-saas-platform/
├── .git/                    # Git repository
├── .gitignore              # Root gitignore
├── backend/
│   ├── .gitignore          # Backend gitignore
│   ├── .env.example        # Template (committed)
│   └── .env                # Actual secrets (ignored)
├── frontend/
│   ├── .gitignore          # Frontend gitignore
│   ├── .env.example        # Template (committed)
│   └── .env.local          # Actual secrets (ignored)
├── README.md               # Project documentation
├── DEPLOYMENT_GUIDE.md     # Deployment instructions
└── ENVIRONMENT_SETUP.md    # Environment setup
```

---

## ✅ Pre-Push Checklist

Before pushing to GitHub:

- [ ] No `.env` files in staging area
- [ ] No secrets in code
- [ ] `.env.example` files are up to date
- [ ] Code is tested locally
- [ ] Commit messages are descriptive
- [ ] No `console.log` in production code
- [ ] Dependencies are up to date
- [ ] Documentation is updated

---

## 🎯 Best Practices Summary

### DO:
- ✅ Use `.gitignore` properly
- ✅ Commit `.env.example` files
- ✅ Write descriptive commit messages
- ✅ Review changes before committing
- ✅ Use branches for features
- ✅ Keep commits small and focused

### DON'T:
- ❌ Commit `.env` files
- ❌ Commit `node_modules/`
- ❌ Commit build artifacts
- ❌ Commit secrets or credentials
- ❌ Force push to main branch
- ❌ Commit directly to main

---

## 🆘 Getting Help

### Common Issues:

**"I committed .env by mistake"**
→ See "Emergency: Committed Secrets" section

**"Git is tracking node_modules"**
```bash
git rm -r --cached node_modules
git commit -m "Remove node_modules from git"
```

**"I need to change my last commit message"**
```bash
git commit --amend -m "New message"
```

**"I want to undo my last push"**
```bash
git revert HEAD
git push origin main
```

---

## 🎉 You're Ready!

Your repository is now properly configured with:
- ✅ Comprehensive `.gitignore` files
- ✅ Safe `.env.example` templates
- ✅ Security best practices
- ✅ Clear documentation

Happy coding! 🚀
