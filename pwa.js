const PWA_UPDATE_KEY = "code-aeb-update-available";

let deferredInstallPrompt = null;
let waitingWorker = null;

function isIndexPage() {
  return Boolean(document.getElementById("categories-container"));
}

function createPwaNotice() {
  if (document.getElementById("pwa-notice")) return;

  const notice = document.createElement("div");
  notice.id = "pwa-notice";
  notice.dir = "rtl";
  notice.style.cssText = "position:fixed;z-index:9999;bottom:1rem;right:1rem;left:1rem;max-width:520px;margin:auto;padding:.75rem 1rem;border:1px solid #444;border-top:3px solid #d12f3c;border-radius:.75rem;background:#191919;color:#fff;box-shadow:0 8px 25px rgba(0,0,0,.25);display:none;align-items:center;justify-content:space-between;gap:.75rem;";

  const text = document.createElement("span");
  text.id = "pwa-notice-text";

  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;gap:.5rem;flex-shrink:0;";

  const installButton = document.createElement("button");
  installButton.id = "pwa-install-button";
  installButton.type = "button";
  installButton.className = "btn btn-danger btn-sm";
  installButton.textContent = "تثبيت التطبيق";
  installButton.style.display = "none";

  const updateButton = document.createElement("button");
  updateButton.id = "pwa-update-button";
  updateButton.type = "button";
  updateButton.className = "btn btn-danger btn-sm";
  updateButton.textContent = "تحديث الآن";
  updateButton.style.display = "none";

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "btn-close btn-close-white";
  closeButton.setAttribute("aria-label", "إغلاق");

  actions.append(installButton, updateButton, closeButton);
  notice.append(text, actions);
  document.body.appendChild(notice);

  closeButton.addEventListener("click", hidePwaNotice);

  installButton.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    hidePwaNotice();
  });

  updateButton.addEventListener("click", () => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: "SKIP_WAITING" });
    }
  });
}

function showPwaNotice(message) {
  if (!isIndexPage()) return;

  createPwaNotice();
  const notice = document.getElementById("pwa-notice");
  const text = document.getElementById("pwa-notice-text");
  text.textContent = message;
  notice.style.display = "flex";
}

function hidePwaNotice() {
  const notice = document.getElementById("pwa-notice");
  if (notice) notice.style.display = "none";
}

window.addEventListener("beforeinstallprompt", (event) => {
  if (!isIndexPage()) return;

  event.preventDefault();
  deferredInstallPrompt = event;
  createPwaNotice();

  const installButton = document.getElementById("pwa-install-button");
  installButton.style.display = "inline-block";
  showPwaNotice("يمكنك تثبيت التطبيق للاستخدام بسهولة.");
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  hidePwaNotice();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("./sw.js");

      if (registration.waiting && isIndexPage()) {
        waitingWorker = registration.waiting;
        createPwaNotice();
        document.getElementById("pwa-update-button").style.display = "inline-block";
        showPwaNotice("يتوفر تحديث جديد للتطبيق.");
      }

      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        if (!worker) return;

        worker.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller && isIndexPage()) {
            waitingWorker = worker;
            createPwaNotice();
            document.getElementById("pwa-update-button").style.display = "inline-block";
            showPwaNotice("يتوفر تحديث جديد للتطبيق.");
          }
        });
      });

      navigator.serviceWorker.addEventListener("controllerchange", () => {
        window.location.reload();
      });
    } catch (error) {
      console.error("Service worker registration failed:", error);
    }
  });
}
