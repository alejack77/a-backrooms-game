/* Install prompt, version label, changelog, and update banner. */
(function () {
  "use strict";
  const versionEl = document.getElementById("version-label");
  if (versionEl) versionEl.textContent = "v" + (window.ABG_VERSION || "?");
  if (versionEl) {
    var cheatTaps = [];
    var cheatLast = 0;
    function cheatTap(event) {
      if (event.stopPropagation) event.stopPropagation();
      var now = Date.now();
      if (now - cheatLast < 45) return;
      cheatLast = now;
      var kept = [];
      for (var i = 0; i < cheatTaps.length; i++) {
        if (now - cheatTaps[i] <= 3000) kept.push(cheatTaps[i]);
      }
      kept.push(now);
      cheatTaps = kept;
      if (cheatTaps.length >= 5 && window.ABG && typeof ABG.previewCheat === "function") {
        cheatTaps = [];
        ABG.previewCheat();
      }
    }
    versionEl.addEventListener("pointerup", cheatTap);
    versionEl.addEventListener("touchend", cheatTap);
    versionEl.addEventListener("click", function (event) {
      if (event.stopPropagation) event.stopPropagation();
    });
  }

  const log = document.getElementById("changelog");
  if (log && window.ABG_CHANGELOG) {
    window.ABG_CHANGELOG.forEach(function (entry) {
      const h = document.createElement("h3");
      h.textContent = "Version " + entry.version;
      log.appendChild(h);
      const ul = document.createElement("ul");
      entry.notes.forEach(function (note) {
        const li = document.createElement("li");
        li.textContent = note;
        ul.appendChild(li);
      });
      log.appendChild(ul);
    });
  }

  const banner = document.getElementById("update-banner");
  const iosHelp = document.getElementById("ios-help");
  let deferred = null;
  let hadController = "serviceWorker" in navigator && !!navigator.serviceWorker.controller;

  function showBanner() {
    if (banner) banner.hidden = false;
  }

  if (banner) {
    banner.addEventListener("click", function () {
      location.reload();
    });
  }

  const installBtn = document.getElementById("btn-install");
  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferred = event;
  });
  if (installBtn) {
    installBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      const ua = navigator.userAgent || "";
      const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      if (deferred) {
        deferred.prompt();
        deferred.userChoice.then(function () { deferred = null; });
        if (iosHelp) iosHelp.hidden = true;
        return;
      }
      if (iosHelp) {
        iosHelp.hidden = false;
        iosHelp.textContent = ios
          ? "On iPhone or iPad: tap Share, then Add to Home Screen."
          : "In Chrome: open the browser menu and choose Install app, or Add to Home Screen.";
      }
    });
  }

  const news = document.getElementById("btn-news");
  const newsBack = document.getElementById("btn-news-back");
  if (news) {
    news.addEventListener("click", function (event) {
      event.stopPropagation();
      document.getElementById("panel-title").hidden = true;
      document.getElementById("panel-news").hidden = false;
    });
  }
  if (newsBack) {
    newsBack.addEventListener("click", function () {
      document.getElementById("panel-news").hidden = true;
      document.getElementById("panel-title").hidden = false;
    });
  }

  const secure = location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (!("serviceWorker" in navigator) || !secure) return;
  var ver = window.ABG_VERSION || "31";
  navigator.serviceWorker.register("./sw.js?v=" + ver).catch(function () { /* offline first visit has nothing to register against */ });
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    var key = "abg-reloaded-" + ver;
    try {
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        location.reload();
        return;
      }
    } catch (e) { /* private mode can block storage; fall through to the banner */ }
    hadController = true;
    showBanner();
  });
})();
