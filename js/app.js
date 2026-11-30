

/* ---------------------------------------------------------
   17. FINGERPRINT LOGIN
   Uses "WebAuthn", the same system banking apps and Google
   use for fingerprint / face login. Your phone (or laptop,
   with Windows Hello) checks your finger. The app NEVER sees
   your fingerprint: it only gets told "yes, it's the owner".

   - Turn it on once from the Home page (after logging in).
   - Next time, the welcome screen asks for your finger right
     away. Touch the sensor -> the password box fills in ->
     you go straight into the app.
   - Typing your password still works too.
   --------------------------------------------------------- */
const FINGER_KEY = "studyTrackerFingerprint";   // the ID of your fingerprint "key" on this device

function getFingerId() {
  try { return localStorage.getItem(FINGER_KEY); } catch (error) { return null; }
}

// Does this phone / laptop have a fingerprint reader (or face / Windows Hello)?
async function fingerprintAvailable() {
  if (!window.PublicKeyCredential || !PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) return false;
  try { return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch (error) { return false; }
}

// Small helpers: random bytes, and turning bytes into text (so they fit in localStorage) and back
function randomBytes(count) { return crypto.getRandomValues(new Uint8Array(count)); }
function bytesToText(buffer) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buffer))); }
function textToBytes(text) { return Uint8Array.from(atob(text), function (c) { return c.charCodeAt(0); }); }

// Turn ON: the phone asks you to touch the sensor, and makes a key that only your finger unlocks
async function turnOnFingerprint() {
  const account = getAccount();
  const name = account ? account.user : "student";
  try {
    const key = await navigator.credentials.create({
      publicKey: {
        challenge: randomBytes(32),
        rp: { name: "Study Tracker" },
        user: { id: randomBytes(16), name: name, displayName: name },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
        timeout: 60000
      }
    });
    localStorage.setItem(FINGER_KEY, bytesToText(key.rawId));
    showFingerState();
    confetti();
    toast("Fingerprint login is ON 👆 Next time, just touch the sensor!");
  } catch (error) {
    toast(error.name === "NotAllowedError" ? "Fingerprint setup cancelled" : "Couldn't set up fingerprint 😢");
    console.log("Fingerprint setup:", error);
  }
}

function turnOffFingerprint() {
  try { localStorage.removeItem(FINGER_KEY); } catch (error) {}
  showFingerState();
  toast("Fingerprint login is off. Use your password to log in.");
}

// Log in: the phone asks for your finger. If it matches -> fill the password box -> open the app
let fingerBusy = false;
async function loginWithFingerprint() {
  const id = getFingerId();
  if (!id || fingerBusy) return;
  fingerBusy = true;
  $("fingerBtn").classList.add("scanning");
  $("fingerText").textContent = "Touch the fingerprint sensor…";
  $("loginError").textContent = "";
  try {
    await navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(32),
        allowCredentials: [{ type: "public-key", id: textToBytes(id), transports: ["internal"] }],
        userVerification: "required",
        timeout: 60000
      }
    });
    // Success! Fill the password box with dots (your real password is never stored), then go in
    $("fingerBtn").classList.remove("scanning");
    $("fingerBtn").classList.add("success");
    $("fingerIcon").textContent = "✅";
    $("fingerText").textContent = "Fingerprint OK!";
    $("loginPass").type = "password";
    $("loginPass").value = "••••••••••";
    const account = getAccount();
    setTimeout(function () {
      enterApp("Welcome back, " + (account ? account.user : "boss") + "! 👆");
    }, 500);
  } catch (error) {
    $("fingerBtn").classList.remove("scanning");
    $("fingerText").textContent = "Log in with fingerprint";
    if (error.name === "NotAllowedError") {
      $("loginError").textContent = "Fingerprint cancelled. Tap 👆 to try again, or type your password.";
    } else {
      $("loginError").textContent = "Fingerprint didn't work here. Please type your password.";
    }
    console.log("Fingerprint login:", error);
  }
  fingerBusy = false;
}

// Show the right buttons on the Home page
async function showFingerState() {
  const available = await fingerprintAvailable();
  const on = getFingerId() !== null;
  $("fingerOn").hidden = !available || on;
  $("fingerStatus").hidden = !on;
}

async function setupFingerprint() {
  // "Forgot password" removes your login, so the fingerprint key goes too
  if (!getAccount()) {
    try { localStorage.removeItem(FINGER_KEY); } catch (error) {}
  }

  $("fingerOn").addEventListener("click", turnOnFingerprint);
  $("fingerOff").addEventListener("click", turnOffFingerprint);
  $("fingerBtn").addEventListener("click", loginWithFingerprint);
  showFingerState();

  // On the welcome screen: show the 👆 button and ask for the finger straight away
  const onLoginScreen = !$("loginScreen").hidden;
  if (onLoginScreen && getAccount() && getFingerId() && await fingerprintAvailable()) {
    $("fingerBox").hidden = false;
    setTimeout(loginWithFingerprint, 400);   // some phones need a tap first; then the 👆 button is there
  }
}

setupFingerprint();
