# WaterCare starter project

Includes an Expo Android app (Customer + Dealer) and a Next.js admin dashboard for Vercel.

## Important scope and honest limitations
- This is a working starter/MVP, not a production-certified commerce system.
- Checkout currently creates a demo order with payment-on-delivery/test status. Razorpay is NOT wired in; use a trusted server endpoint and verify signatures before accepting real payments.
- Product catalog has 55 generated demo entries. Replace demo image URLs with verified matching product images in Cloudinary before submission. Several demo images are generic placeholders, not guaranteed exact product matches.
- FCM push notifications need Android Firebase native configuration and a server-side sender. Not included in this MVP.
- Dealer role is self-selected at signup but is blocked pending approval. Admin must approve the account in Firestore.
- Admin account must be created manually in Firebase Authentication and its `/users/{uid}` document must have `{role:"Admin", status:"active"}`. Never expose admin credentials in the app.

## 1. Firebase setup
1. Create a Firebase project and enable Email/Password in Authentication.
2. Create Firestore database.
3. Publish `firebase/firestore.rules` in Firestore Rules.
4. Copy Firebase web app config into `mobile/src/firebase.js`.
5. Create the admin user in Authentication. Create `/users/ADMIN_UID` with `name`, `email`, `role: "Admin"`, `status: "active"`.

## 2. Run Android app
```bash
cd mobile
npm install
npx expo start
```
Use Expo Go for initial testing. For a standalone Android APK, configure EAS Build and Firebase Android app settings.

## 3. Run admin locally
Create `admin/.env.local`:
```env
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```
Then:
```bash
cd admin
npm install
npm run dev
```
Deploy the `admin` directory as a Next.js project on Vercel and add the same environment variables in Vercel Project Settings.

## 4. Security before real launch
- Replace client-side demo pricing/order calculations with trusted server-side validation.
- Store product catalogue and prices in Firestore; never trust prices sent by clients.
- Add Firebase App Check, rate limiting, address validation, order inventory checks, and audit logs.
- For Razorpay, create orders on a trusted backend and verify payment signatures server-side. Never put secret keys in the mobile app or `NEXT_PUBLIC_` variables.
- For FCM, use Firebase Admin SDK from a trusted server/Cloud Function. Never send FCM credentials from the client.
- Check current Firebase Spark quotas and product eligibility; not every Firebase service is available on the no-cost plan.
