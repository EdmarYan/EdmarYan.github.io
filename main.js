(function () {
  "use strict";

  var STORAGE_KEY = "theme";
  var root = document.documentElement;
  var themeBtn = document.getElementById("theme-toggle");
  var themeLabel = document.getElementById("theme-label");
  var toastEl = document.getElementById("live-feedback");
  var toastTimer = null;

  function currentTheme() {
    var attr = root.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") return attr;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function applyTheme(theme, persist) {
    root.setAttribute("data-theme", theme);
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch (err) {
        // Ignore storage errors in restricted contexts
      }
    }
    if (themeBtn && themeLabel) {
      var isDark = theme === "dark";
      themeBtn.setAttribute("aria-pressed", String(isDark));
      themeLabel.textContent = isDark ? "Claro" : "Escuro";
    }
  }

  applyTheme(currentTheme(), false);

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      applyTheme(next, true);
    });
  }

  if (window.matchMedia) {
    var mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    var onSystemChange = function (e) {
      var saved = null;
      try {
        saved = localStorage.getItem(STORAGE_KEY);
      } catch (err) {
        saved = null;
      }
      if (!saved) {
        applyTheme(e.matches ? "dark" : "light", false);
      }
    };
    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", onSystemChange);
    }
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 2400);
  }

  function fallbackCopy(text) {
    var textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  function copyEmail(email, btn) {
    var labelEl = btn.querySelector(".copy-label");
    var originalText = labelEl ? labelEl.textContent : "";

    var onSuccess = function () {
      if (labelEl) {
        labelEl.textContent = "Copiado!";
        window.setTimeout(function () {
          labelEl.textContent = originalText;
        }, 2000);
      }
      showToast("E-mail copiado: " + email);
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(email).then(onSuccess, function () {
        if (fallbackCopy(email)) onSuccess();
      });
    } else if (fallbackCopy(email)) {
      onSuccess();
    } else {
      showToast("E-mail: " + email);
    }
  }

  var copyButtons = document.querySelectorAll(".copy-email-btn");
  copyButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var email = btn.getAttribute("data-email");
      if (email) copyEmail(email, btn);
    });
  });

  // Project track filter
  var filterButtons = document.querySelectorAll(".filter-btn");
  var caseCards = document.querySelectorAll(".case-card");

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var track = btn.getAttribute("data-filter");

      filterButtons.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });

      caseCards.forEach(function (card) {
        var cardTrack = card.getAttribute("data-track");
        var show = track === "all" || cardTrack === track;
        card.hidden = !show;
      });
    });
  });
})();
