// Gives a Firebase user the admin custom claim (only Aniket should have it).
// First sign up in the app with your email, then run:
//   FIREBASE_SERVICE_ACCOUNT_BASE64=<base64> node scripts/set-admin.mjs you@example.com
// Then log out and log back in so the new claim is picked up.
import { initializeApp, cert, applicationDefault } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'

const email = process.argv[2]
if (!email) { console.error('Usage: node scripts/set-admin.mjs you@example.com'); process.exit(1) }

const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64
initializeApp({
  credential: b64
    ? cert(JSON.parse(Buffer.from(b64, 'base64').toString('utf8')))
    : applicationDefault(),
})

const user = await getAuth().getUserByEmail(email)
await getAuth().setCustomUserClaims(user.uid, { admin: true })
console.log(`✅ ${email} is now admin. Log out and back in in the app.`)
