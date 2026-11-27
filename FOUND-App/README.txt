FINED — LOST & FOUND MOBILE APP

This package is a Progressive Web App (PWA), branded as Finded with a black-and-gold logo.
It is designed for Android phones, iPhones, tablets and desktop browsers.
It can be installed from a secure HTTPS website and launched like an app.

IMPORTANT DATA LIMITATION
This version stores accounts and reports in the browser on each device. It does
NOT synchronize users or reports between different phones/computers. Installing
it on another device creates a separate local copy. Shared online use requires
a cloud backend (for example Supabase) with authentication, database tables,
Realtime configuration and appropriate security policies.

HOW TO PUBLISH
1. Extract this ZIP.
2. Upload the contents of this folder to an HTTPS static host such as Netlify.
   Keep index.html, manifest.json, sw.js, css/, js/ and img/ together.
3. Open the published HTTPS URL on your phone.

INSTALL ON ANDROID (Chrome / Edge)
1. Open the published HTTPS URL in Chrome.
2. Tap “Install Finded app” if shown, or open the browser menu (⋮).
3. Choose “Install app” or “Add to Home screen”.
4. Confirm. Finded will appear on your home screen/app list.

INSTALL ON IPHONE / IPAD (Safari)
1. Open the published HTTPS URL in Safari.
2. Tap the Share icon.
3. Choose “Add to Home Screen”.
4. Tap Add.

DESKTOP
In Chrome or Edge, use the install icon in the address bar or browser menu.

LOCAL TESTING
Service workers and PWA installation require HTTPS (or localhost). Opening
index.html directly as a file will not enable installation/offline caching.

SECURITY
Use a strong unique password and do not use the “keep me signed in” option on
shared devices. Do not enter real CNIC or personal information until you have
reviewed the app's privacy and cloud-storage setup.


SMART MATCHING & ALERTS
- FOUND compares item type, item name/details, area and report dates.
- Only matches scoring 90% or higher are displayed. This is a transparent
  rule-based similarity score, not an external AI model or image recognition.
- Enable match notifications on the Matches page. When a new 90%+ match is
  detected while the app is open, Finded shows an in-app alert and, if allowed,
  a browser notification.
- IMPORTANT: this package still uses browser-local storage. Reports and alerts
  do not sync across different devices or users on separate phones. True
  cross-device matching and delayed push/email messages require Supabase
  database + Storage + server-side matching/notification setup.


ADMIN DASHBOARD — LOCAL PREVIEW ONLY
- The configured administrator email is nh6396133@gmail.com.
- The Admin navigation appears only after logging in with that email address.
- This preview can list, suspend/reactivate, and delete accounts stored in this
  same browser's local storage only.
- IMPORTANT: This email check runs in browser JavaScript and is NOT secure
  authorization. Anyone able to modify browser storage or source can bypass it.
  It cannot administer accounts on other devices. Do not use for real account
  moderation until Supabase Auth, a server-verified admin role, and Row Level
  Security policies / Edge Functions are configured.
- The side gallery uses local illustrations/emoji and works offline.
