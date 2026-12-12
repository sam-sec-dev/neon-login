const EMAILJS_PUBLIC_KEY = "YOUR_PUBLIC_KEY";
const EMAILJS_SERVICE_ID = "YOUR_SERVICE_ID";
const EMAILJS_TEMPLATE_ID = "YOUR_TEMPLATE_ID";
if (window.emailjs && EMAILJS_PUBLIC_KEY !== "YOUR_PUBLIC_KEY") { emailjs.init(EMAILJS_PUBLIC_KEY); }

const card = document.querySelector(".card");
const scene = document.querySelector("#scene");
document.querySelector(".show-signup").onclick = e => { e.preventDefault(); card.classList.add("signup-mode"); };
document.querySelector(".show-login").onclick = e => { e.preventDefault(); card.classList.remove("signup-mode"); };

const themeBtn = document.querySelector("#theme-btn");
themeBtn.onclick = () => {
  document.body.classList.toggle("light");
  themeBtn.querySelector(".moon-icon").classList.toggle("hidden");
  themeBtn.querySelector(".sun-icon").classList.toggle("hidden");
};
document.querySelectorAll(".eye-btn").forEach(btn => {
  btn.onclick = () => {
    const input = document.getElementById(btn.dataset.target);
    const open = btn.querySelector(".eye-open");
    const closed = btn.querySelector(".eye-closed");
    if (input.type === "password") { input.type = "text"; open.classList.add("hidden"); closed.classList.remove("hidden"); }
    else { input.type = "password"; open.classList.remove("hidden"); closed.classList.add("hidden"); }
  };
});
function shakeScene() { scene.classList.remove("shake"); void scene.offsetWidth; scene.classList.add("shake"); }
function setupCaps(input, msg) {
  input.addEventListener("keyup", e => {
    if (e.getModifierState && e.getModifierState("CapsLock")) msg.classList.remove("hidden");
    else msg.classList.add("hidden");
  });
}
setupCaps(document.getElementById("login-pass"), document.getElementById("login-caps"));
setupCaps(document.getElementById("signup-pass"), document.getElementById("signup-caps"));

function checkPassword(p) { return { length: p.length >= 8, lower: /[a-z]/.test(p), upper: /[A-Z]/.test(p), number: /[0-9]/.test(p), special: /[^A-Za-z0-9]/.test(p) }; }
function getPasswordError(p) {
  const c = checkPassword(p);
  if (p === "") return "Password is required";
  if (!c.length) return "Password must be at least 8 characters";
  if (!c.lower) return "Password must have one lowercase letter";
  if (!c.upper) return "Password must have one uppercase letter";
  if (!c.number) return "Password must have one number";
  if (!c.special) return "Password must have one special character";
  return "";
}
function makeSalt() { const arr = new Uint8Array(16); crypto.getRandomValues(arr); return Array.from(arr).map(b => b.toString(16).padStart(2, "0")).join(""); }
async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(salt + password);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}
function getUsers() { return JSON.parse(localStorage.getItem("neon_users") || "[]"); }
function saveUsers(u) { localStorage.setItem("neon_users", JSON.stringify(u)); }
function findUser(email) { return getUsers().find(u => u.email === email.toLowerCase()); }
function addLog(email, status) {
  const logs = JSON.parse(localStorage.getItem("neon_logs") || "[]");
  logs.unshift({ email, status, time: new Date().toLocaleString(), browser: navigator.userAgent.slice(0, 40) });
  localStorage.setItem("neon_logs", JSON.stringify(logs.slice(0, 20)));
}
function getLock(email) { return JSON.parse(localStorage.getItem("lock_" + email) || "null"); }
function checkLock(email) { const l = getLock(email); if (!l) return 0; const left = l.until - Date.now(); return left > 0 ? Math.ceil(left / 1000) : 0; }
function addFailedAttempt(email) {
  const key = "fail_" + email;
  let count = Number(localStorage.getItem(key) || 0) + 1;
  localStorage.setItem(key, count);
  if (count >= 3) { localStorage.setItem("lock_" + email, JSON.stringify({ until: Date.now() + 60000 })); localStorage.setItem(key, 0); return true; }
  return false;
}

