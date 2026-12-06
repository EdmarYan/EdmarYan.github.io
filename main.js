(function () {
  "use strict";

  var STORAGE_KEY = "theme";
  var root = document.documentElement;
  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  // ---------------------------------------------------------------------------
  // 1. Theme Toggle + System Preference
  // ---------------------------------------------------------------------------
  var themeBtn = document.getElementById("theme-toggle");
  var themeLabel = document.getElementById("theme-label");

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

  // ---------------------------------------------------------------------------
  // 2. Hero Avatar Graceful Fallback (foto-perfil.webp -> placeholder-perfil.svg)
  // ---------------------------------------------------------------------------
  var heroAvatar = document.getElementById("hero-avatar");
  if (heroAvatar) {
    var applyAvatarFallback = function () {
      var fallback = heroAvatar.getAttribute("data-fallback");
      if (fallback && heroAvatar.getAttribute("src") !== fallback) {
        heroAvatar.setAttribute("src", fallback);
      }
    };
    heroAvatar.addEventListener("error", applyAvatarFallback, { once: true });
    if (heroAvatar.complete && heroAvatar.naturalWidth === 0) {
      applyAvatarFallback();
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Collapsible Case Architecture (open 1st on desktop, closed on mobile)
  // ---------------------------------------------------------------------------
  var caseDetailsList = document.querySelectorAll(".case-details");
  if (caseDetailsList.length > 0 && window.matchMedia("(min-width: 769px)").matches) {
    caseDetailsList[0].setAttribute("open", "");
  }

  // ---------------------------------------------------------------------------
  // 4. Copy Email + Live Toast Feedback
  // ---------------------------------------------------------------------------
  var toastEl = document.getElementById("live-feedback");
  var toastTimer = null;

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
      showToast("E-mail copiado!");
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(email).then(onSuccess, function () {
        if (fallbackCopy(email)) {
          onSuccess();
        } else {
          showToast("E-mail: " + email);
        }
      });
    } else if (fallbackCopy(email)) {
      onSuccess();
    } else {
      showToast("E-mail: " + email);
    }
  }

  document.querySelectorAll(".copy-email-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var email = btn.getAttribute("data-email");
      if (email) copyEmail(email, btn);
    });
  });

  // ---------------------------------------------------------------------------
  // 5. Project Track Filter & Stack-to-Project Dynamic Filter
  // ---------------------------------------------------------------------------
  var projectsSection = document.getElementById("projetos");
  var filterButtons = document.querySelectorAll(".filter-btn");
  var caseCards = Array.prototype.slice.call(document.querySelectorAll(".case-card"));
  var techFilterBar = document.getElementById("tech-filter-bar");
  var techFilterName = document.getElementById("tech-filter-name");
  var techFilterCount = document.getElementById("tech-filter-count");
  var clearTechBtn = document.getElementById("clear-tech-filter");
  var activeTrack = "all";
  var activeTechLabel = null;
  var stackButtons = [];

  function normalizeText(str) {
    return str
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  function tokenizeTag(label) {
    var normalized = normalizeText(label);
    var parts = normalized
      .split(/\s*[·/&]\s*/)
      .map(function (part) {
        return part.replace(/\s+\d+(?:\.\d+)*$/, "").trim();
      })
      .filter(Boolean);

    if (parts.indexOf(normalized) === -1) {
      parts.push(normalized);
    }
    return parts;
  }

  function tokensMatch(stackTokens, cardTagTokens) {
    for (var i = 0; i < stackTokens.length; i += 1) {
      var st = stackTokens[i];
      for (var j = 0; j < cardTagTokens.length; j += 1) {
        var ct = cardTagTokens[j];
        if (st === ct) return true;
        if (st.length >= 4 && ct.length >= 4) {
          if (ct.indexOf(st) !== -1 || st.indexOf(ct) !== -1) return true;
        }
      }
    }
    return false;
  }

  // Derive tech -> project card mapping strictly from existing card tags
  var cardTagsMap = caseCards.map(function (card) {
    var tagEls = Array.prototype.slice.call(card.querySelectorAll(".tag-list li"));
    return {
      card: card,
      tags: tagEls.map(function (li) {
        return {
          el: li,
          tokens: tokenizeTag(li.textContent),
        };
      }),
    };
  });

  function matchingTagElements(cardEntry, stackTokens) {
    return cardEntry.tags
      .filter(function (tag) {
        return tokensMatch(stackTokens, tag.tokens);
      })
      .map(function (tag) {
        return tag.el;
      });
  }

  function applyProjectFilters() {
    var visibleCount = 0;
    var activeStackTokens = activeTechLabel ? tokenizeTag(activeTechLabel) : null;

    cardTagsMap.forEach(function (entry) {
      var card = entry.card;
      var matchesTrack = activeTrack === "all" || card.getAttribute("data-track") === activeTrack;
      var matchedTagEls = activeStackTokens ? matchingTagElements(entry, activeStackTokens) : [];
      var matchesTech = !activeStackTokens || matchedTagEls.length > 0;
      var visible = matchesTrack && matchesTech;

      card.hidden = !visible;
      card.classList.toggle("is-highlighted", Boolean(activeStackTokens && visible));

      entry.tags.forEach(function (tag) {
        tag.el.classList.toggle("is-tag-match", matchedTagEls.indexOf(tag.el) !== -1);
      });

      if (visible) visibleCount += 1;
    });

    if (techFilterBar && techFilterName && techFilterCount) {
      if (activeTechLabel) {
        techFilterBar.hidden = false;
        techFilterName.textContent = activeTechLabel;
        techFilterCount.textContent =
          visibleCount === 1 ? "1 projeto" : visibleCount + " projetos";
      } else {
        techFilterBar.hidden = true;
      }
    }

    stackButtons.forEach(function (btn) {
      var isActive = activeTechLabel === btn.getAttribute("data-tech");
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  function clearTechFilter() {
    activeTechLabel = null;
    applyProjectFilters();
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeTrack = btn.getAttribute("data-filter") || "all";
      activeTechLabel = null;

      filterButtons.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });

      applyProjectFilters();
    });
  });

  if (clearTechBtn) {
    clearTechBtn.addEventListener("click", clearTechFilter);
  }

  // Upgrade Stack items that exist in project tags into interactive filter buttons
  document.querySelectorAll("#stack-grid .stack-list li").forEach(function (li) {
    var rawText = li.textContent.trim();
    var stackTokens = tokenizeTag(rawText);
    var hasMatches = cardTagsMap.some(function (entry) {
      return matchingTagElements(entry, stackTokens).length > 0;
    });
    if (!hasMatches) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "stack-tag-btn";
    btn.setAttribute("data-tech", rawText);
    btn.setAttribute("aria-pressed", "false");
    btn.textContent = rawText;

    btn.addEventListener("click", function () {
      if (activeTechLabel === rawText) {
        activeTechLabel = null;
      } else {
        activeTechLabel = rawText;
        activeTrack = "all";
        filterButtons.forEach(function (b) {
          var isAll = b.getAttribute("data-filter") === "all";
          b.classList.toggle("is-active", isAll);
          b.setAttribute("aria-pressed", String(isAll));
        });
        if (projectsSection) {
          projectsSection.scrollIntoView({
            behavior: prefersReducedMotion() ? "auto" : "smooth",
            block: "start",
          });
        }
      }
      applyProjectFilters();
    });

    li.textContent = "";
    li.classList.add("is-interactive");
    li.appendChild(btn);
    stackButtons.push(btn);
  });

  // ---------------------------------------------------------------------------
  // 6. Screenshots Discovery (1..3 per project) + Accessible Lightbox
  // ---------------------------------------------------------------------------
  var PROJECT_GALLERIES = {
    revitafisio: {
      title: "RevitaFisio — Gestão Clínica de Fisioterapia",
      placeholder: {
        src: "./assets/placeholder-revitafisio.svg",
        alt: "Placeholder do projeto RevitaFisio — API REST em Java 21 e Spring Boot",
        caption: "Placeholder — adicione assets/screenshots/revitafisio-1.webp (Swagger / API / telas).",
      },
      candidates: [
        {
          src: "./assets/screenshots/revitafisio-1.webp",
          alt: "RevitaFisio — Documentação OpenAPI/Swagger com endpoints de autenticação e agendamento",
          caption: "RevitaFisio — Documentação interativa OpenAPI / Swagger UI (37 endpoints).",
        },
        {
          src: "./assets/screenshots/revitafisio-2.webp",
          alt: "RevitaFisio — Painel administrativo com indicadores e busca de pacientes",
          caption: "RevitaFisio — Dashboard de gestão clínica e busca de pacientes.",
        },
        {
          src: "./assets/screenshots/revitafisio-3.webp",
          alt: "RevitaFisio — Suíte de testes automatizados e estrutura relacional",
          caption: "RevitaFisio — Cobertura de testes JUnit 5 e migrations PostgreSQL/Flyway.",
        },
      ],
    },
    rmh: {
      title: "RMH Gestão de Documentos",
      placeholder: {
        src: "./assets/placeholder-rmh.svg",
        alt: "Placeholder do projeto RMH Gestão de Documentos — Spring Boot 4.1 e PostgreSQL",
        caption: "Placeholder — adicione assets/screenshots/rmh-1.webp para exibir capturas reais.",
      },
      candidates: [
        {
          src: "./assets/screenshots/rmh-1.webp",
          alt: "RMH Gestão de Documentos — Interface principal de acervo e upload multipart",
          caption: "RMH Documentos — Acervo jurídico com upload multipart via UUID.",
        },
        {
          src: "./assets/screenshots/rmh-2.webp",
          alt: "RMH Gestão de Documentos — Histórico de pareceres e comentários",
          caption: "RMH Documentos — Pareceres cronológicos e streaming de download.",
        },
        {
          src: "./assets/screenshots/rmh-3.webp",
          alt: "RMH Gestão de Documentos — Estrutura de endpoints REST e Docker Compose",
          caption: "RMH Documentos — Endpoints REST e ambiente PostgreSQL via Docker Compose.",
        },
      ],
    },
    fisioterahub: {
      title: "FisioteraHUB / Fisio+ (SaaS Multi-tenant)",
      placeholder: {
        src: "./assets/placeholder-fisioterahub.svg",
        alt: "Placeholder da plataforma FisioteraHUB / Fisio+ — SaaS Multi-tenant em produção",
        caption: "Placeholder — adicione assets/screenshots/fisioterahub-1.webp com telas do produto.",
      },
      candidates: [
        {
          src: "./assets/screenshots/fisioterahub-1.webp",
          alt: "FisioteraHUB / Fisio+ — Painel administrativo da clínica com módulos e indicadores",
          caption: "FisioteraHUB / Fisio+ — Painel de gestão clínica com módulos ativos.",
        },
        {
          src: "./assets/screenshots/fisioterahub-2.webp",
          alt: "FisioteraHUB / Fisio+ — Agenda clínica com filtros por profissional, sala e status",
          caption: "FisioteraHUB / Fisio+ — Agenda clínica com visão por dia/semana/Kanban.",
        },
        {
          src: "./assets/screenshots/fisioterahub-3.webp",
          alt: "FisioteraHUB / Fisio+ Master — Painel SuperAdmin Multi-tenant e gestão de planos SaaS",
          caption: "FisioteraHUB / Fisio+ Master — Painel SuperAdmin Multi-tenant (clínicas e planos).",
        },
      ],
    },
    fritoz: {
      title: "FritoZ — Gestão Financeira, Estoque WAC & PDV",
      placeholder: {
        src: "./assets/placeholder-fritoz.svg",
        alt: "Placeholder do projeto FritoZ — PDV, estoque WAC e DRE em FastAPI",
        caption: "Placeholder — adicione assets/screenshots/fritoz-1.webp com o painel PDV/DRE.",
      },
      candidates: [
        {
          src: "./assets/screenshots/fritoz-1.webp",
          alt: "FritoZ — Módulo Vendas & PDV com catálogo, comanda e canais de venda",
          caption: "FritoZ — Vendas & PDV com catálogo, comanda em tempo real e cálculo de taxas.",
        },
        {
          src: "./assets/screenshots/fritoz-2.webp",
          alt: "FritoZ — Dashboard financeiro com DRE operacional e Curva ABC",
          caption: "FritoZ — DRE operacional, lucro líquido e Curva ABC.",
        },
        {
          src: "./assets/screenshots/fritoz-3.webp",
          alt: "FritoZ — Controle de insumos e ficha técnica (BOM)",
          caption: "FritoZ — Baixa atômica de estoque por ficha técnica (SELECT ... FOR UPDATE).",
        },
      ],
    },
    prepdata: {
      title: "PrepData — Árvore de Decisão + Motor SE/ENTÃO",
      placeholder: {
        src: "./assets/placeholder-prepdata.svg",
        alt: "Placeholder do projeto PrepData — Scikit-learn e motor de regras SE/ENTÃO",
        caption: "Placeholder — adicione assets/screenshots/prepdata-1.webp com saídas do modelo/auditoria.",
      },
      candidates: [
        {
          src: "./assets/screenshots/prepdata-1.webp",
          alt: "PrepData — Notebook executado com descrição do problema e preparação do ambiente",
          caption: "PrepData — Notebook executado (DecisionTreeClassifier + motor SE/ENTÃO).",
        },
        {
          src: "./assets/screenshots/prepdata-2.webp",
          alt: "PrepData — Execução dos 12 testes automatizados do motor de inferência",
          caption: "PrepData — Execução dos 12 testes do motor simbólico (motor.py).",
        },
        {
          src: "./assets/screenshots/prepdata-3.webp",
          alt: "PrepData — Auditoria das 27 combinações da base de regras",
          caption: "PrepData — Auditoria completa das 27 combinações em verificar_base.py.",
        },
      ],
    },
    "ai-tutor": {
      title: "AI-Tutor & AI Memory Ecosystem",
      placeholder: {
        src: "./assets/placeholder-ai-tutor.svg",
        alt: "Placeholder do projeto AI-Tutor — Hooks JSON e orquestração com ai-memory",
        caption: "Placeholder — adicione assets/screenshots/ai-tutor-1.webp com fluxo de hooks/memória.",
      },
      candidates: [
        {
          src: "./assets/screenshots/ai-tutor-1.webp",
          alt: "AI-Tutor — Interface web de conhecimento e backlinks do ai-memory",
          caption: "AI-Tutor — Integração com o servidor ai-memory e grafo de páginas.",
        },
        {
          src: "./assets/screenshots/ai-tutor-2.webp",
          alt: "AI-Tutor — Hooks de ciclo de vida e roteamento .ai-memory.toml",
          caption: "AI-Tutor — Hooks JSON (PreInvocation/PreToolUse/PostToolUse/Stop) e TOML.",
        },
        {
          src: "./assets/screenshots/ai-tutor-3.webp",
          alt: "AI-Tutor — Comparação entre políticas Tutor Socrático e comercial",
          caption: "AI-Tutor — Orçamento anti-loop retrieval-adaptativo e modos por contexto.",
        },
      ],
    },
  };

  var resolvedGalleries = {};
  Object.keys(PROJECT_GALLERIES).forEach(function (slug) {
    resolvedGalleries[slug] = [PROJECT_GALLERIES[slug].placeholder];
  });

  function probeImage(src) {
    return new Promise(function (resolve) {
      var tester = new Image();
      tester.onload = function () {
        resolve(tester.naturalWidth > 0);
      };
      tester.onerror = function () {
        resolve(false);
      };
      tester.src = src;
    });
  }

  function discoverProjectScreenshots(slug) {
    var config = PROJECT_GALLERIES[slug];
    if (!config) return;

    var found = [];
    var idx = 0;

    function nextProbe() {
      if (idx >= config.candidates.length) {
        if (found.length > 0) {
          resolvedGalleries[slug] = found;
          var cardImg = document.querySelector('.case-media img[data-slug="' + slug + '"]');
          var badge = document.querySelector('.case-media-trigger[data-project="' + slug + '"] .media-badge');
          if (cardImg) {
            cardImg.src = found[0].src;
            cardImg.alt = found[0].alt;
          }
          if (badge) {
            badge.textContent = found.length > 1 ? "1/" + found.length : "Ampliar";
          }
        }
        return;
      }

      var candidate = config.candidates[idx];
      probeImage(candidate.src).then(function (exists) {
        if (exists) {
          found.push(candidate);
          idx += 1;
          nextProbe();
        } else {
          idx = config.candidates.length;
          nextProbe();
        }
      });
    }

    nextProbe();
  }

  Object.keys(PROJECT_GALLERIES).forEach(discoverProjectScreenshots);

  // Lightbox State & Focus Trap
  var lightbox = document.getElementById("lightbox");
  var lightboxTitle = document.getElementById("lightbox-title");
  var lightboxCounter = document.getElementById("lightbox-counter");
  var lightboxImg = document.getElementById("lightbox-img");
  var lightboxCaption = document.getElementById("lightbox-caption");
  var lightboxClose = document.getElementById("lightbox-close");
  var lightboxPrev = document.getElementById("lightbox-prev");
  var lightboxNext = document.getElementById("lightbox-next");
  var lightboxDots = document.getElementById("lightbox-dots");

  var lbSlug = null;
  var lbIndex = 0;
  var lbTrigger = null;

  function renderLightboxSlide() {
    if (!lbSlug || !lightbox) return;
    var slides = resolvedGalleries[lbSlug] || [];
    if (slides.length === 0) return;

    if (lbIndex < 0) lbIndex = slides.length - 1;
    if (lbIndex >= slides.length) lbIndex = 0;

    var slide = slides[lbIndex];
    var total = slides.length;

    lightboxTitle.textContent = PROJECT_GALLERIES[lbSlug].title;
    lightboxCounter.textContent = (lbIndex + 1) + "/" + total;
    lightboxImg.src = slide.src;
    lightboxImg.alt = slide.alt;
    lightboxCaption.textContent = slide.caption;

    var multi = total > 1;
    if (lightboxPrev) lightboxPrev.disabled = !multi;
    if (lightboxNext) lightboxNext.disabled = !multi;

    if (lightboxDots) {
      lightboxDots.innerHTML = "";
      lightboxDots.hidden = !multi;
      if (multi) {
        slides.forEach(function (_, idx) {
          var dot = document.createElement("button");
          dot.type = "button";
          dot.className = "lightbox-dot" + (idx === lbIndex ? " is-active" : "");
          dot.setAttribute("role", "tab");
          dot.setAttribute("aria-selected", String(idx === lbIndex));
          dot.setAttribute("aria-label", "Imagem " + (idx + 1) + " de " + total);
          dot.addEventListener("click", function () {
            lbIndex = idx;
            renderLightboxSlide();
          });
          lightboxDots.appendChild(dot);
        });
      }
    }
  }

  function getLightboxFocusable() {
    if (!lightbox) return [];
    return Array.prototype.slice
      .call(
        lightbox.querySelectorAll(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        )
      )
      .filter(function (el) {
        return !el.hidden && el.offsetParent !== null;
      });
  }

  function openLightbox(slug, triggerEl) {
    if (!lightbox || !PROJECT_GALLERIES[slug]) return;
    lbSlug = slug;
    lbIndex = 0;
    lbTrigger = triggerEl || document.activeElement;
    renderLightboxSlide();
    lightbox.hidden = false;
    document.body.classList.add("modal-open");
    if (lightboxClose) lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove("modal-open");
    if (lbTrigger && typeof lbTrigger.focus === "function") {
      lbTrigger.focus();
    }
    lbSlug = null;
    lbTrigger = null;
  }

  document.querySelectorAll(".case-media-trigger").forEach(function (trigger) {
    trigger.addEventListener("click", function () {
      var slug = trigger.getAttribute("data-project");
      if (slug) openLightbox(slug, trigger);
    });
  });

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) {
    lightboxPrev.addEventListener("click", function () {
      lbIndex -= 1;
      renderLightboxSlide();
    });
  }
  if (lightboxNext) {
    lightboxNext.addEventListener("click", function () {
      lbIndex += 1;
      renderLightboxSlide();
    });
  }
  document.querySelectorAll("[data-lightbox-close]").forEach(function (el) {
    el.addEventListener("click", closeLightbox);
  });

  document.addEventListener("keydown", function (e) {
    if (!lightbox || lightbox.hidden) return;

    if (e.key === "Escape") {
      e.preventDefault();
      closeLightbox();
      return;
    }

    var slides = resolvedGalleries[lbSlug] || [];
    if (slides.length > 1) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        lbIndex -= 1;
        renderLightboxSlide();
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        lbIndex += 1;
        renderLightboxSlide();
        return;
      }
      if (e.key === "Home") {
        e.preventDefault();
        lbIndex = 0;
        renderLightboxSlide();
        return;
      }
      if (e.key === "End") {
        e.preventDefault();
        lbIndex = slides.length - 1;
        renderLightboxSlide();
        return;
      }
    }

    if (e.key === "Tab") {
      var focusables = getLightboxFocusable();
      if (focusables.length === 0) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // ---------------------------------------------------------------------------
  // 7. Scroll-Spy on Sticky Navigation
  // ---------------------------------------------------------------------------
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".site-nav a[data-section]"));
  var trackedSections = navLinks
    .map(function (link) {
      return document.getElementById(link.getAttribute("data-section"));
    })
    .filter(Boolean);

  function setActiveNav(sectionId) {
    navLinks.forEach(function (link) {
      var active = link.getAttribute("data-section") === sectionId;
      link.classList.toggle("is-active", active);
      if (active) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  if ("IntersectionObserver" in window && trackedSections.length > 0) {
    var visibleSections = new Set();
    var navObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            visibleSections.add(entry.target.id);
          } else {
            visibleSections.delete(entry.target.id);
          }
        });
        for (var i = 0; i < trackedSections.length; i += 1) {
          if (visibleSections.has(trackedSections[i].id)) {
            setActiveNav(trackedSections[i].id);
            break;
          }
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: 0.01 }
    );

    trackedSections.forEach(function (sec) {
      navObserver.observe(sec);
    });

    window.addEventListener(
      "scroll",
      function () {
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
          setActiveNav("contato");
        }
      },
      { passive: true }
    );
  }

  // ---------------------------------------------------------------------------
  // 8. Smooth Card Reveal on Scroll (IntersectionObserver, reduced-motion safe)
  // ---------------------------------------------------------------------------
  if ("IntersectionObserver" in window && !prefersReducedMotion()) {
    var revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -40px 0px", threshold: 0.08 }
    );

    caseCards.forEach(function (card) {
      var rect = card.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95) {
        card.classList.add("is-visible");
      } else {
        card.classList.add("reveal-ready");
        revealObserver.observe(card);
      }
    });
  }
})();
