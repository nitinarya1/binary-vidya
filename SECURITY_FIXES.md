# Security fixes applied (binary-vidya)

## You must do (cannot be done in code)
1. ROTATE: Razorpay LIVE key/secret, Razorpay test keys, Cloudinary API secret, MongoDB Atlas password, super-admin password. They were committed to git and are public in history.
2. Set env vars (see backend/.env.example) on BOTH backend and frontend hosts: JWT_SECRET (>=32 chars, same value in both), MONGO_URI, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, CLOUDINARY_*.
   Backend now refuses to start if any are missing. Frontend has no fallbacks either.
3. cd backend && npm install   (adds express-rate-limit; lockfile updated)
4. Optionally purge secrets from git history (git filter-repo / BFG) - rotating is what actually protects you.

## Behaviour changes
- Payments: signature is mandatory and verified (timing-safe); order must exist; coupon use is counted on payment; gateway failure returns 502 (no fake orders).
- Checkout requires login (training checkout no longer allows typed-email guests).
- my-learning, update-progress, certificates, free-enroll, profile: identity from verified JWT only (?email= / body email ignored).
- Upload routes, live-session create/delete/end: admin/instructor only. Socket.IO requires JWT (live page updated to send it).
- CORS strict allow-list; rate limits on login/OTP/public leads; OTPs use crypto.randomInt; regex inputs escaped.