let loginCaptchaAns = 0, signupCaptchaAns = 0;
function makeCaptcha(qEl) {
  const a = Math.floor(Math.random() * 9) + 1;
  const b = Math.floor(Math.random() * 9) + 1;
  qEl.textContent = a + " + " + b + " = ?";
  return a + b;
}
function refreshCaptchas() {
  loginCaptchaAns = makeCaptcha(document.getElementById("login-captcha-q"));
  signupCaptchaAns = makeCaptcha(document.getElementById("signup-captcha-q"));
}
refreshCaptchas();
document.getElementById("login-captcha-refresh").onclick = () => { loginCaptchaAns = makeCaptcha(document.getElementById("login-captcha-q")); };
document.getElementById("signup-captcha-refresh").onclick = () => { signupCaptchaAns = makeCaptcha(document.getElementById("signup-captcha-q")); };

const signupPass = document.getElementById("signup-pass");
const strengthBar = document.getElementById("signup-strength-bar");
const strengthText = document.getElementById("signup-strength-text");
function updateStrength() {
  const v = signupPass.value;
  const c = checkPassword(v);
  const n = Object.values(c).filter(Boolean).length;
  strengthBar.style.width = (n * 20) + "%";
  if (v === "") { strengthBar.style.width = "0%"; strengthText.textContent = ""; return; }
  if (n <= 2) { strengthBar.style.backgroundColor = "#ff3b5c"; strengthText.textContent = "Weak"; strengthText.style.color = "#ff3b5c"; }
  else if (n <= 4) { strengthBar.style.backgroundColor = "#ffb020"; strengthText.textContent = "Medium"; strengthText.style.color = "#ffb020"; }
  else { strengthBar.style.backgroundColor = "#2ee59d"; strengthText.textContent = "Strong"; strengthText.style.color = "#2ee59d"; }
}
signupPass.addEventListener("input", updateStrength);
document.getElementById("generate-btn").onclick = () => {
  const lower = "abcdefghjkmnpqrstuvwxyz"; const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ"; const numbers = "23456789"; const specials = "!@#$%^&*"; const all = lower + upper + numbers + specials;
  let pass = ""; pass += lower[Math.floor(Math.random() * lower.length)]; pass += upper[Math.floor(Math.random() * upper.length)]; pass += numbers[Math.floor(Math.random() * numbers.length)]; pass += specials[Math.floor(Math.random() * specials.length)];
  for (let i = 0; i < 8; i++) pass += all[Math.floor(Math.random() * all.length)];
  signupPass.value = pass; signupPass.type = "text"; updateStrength();
};
function showError(input, el, msg) { input.classList.add("input-error"); el.textContent = msg; }
function clearError(input, el) { input.classList.remove("input-error"); el.textContent = ""; }
function setLoading(btn, loading, text) { btn.disabled = loading; btn.querySelector("span").innerHTML = loading ? 'Loading<span class="loading-dot">...</span>' : text; }

const successOverlay = document.getElementById("success-overlay");
function showSuccess(title, text) {
  document.getElementById("success-title").textContent = title;
  document.getElementById("success-text").textContent = text;
  successOverlay.classList.remove("hidden");
  setTimeout(() => successOverlay.classList.add("hidden"), 3000);
}
function showDashboard(user) {
  document.getElementById("dash-name").textContent = "Welcome, " + user.name;
  document.getElementById("dash-email").textContent = user.email;
  document.getElementById("dash-last").textContent = "Last login: " + new Date().toLocaleString();
  document.getElementById("dashboard").classList.remove("hidden");
  localStorage.setItem("neon_session", user.email);
}
function logout() {
  localStorage.removeItem("neon_session");
  document.getElementById("dashboard").classList.add("hidden");
  document.getElementById("success-overlay").classList.add("hidden");
  card.classList.remove("signup-mode");
  closeFlow();
}
document.getElementById("logout-btn").onclick = logout;
document.getElementById("go-dashboard").onclick = () => {
  successOverlay.classList.add("hidden");
  const email = localStorage.getItem("neon_session");
  const user = email ? findUser(email) : null;
  if (user) showDashboard(user);
};
const savedSession = localStorage.getItem("neon_session");
if (savedSession && findUser(savedSession)) { showDashboard(findUser(savedSession)); }

const loginEmail = document.getElementById("login-email");
const rememberMe = document.getElementById("remember-me");
const savedEmail = localStorage.getItem("savedEmail");
if (savedEmail) { loginEmail.value = savedEmail; rememberMe.checked = true; }

