# Vikram Car Care – Invoice Builder

A simple website for making invoices for **Vikram Auto Care Ltd**.
Fill in the customer, car and repairs, press **Get invoice**, then download the PDF, print it or share it.

No server, no login, no database: it's just these files.

## Files

| File | What it is |
|---|---|
| `index.html` | The page |
| `style.css` | How it looks (and the invoice layout) |
| `app.js` | How it works. **Your business details are at the top.** |
| `assets/logo.png` | Logo (cut out from your banner) |

## Before you start: add your details

Open `app.js` and fill in the `BUSINESS` block at the top:

- `phone`, `email`, `instagram` (phone and Instagram are already filled in)
- `companyNumber`: from your Companies House certificate. A Ltd company must show it on invoices.
- `bank`: account name, sort code and account number. These print on **unpaid** invoices so customers know how to pay.
- `lastUsedNumber: 2`: INV-0001 and INV-0002 were already used, so the site starts at INV-0003.

You can also change the quick-add buttons (`QUICK_ITEMS`). Adding a price there fills it in automatically.

## Put it online with GitHub Pages (free)

1. Go to github.com, sign in, and click **New repository**. Name it, e.g. `vikram-invoice`. You can make it **Private**, but GitHub Pages on a private repo needs a paid plan. If the repo is Public, anyone can see the code (but never your invoices, because those stay on your device).
2. Click **uploading an existing file** and drag in **everything inside this folder**: `index.html`, `style.css`, `app.js`, `README.md` and the `assets` folder. Click **Commit changes**.
3. Go to **Settings → Pages**. Under *Branch*, choose `main` and `/ (root)`, then click **Save**.
4. Wait about a minute. Your site will be at `https://YOUR-USERNAME.github.io/vikram-invoice/`.
5. On your phone, open that link and choose **Add to Home Screen** so it works like an app.

To change something later, edit the file on GitHub (pencil icon) or upload the new version. The site updates in about a minute.

## How it works

- **Required:** customer name, phone number, car registration, at least one repair line.
- **Optional:** email, address, make/model, mileage, notes.
- **Repairs:** tap a quick-add button, or **+ Add line**, and add as many as you need. Qty × price is worked out automatically.
- **Deposit:** enter it and it's taken off the balance.
- **Status:** *Unpaid* shows bank details and "Due on collection". *Paid in full* shows a green PAID stamp.
- **Invoice numbers** go up by one automatically (INV-0002, INV-0003…). You can type over the number if needed.
- **Past invoices:** every invoice you make is saved in **this browser on this device**. Open it again from *Past invoices*.
  Clearing your browser data deletes this history, and it doesn't sync between your phone and laptop. Always keep the PDFs.
- If you close the page halfway through, your draft is kept.

## Ideas for later

- Turn on VAT once you're registered (VAT number, 20% VAT line)
- Quotes/estimates as well as invoices
- Send the invoice by WhatsApp or email straight from the page
- Customer and car lookup from previous invoices
- History that syncs between devices
