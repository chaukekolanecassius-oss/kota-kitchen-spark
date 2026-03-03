

## What the Plan Does — In Simple Terms

The plan has **two features**:

---

### Feature 1: Maintenance Mode (Close All Stores for Updates)

Think of it like putting a "Closed for Renovations" sign on your shop door.

**How it works:**
- On your Vendor Management page, you get a **toggle switch** (on/off button)
- When you turn it **ON**, every customer who opens the app sees a full-screen message like: *"We are currently updating the app. Please check back shortly."*
- You can customise that message to say whatever you want
- You (as the admin) can still use the app normally — only customers are blocked
- When you're done with your updates, you turn the toggle **OFF** and customers can use the app again

**Behind the scenes:** A small database table stores whether maintenance mode is on or off. Every time a customer opens the app, it checks that table. If it says "on", the customer sees the maintenance screen instead of the app.

---

### Feature 2: In-App Updates (No Play Store Needed)

Since your app is a **PWA** (installed from the browser, not the Play Store), updates work differently:

- When you make changes in Lovable and publish, the app automatically detects the new version
- Customers see a small popup/toast saying **"A new version is available"** with an **"Update Now"** button
- They tap the button, the app refreshes, and they have the latest version — no Play Store visit needed

This already happens naturally with PWAs, but this plan adds a **clear notification** so users know to tap "Update Now" instead of using a stale cached version.

---

### Summary

| What | For Who | Result |
|------|---------|--------|
| Maintenance toggle ON | Customers | See "App under maintenance" screen |
| Maintenance toggle OFF | Customers | Use app normally |
| Maintenance toggle (any) | You (admin) | Always have full access |
| App update published | Customers | See "Update Now" popup, tap to refresh |

No Play Store involvement at all — everything happens inside the app.

