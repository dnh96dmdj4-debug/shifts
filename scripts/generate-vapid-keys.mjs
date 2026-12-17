import * as webpush from "web-push";

const keys = webpush.generateVAPIDKeys();

console.log("Add these to .env.local and your Vercel project settings:");
console.log(`VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${keys.publicKey}`);
