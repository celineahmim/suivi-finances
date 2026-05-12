# Deploiement sur Render

## 1. GitHub
```
git init && git add . && git commit -m "init"
git remote add origin https://github.com/TON_USER/suivi-finances.git
git push -u origin main
```

## 2. Render → New → Web Service
- Build Command : npm install
- Start Command : node server.js

## 3. Persistent Disk (OBLIGATOIRE pour SQLite)
- Disks → Add Disk
- Mount Path : /data
- Size : 1 GB

## 4. Variables d environnement
- DB_DIR        = /data
- SESSION_SECRET = chaine_aleatoire_longue
- ADMIN_USER    = celine17
- ADMIN_PASS    = celine17