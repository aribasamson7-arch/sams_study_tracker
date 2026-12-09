/* =========================================================
   SETTINGS (config.js)
   ---------------------------------------------------------
   PUSH_SERVER_URL = the address of your free reminder server
   on Cloudflare. With it, reminders reach the phone even when
   the app is closed. Follow SETUP-REMINDERS.md to make one,
   then paste its address between the quotes, e.g.
   window.PUSH_SERVER_URL = "https://study-tracker-reminders.yourname.workers.dev";
   Leave it empty ("") and reminders only work while the app is open.
   ========================================================= */
window.PUSH_SERVER_URL = "https://study-tracker-reminders.samsonariba7.workers.dev";

/* BACKUP_SERVER_URL = the address of your free cloud backup
   server on Cloudflare (see cloud-backup/SETUP-CLOUD-BACKUP.md).
   With it, students can back up their tracker online and get
   it back on a new phone. Leave it empty ("") and the cloud
   backup buttons stay hidden. */
window.BACKUP_SERVER_URL = "";