let otpMode = "forgot"; let otpTimerId = null; let pendingUser = null; let currentOtp = "1234";
const flowPanel = document.getElementById("flow-panel");
const stepEmail = document.getElementById("step-email"); const stepOtp = document.getElementById("step-otp"); const stepNewPass = document.getElementById("step-newpass");
function showStep(step) { [stepEmail, stepOtp, stepNewPass].forEach(s => s.classList.add("hidden")); step.classList.remove("hidden"); }
function openFlow(step, mode) { otpMode = mode; flowPanel.classList.remove("hidden"); showStep(step); }
function closeFlow() { flowPanel.classList.add("hidden"); clearInterval(otpTimerId); }
document.querySelectorAll(".back-to-login").forEach(b => b.onclick = e => { e.preventDefault(); closeFlow(); card.classList.remove("signup-mode"); });
document.getElementById("forgot-link").onclick = e => { e.preventDefault(); openFlow(stepEmail, "forgot"); };
function startOtpTimer() {
  clearInterval(otpTimerId); let sec = 59;
  const timerEl = document.getElementById("otp-timer"); const resendBtn = document.getElementById("resend-btn");
  resendBtn.disabled = true; timerEl.textContent = "00:59";
  otpTimerId = setInterval(() => { sec--; timerEl.textContent = "00:" + String(sec).padStart(2, "0"); if (sec <= 0) { clearInterval(otpTimerId); resendBtn.disabled = false; timerEl.textContent = "00:00"; } }, 1000);
}
function clearOtp() { document.querySelectorAll(".otp-input").forEach(i => { i.value = ""; }); document.getElementById("otp-error").textContent = ""; document.getElementById("otp-0").focus(); }
async function sendOtpEmail(email, code) {
  if (window.emailjs && EMAILJS_PUBLIC_KEY !== "YOUR_PUBLIC_KEY") {
    try { await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, { to_email: email, otp_code: code }); return true; } catch (e) { console.log("EmailJS failed, using demo", e); return false; }
  }
  return false;
}
function openOtp(mode) { openFlow(stepOtp, mode); clearOtp(); startOtpTimer(); }
document.getElementById("send-code-btn").onclick = async () => {
  const email = document.getElementById("forgot-email"); const err = document.getElementById("forgot-email-error");
  clearError(email, err);
  if (email.value.trim() === "") { showError(email, err, "Email is required"); shakeScene(); return; }
  if (!email.value.includes("@")) { showError(email, err, "Email is not valid"); shakeScene(); return; }
  if (!findUser(email.value)) { showError(email, err, "No account with this email"); shakeScene(); return; }
  pendingUser = findUser(email.value);
  currentOtp = String(Math.floor(1000 + Math.random() * 9000));
  await sendOtpEmail(email.value, currentOtp);
  setLoading(document.getElementById("send-code-btn"), true, "SEND CODE");
  setTimeout(() => { setLoading(document.getElementById("send-code-btn"), false, "SEND CODE"); openOtp("forgot"); alert("Demo OTP: " + currentOtp); }, 800);
};
const otpInputs = document.querySelectorAll(".otp-input");
otpInputs.forEach((input, index) => {
  input.addEventListener("input", () => { input.value = input.value.replace(/[^0-9]/g, ""); if (input.value && index < 3) otpInputs[index + 1].focus(); });
  input.addEventListener("keydown", e => { if (e.key === "Backspace" && !input.value && index > 0) otpInputs[index - 1].focus(); });
  input.addEventListener("paste", e => { e.preventDefault(); const text = e.clipboardData.getData("text").replace(/[^0-9]/g, "").slice(0, 4); text.split("").forEach((ch, i) => { if (otpInputs[i]) otpInputs[i].value = ch; }); });
});
document.getElementById("resend-btn").onclick = () => { clearOtp(); startOtpTimer(); };
document.getElementById("verify-btn").onclick = () => {
  const code = Array.from(otpInputs).map(i => i.value).join("");
  const err = document.getElementById("otp-error"); err.textContent = "";
  if (code.length < 4) { err.textContent = "Please enter 4-digit code"; shakeScene(); return; }
  setLoading(document.getElementById("verify-btn"), true, "VERIFY & PROCEED");
  document.getElementById("otp-circle").classList.add("spin");
  setTimeout(() => {
    document.getElementById("otp-circle").classList.remove("spin");
    setLoading(document.getElementById("verify-btn"), false, "VERIFY & PROCEED");
    if (code !== currentOtp) { err.textContent = "Code is wrong"; shakeScene(); return; }
    clearInterval(otpTimerId);
    if (otpMode === "forgot") { showStep(stepNewPass); }
    else if (otpMode === "signup" && pendingUser) {
      const users = getUsers(); const idx = users.findIndex(u => u.email === pendingUser.email);
      if (idx >= 0) { users[idx].verified = true; saveUsers(users); }
      addLog(pendingUser.email, "SIGNUP VERIFIED"); const u = pendingUser; pendingUser = null; closeFlow(); showSuccess("Account Created", "Your account is verified"); localStorage.setItem("neon_session", u.email);
    } else if (otpMode === "login" && pendingUser) {
      addLog(pendingUser.email, "LOGIN SUCCESS"); const u = pendingUser; pendingUser = null; closeFlow(); showSuccess("Welcome Back", "Login successful"); localStorage.setItem("neon_session", u.email);
    }
  }, 900);
};
document.getElementById("save-pass-btn").onclick = async () => {
  const pass = document.getElementById("new-pass"); const err = document.getElementById("new-pass-error");
  clearError(pass, err); const msg = getPasswordError(pass.value);
  if (msg) { showError(pass, err, msg); shakeScene(); return; }
  const salt = makeSalt(); const hashed = await hashPassword(pass.value, salt);
  const users = getUsers(); const idx = users.findIndex(u => u.email === pendingUser.email);
  if (idx >= 0) { users[idx].password = hashed; users[idx].salt = salt; saveUsers(users); }
  addLog(pendingUser.email, "PASSWORD RESET");
  setLoading(document.getElementById("save-pass-btn"), true, "SAVE PASSWORD");
  setTimeout(() => { setLoading(document.getElementById("save-pass-btn"), false, "SAVE PASSWORD"); closeFlow(); showSuccess("Password Changed", "Login with your new password"); }, 1000);
};

