# Setting up cloud backup (free, about 10 minutes)

Cloud backup keeps an **encrypted** copy of each student's tracker online. If a phone is lost, broken or reset, the student can get their units, tasks, marks and timetable back on any phone.

- Data is locked on the phone **before** it is sent, using a key made from the student's password. The server stores only scrambled text.
- The password itself is never sent.
- Notes files (PDFs, photos) are **not** backed up, because they are too big.
- If a student forgets their password **and** loses their phone, the backup can't be opened. Nobody can unlock it, not even you.

You need the same free Cloudflare account you used for the reminder server.

## 1. Make the storage (KV)

1. Log in at <https://dash.cloudflare.com>.
2. In the left menu open **Storage & Databases → Workers KV** (on some accounts it's **Workers & Pages → KV**).
3. Click **Create** (or **Create a namespace**). Name it `study-tracker-backups`, then click **Add** or **Create**.

## 2. Make the backup server (Worker)

1. Open **Workers & Pages** and click **Create**, then choose **Create Worker** (or **Start with Hello World**).
2. Name it `study-tracker-backup`, then click **Deploy**.
3. Click **Edit code**. Delete everything in `worker.js`, paste in the whole of [`worker.js`](worker.js) from this folder, and click **Deploy**.

## 3. Connect the storage to the server

1. Open the Worker you just made, then go to **Settings → Bindings** (older dashboards: **Settings → Variables → KV Namespace Bindings**).
2. Click **Add → KV namespace**.
   - **Variable name:** `BACKUPS` (exactly like this, in capitals)
   - **KV namespace:** `study-tracker-backups`
3. Save. The Worker redeploys by itself.

### Optional: only allow your own website

In **Settings → Variables and Secrets**, add a plain-text variable:

- Name: `ALLOWED_ORIGIN`
- Value: `https://aribasamson7-arch.github.io`

Skip this step if you're not sure. Everything works without it.

## 4. Check it works

Open the Worker's address in your browser, e.g. `https://study-tracker-backup.YOURNAME.workers.dev`.

You should see:

```
{"ok":true,"service":"study-tracker-cloud-backup"}
```

## 5. Tell the app where the server is

1. In GitHub, edit `js/config.js`.
2. Put the address between the quotes:

   ```js
   window.BACKUP_SERVER_URL = "https://study-tracker-backup.YOURNAME.workers.dev";
   ```

3. Commit the change. GitHub Pages updates in a minute or two.

Until this address is filled in, all cloud backup buttons stay hidden. The rest of the app works as before.

## How students use it

- **Turn it on:** Home page → **☁️ Turn on cloud backup**, or use the cloud box at the bottom of any page. Type your password.
- **Automatic:** after that, changes are backed up about 20 seconds after you stop editing (at most every 10 minutes), and whenever you leave the app. **Back up now** sends one straight away.
- **New phone:** on the welcome screen, tap **Log in** (not "Create an account"). Type your username and password, then tap **☁️ Restore from cloud backup**.
- **Undo a mistake:** **Restore** in the cloud box. If the newest backup is at least 6 hours newer than the previous one, the server keeps the previous one too, so you can choose the older copy.
- **Forgot password:** choose a new one on a phone that has the account. The backup is re-locked with the new password automatically.
- **Delete my account** (in My profile) also deletes the online copy.

## Free limits

Cloudflare's free plan allows 100,000 requests and **1,000 KV writes per day**. Each backup is one write. Because the app backs up at most every 10 minutes per student, a class of about 50 active students fits comfortably. If you see "The backup server had a problem", the daily limit may be used up. It resets every day, and the app retries by itself.
