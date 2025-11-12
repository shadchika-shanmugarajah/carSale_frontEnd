# Vercel Deployment Setup Guide

## 🔴 IMPORTANT: Fix "Cannot connect to backend server" Error

This error usually occurs due to one of these issues:

### 1. **Environment Variable Not Set in Vercel** (Most Common)

You MUST set the `REACT_APP_API_URL` environment variable in Vercel:

#### Steps:
1. Go to your Vercel project dashboard
2. Click on **Settings** → **Environment Variables**
3. Add a new environment variable:
   - **Name**: `REACT_APP_API_URL`
   - **Value**: `https://carsale-backend-1.onrender.com/api`
   - **Environment**: Select all (Production, Preview, Development)
4. Click **Save**
5. **Redeploy** your application (go to Deployments → click the three dots → Redeploy)

### 2. **CORS Issue** (Backend Not Allowing Vercel Domain)

The backend needs to allow requests from your Vercel domain.

#### Backend CORS Configuration:
Your backend should allow requests from:
- `https://your-app-name.vercel.app` (your Vercel domain)
- Or use `*` for development (not recommended for production)

#### Example Backend CORS Configuration (Node.js/Express):
```javascript
const cors = require('cors');

app.use(cors({
  origin: [
    'https://your-app-name.vercel.app',
    'http://localhost:3000', // for local development
  ],
  credentials: true,
}));
```

### 3. **Backend is Sleeping** (Render Free Tier)

Render free tier services sleep after 15 minutes of inactivity.

#### Solutions:
- **Wait a few seconds** - First request will wake up the backend (takes 30-60 seconds)
- **Upgrade to paid tier** - Prevents sleeping
- **Use a service like UptimeRobot** - Sends periodic requests to keep backend awake

### 4. **Backend URL Incorrect**

Verify the backend URL is correct:
- Backend URL: `https://carsale-backend-1.onrender.com/api`
- Test it: Open `https://carsale-backend-1.onrender.com/api/auth/login` in browser
- Should return 401 (Unauthorized) or 400 (Bad Request), not 404

## ✅ Verification Steps

After setting up environment variables:

1. **Check Vercel Environment Variables**:
   - Go to Settings → Environment Variables
   - Verify `REACT_APP_API_URL` is set to `https://carsale-backend-1.onrender.com/api`

2. **Check Browser Console**:
   - Open your deployed app
   - Open Browser DevTools (F12)
   - Check Console tab for:
     - `🔗 API Base URL: https://carsale-backend-1.onrender.com/api`
     - `💡 REACT_APP_API_URL: https://carsale-backend-1.onrender.com/api` (should NOT say "not set")

3. **Check Network Tab**:
   - Open Browser DevTools → Network tab
   - Try to login
   - Check the request URL: Should be `https://carsale-backend-1.onrender.com/api/auth/login`
   - Check response: Should be 401 (Unauthorized) if credentials are wrong, or 200 (OK) if correct

## 🚀 Quick Fix Checklist

- [ ] Set `REACT_APP_API_URL` environment variable in Vercel
- [ ] Redeploy application after setting environment variable
- [ ] Check browser console for API URL logs
- [ ] Verify backend is running (not sleeping)
- [ ] Check backend CORS configuration allows Vercel domain
- [ ] Test backend URL directly in browser

## 📝 Environment Variables for Vercel

Required environment variable:
```
REACT_APP_API_URL=https://carsale-backend-1.onrender.com/api
```

Set this in:
- **Production**: `https://carsale-backend-1.onrender.com/api`
- **Preview**: `https://carsale-backend-1.onrender.com/api`
- **Development**: `http://localhost:5000/api` (for local testing)

## 🔍 Troubleshooting

### Error: "Cannot connect to backend server"
- **Check**: Environment variable is set in Vercel
- **Check**: Backend is running (not sleeping)
- **Check**: CORS is configured in backend
- **Check**: Network tab in browser for actual error

### Error: "404 Not Found"
- **Check**: Backend URL is correct
- **Check**: Backend endpoint path is correct
- **Check**: Backend is running and accessible

### Error: "CORS Error"
- **Check**: Backend CORS configuration
- **Check**: Backend allows requests from Vercel domain
- **Check**: Backend CORS headers are correct

## 📞 Still Having Issues?

1. Check browser console for detailed error messages
2. Check browser network tab for request/response details
3. Check Vercel deployment logs
4. Check backend logs (if accessible)
5. Verify backend is accessible: `https://carsale-backend-1.onrender.com/api/auth/login`

---

**Note**: After setting environment variables in Vercel, you MUST redeploy the application for the changes to take effect!