document.querySelector("#login-btn").onclick = async () => {
  const email = document.getElementById("login-email"); const pass = document.getElementById("login-pass");
  const emailError = document.getElementById("login-email-error"); const passError = document.getElementById("login-pass-error");
  const captchaError = document.getElementById("login-captcha-error"); const lockMsg = document.getElementById("lock-msg");
  lockMsg.textContent = ""; captchaError.textContent = "";
  let ok = true; clearError(email, emailError); clearError(pass, passError);
  if (email.value.trim() === "") { showError(email, emailError, "Email is required"); ok = false; }
  else if (!email.value.includes("@")) { showError(email, emailError, "Email is not valid"); ok = false; }
  const msg = getPasswordError(pass.value);
  if (msg) { showError(pass, passError, msg); ok = false; }
  const capVal = document.getElementById("login-captcha").value;
  if (Number(capVal) !== loginCaptchaAns) { captchaError.textContent = "Captcha is wrong"; ok = false; }
  if (!ok) { shakeScene(); refreshCaptchas(); return; }
  const left = checkLock(email.value);
  if (left > 0) { lockMsg.textContent = "Account locked. Try again in " + left + " seconds"; shakeScene(); return; }
  const user = findUser(email.value);
  if (!user) { showError(email, emailError, "No account with this email"); addLog(email.value, "LOGIN FAILED - NO USER"); shakeScene(); return; }
  const salt = user.salt || "";
  const hashed = await hashPassword(pass.value, salt);
  const oldHashed = await hashPassword(pass.value, "");
  if (hashed !== user.password && oldHashed !== user.password) {
    const lockedNow = addFailedAttempt(email.value);
    addLog(email.value, "LOGIN FAILED - WRONG PASSWORD");
    if (lockedNow) lockMsg.textContent = "Account locked for 60 seconds"; else showError(pass, passError, "Wrong password");
    shakeScene(); refreshCaptchas(); return;
  }
  localStorage.setItem("fail_" + email.value, 0);
  if (rememberMe.checked) localStorage.setItem("savedEmail", email.value); else localStorage.removeItem("savedEmail");
  pendingUser = user;
  currentOtp = String(Math.floor(1000 + Math.random() * 9000));
  await sendOtpEmail(email.value, currentOtp);
  setLoading(document.querySelector("#login-btn"), true, "LOGIN");
  setTimeout(() => { setLoading(document.querySelector("#login-btn"), false, "LOGIN"); alert("Demo OTP: " + currentOtp); openOtp("login"); }, 800);
};

