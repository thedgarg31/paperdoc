# Deploy PaperDoc to Render — Step by Step

This deploys 3 services to Render's free tier (MongoDB Atlas optional).

**Current live app:** https://paperdoc-mh.onrender.com — see [`LIVE.md`](LIVE.md)  
**Estimated time:** 15 minutes for a fresh account

> Always use service names `paperdoc-mh*` — bare `paperdoc.onrender.com` is already taken by an unrelated demo.

---

## Prerequisites

- GitHub account with the `paperdoc` repo (already done ✅)
- Render account — sign up free at https://render.com (use GitHub login)

---

## Step 1 — Create MongoDB database on Render

1. Go to https://dashboard.render.com
2. Click **New +** → **PostgreSQL** — wait, we need MongoDB
3. Render doesn't host MongoDB natively. Use **MongoDB Atlas free tier** instead:
   - Go to https://cloud.mongodb.com
   - Sign up free → Create a free M0 cluster
   - Under **Database Access** → Add user (e.g. `paperdoc` / choose a password)
   - Under **Network Access** → Add IP → **Allow access from anywhere** (`0.0.0.0/0`)
   - Under **Databases** → Connect → **Connect your application** → Copy the connection string
   - It looks like: `mongodb+srv://paperdoc:<password>@cluster0.xxxxx.mongodb.net/paperdoc`
   - Replace `<password>` with your actual password

**Save this connection string — you need it in Step 3.**

---

## Step 2 — Deploy ML service (FastAPI)

1. In Render dashboard → **New +** → **Web Service**
2. Connect your GitHub repo: `thedgarg31/paperdoc`
3. Configure:
   - **Name:** `paperdoc-mh-ml`
   - **Root Directory:** `ml-service`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Plan:** Free
4. Under **Environment Variables**, add:
   | Key | Value |
   |-----|-------|
   | `PAPERDOC_DATA_DIR` | `/opt/render/project/src/data` |
   | `PAPERDOC_ARTIFACTS_DIR` | `/opt/render/project/src/artifacts` |
5. Click **Create Web Service**
6. Wait for it to deploy (2–3 minutes)
7. **Copy the URL** — looks like `https://paperdoc-mh-ml.onrender.com`

> ⚠️ Do **not** name services just `paperdoc` — that subdomain is already taken by an unrelated PDF-API demo where every button is `href="#"` (dead links).

---

## Step 3 — Deploy Backend API (Express)

1. **New +** → **Web Service**
2. Connect same GitHub repo: `thedgarg31/paperdoc`
3. Configure:
   - **Name:** `paperdoc-mh-api`
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `node dist/server.js`
   - **Plan:** Free
4. Under **Environment Variables**, add:
   | Key | Value |
   |-----|-------|
   | `NODE_ENV` | `production` |
   | `PORT` | `10000` |
   | `MONGODB_URI` | `mongodb+srv://paperdoc:PASSWORD@cluster0.xxxxx.mongodb.net/paperdoc` |
   | `ML_SERVICE_URL` | `https://paperdoc-mh-ml.onrender.com` |
   | `CORS_ORIGIN` | `https://paperdoc-mh.onrender.com` |
5. Click **Create Web Service**
6. Wait for it to deploy (2–3 minutes)
7. **Copy the URL** — looks like `https://paperdoc-mh-api.onrender.com`

---

## Step 4 — Deploy Frontend (React static site)

1. **New +** → **Static Site**
2. Connect same GitHub repo: `thedgarg31/paperdoc`
3. Configure:
   - **Name:** `paperdoc-mh`  ← must be unique; `paperdoc` is already taken
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
4. Under **Redirects/Rewrites**, add a rewrite: Source `/*` → Destination `/index.html` (Rewrite)
5. Under **Environment Variables**, add:
   | Key | Value |
   |-----|-------|
   | `VITE_API_BASE_URL` | `https://paperdoc-mh-api.onrender.com/api/v1` |
6. Click **Create Static Site**
7. Wait for it to deploy (2–3 minutes)
8. Your **public URL**: `https://paperdoc-mh.onrender.com`

---

## Step 5 — Update CORS on the API

After the frontend deploys, go back to the **paperdoc-api** service:
1. **Environment** tab
2. Update `CORS_ORIGIN` to the exact frontend URL (e.g. `https://paperdoc-mh.onrender.com`)
3. Click **Save Changes** — the service restarts automatically

---

## Final URLs

| Service | URL |
|---------|-----|
| **Frontend (app)** | `https://paperdoc-mh.onrender.com` |
| Backend API | `https://paperdoc-mh-api.onrender.com/api/v1/health` |
| ML service | `https://paperdoc-mh-ml.onrender.com/health` |

> `https://paperdoc.onrender.com` is **not** this project — it is an unrelated Next.js PDF marketing page with non-working `#` links.

---

## ⚠️ Free tier limitations

- Services **spin down after 15 minutes of inactivity** — first request after sleep takes ~30 seconds to wake up
- 512 MB RAM per service — NSGA-II with large populations may be slow
- MongoDB Atlas free tier: 512 MB storage, plenty for experiments

To avoid cold starts, upgrade to Render's $7/month plan.

---

## Updating the deployment

Every `git push origin main` automatically redeploys all three services. No manual steps needed after initial setup.

---

## Quick health check after deployment

```bash
# Check ML service
curl https://paperdoc-mh-ml.onrender.com/health

# Check backend
curl https://paperdoc-mh-api.onrender.com/api/v1/health/ready

# Frontend — open in browser
https://paperdoc-mh.onrender.com
```