document.querySelector("#signup-btn").onclick = async () => {
  const name = document.getElementById("signup-name"); const email = document.getElementById("signup-email"); const pass = document.getElementById("signup-pass");
  const nameError = document.getElementById("signup-name-error"); const emailError = document.getElementById("signup-email-error"); const passError = document.getElementById("signup-pass-error");
  const captchaError = document.getElementById("signup-captcha-error"); captchaError.textContent = "";
  let ok = true; clearError(name, nameError); clearError(email, emailError); clearError(pass, passError);
  if (name.value.trim() === "") { showError(name, nameError, "Full Name is required"); ok = false; }
  if (email.value.trim() === "") { showError(email, emailError, "Email is required"); ok = false; }
  else if (!email.value.includes("@")) { showError(email, emailError, "Email is not valid"); ok = false; }
  else if (findUser(email.value)) { showError(email, emailError, "Account already exists"); ok = false; }
  const msg = getPasswordError(pass.value);
  if (msg) { showError(pass, passError, msg); ok = false; }
  if (Number(document.getElementById("signup-captcha").value) !== signupCaptchaAns) { captchaError.textContent = "Captcha is wrong"; ok = false; }
  if (!ok) { shakeScene(); refreshCaptchas(); return; }
  const salt = makeSalt(); const hashed = await hashPassword(pass.value, salt);
  pendingUser = { name: name.value, email: email.value.toLowerCase(), password: hashed, salt: salt, verified: false, created: new Date().toLocaleString() };
  const users = getUsers(); users.push(pendingUser); saveUsers(users);
  currentOtp = String(Math.floor(1000 + Math.random() * 9000));
  await sendOtpEmail(email.value, currentOtp);
  setLoading(document.querySelector("#signup-btn"), true, "CREATE ACCOUNT");
  setTimeout(() => { setLoading(document.querySelector("#signup-btn"), false, "CREATE ACCOUNT"); alert("Demo OTP: " + currentOtp); openOtp("signup"); }, 800);
};

document.getElementById("logs-link").onclick = e => {
  e.preventDefault();
  const logs = JSON.parse(localStorage.getItem("neon_logs") || "[]");
  const list = document.getElementById("logs-list");
  if (!logs.length) list.innerHTML = "<p>No logs yet</p>";
  else list.innerHTML = logs.map(l => `<div class="log-item"><b>${l.email}</b><br>${l.status}<br>${l.time}<br>${l.browser}</div>`).join("");
  document.getElementById("logs-panel").classList.remove("hidden");
};
document.getElementById("close-logs").onclick = () => document.getElementById("logs-panel").classList.add("hidden");
document.querySelectorAll(".footer-link[data-page]").forEach(a => a.onclick = e => { e.preventDefault(); alert(a.dataset.page + " page - coming soon"); });

// ENTER KEY - NEW
function onEnter(input, btnId) {
  if (!input) return;
  input.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); document.getElementById(btnId).click(); }
  });
}
onEnter(document.getElementById("login-email"), "login-btn");
onEnter(document.getElementById("login-pass"), "login-btn");
onEnter(document.getElementById("login-captcha"), "login-btn");
onEnter(document.getElementById("signup-name"), "signup-btn");
onEnter(document.getElementById("signup-email"), "signup-btn");
onEnter(document.getElementById("signup-pass"), "signup-btn");
onEnter(document.getElementById("signup-captcha"), "signup-btn");
onEnter(document.getElementById("forgot-email"), "send-code-btn");
onEnter(document.getElementById("new-pass"), "save-pass-btn");
otpInputs.forEach(input => {
  input.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); document.getElementById("verify-btn").click(); }
  });
});
// HIDE THEME ON SCROLL - MOBILE
const themeBtnForScroll = document.getElementById("theme-btn");
let lastScrollY = window.scrollY;
window.addEventListener("scroll", () => {
  const currentY = window.scrollY;
  if (currentY > 80 && currentY > lastScrollY) {
    themeBtnForScroll.classList.add("hide-theme");
  } else {
    themeBtnForScroll.classList.remove("hide-theme");
  }
  lastScrollY = currentY;
});
