/* ==========================================================================
   Pablo & Mateo — 24.12.2026
   Interactividad, cielo estrellado optimizado, revelaciones y música opcional
   ========================================================================== */

(() => {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. Cielo nocturno: estrellas, polvo luminoso y destellos interactivos
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById("starfield");
  const ctx = canvas ? canvas.getContext("2d") : null;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];
  let dust = [];
  let bursts = [];
  let shootingStars = [];
  let animFrameId = null;
  let lastTime = 0;
  let nextShootingStarAt = 7000;

  function initStarfield() {
    if (!canvas || !ctx) return;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      populateSky();
      if (prefersReducedMotion) renderStaticSky();
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    if (!prefersReducedMotion) {
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          cancelAnimationFrame(animFrameId);
          animFrameId = null;
        } else if (!animFrameId) {
          lastTime = performance.now();
          animFrameId = requestAnimationFrame(tick);
        }
      });
      lastTime = performance.now();
      animFrameId = requestAnimationFrame(tick);
    }
  }

  function populateSky() {
    const area = width * height;
    const starCount = Math.min(140, Math.max(55, Math.floor(area / 11500)));
    const dustCount = Math.min(34, Math.max(14, Math.floor(area / 45000)));

    stars = Array.from({ length: starCount }, () => {
      const tintPick = Math.random();
      let color = "240, 246, 255";
      if (tintPick < 0.35) color = "175, 210, 255";
      else if (tintPick < 0.55) color = "212, 232, 255";

      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.35 + 0.35,
        baseAlpha: Math.random() * 0.55 + 0.18,
        twinkleSpeed: Math.random() * 0.0014 + 0.0005,
        phase: Math.random() * Math.PI * 2,
        color,
      };
    });

    dust = Array.from({ length: dustCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.1 + 0.8,
      vx: (Math.random() - 0.5) * 0.09,
      vy: -(Math.random() * 0.14 + 0.05),
      alpha: Math.random() * 0.18 + 0.06,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  function spawnShootingStar(customOrigin) {
    if (prefersReducedMotion || !width || !height) return;
    const startX = customOrigin ? customOrigin.x : width * (0.15 + Math.random() * 0.65);
    const startY = customOrigin ? customOrigin.y : height * (0.06 + Math.random() * 0.28);
    const angle = (Math.PI / 180) * (20 + Math.random() * 18);
    const speed = 0.52 + Math.random() * 0.24;

    shootingStars.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      length: 75 + Math.random() * 65,
      life: 0,
      maxLife: 900 + Math.random() * 350,
    });
  }

  function burstStarlight(clientX, clientY, count = 14) {
    if (prefersReducedMotion || !ctx) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 0.35 + Math.random() * 1.25;
      bursts.push({
        x: clientX,
        y: clientY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.15,
        r: Math.random() * 1.9 + 0.8,
        alpha: 0.9,
        decay: 0.012 + Math.random() * 0.012,
      });
    }
  }

  function renderStaticSky() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    for (const s of stars) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.color}, ${s.baseAlpha})`;
      ctx.fill();
    }
  }

  function tick(now) {
    const dt = Math.min(48, now - lastTime);
    lastTime = now;

    ctx.clearRect(0, 0, width, height);

    // Estrellas titilantes
    for (const s of stars) {
      const wave = 0.6 + 0.4 * Math.sin(now * s.twinkleSpeed + s.phase);
      const alpha = s.baseAlpha * wave;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.color}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    // Polvo luminoso ascendente muy suave
    for (const d of dust) {
      d.x += d.vx * (dt * 0.06);
      d.y += d.vy * (dt * 0.06);

      if (d.y < -10) {
        d.y = height + 10;
        d.x = Math.random() * width;
      }
      if (d.x < -10) d.x = width + 10;
      if (d.x > width + 10) d.x = -10;

      const glow = d.alpha * (0.65 + 0.35 * Math.sin(now * 0.0009 + d.phase));
      const grad = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 3.2);
      grad.addColorStop(0, `rgba(186, 217, 255, ${glow.toFixed(3)})`);
      grad.addColorStop(1, "rgba(186, 217, 255, 0)");
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * 3.2, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Estrellas fugaces ocasionales
    if (now > nextShootingStarAt) {
      spawnShootingStar();
      nextShootingStarAt = now + 13000 + Math.random() * 11000;
    }

    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const st = shootingStars[i];
      st.life += dt;
      st.x += st.vx * dt;
      st.y += st.vy * dt;

      const progress = st.life / st.maxLife;
      if (progress >= 1) {
        shootingStars.splice(i, 1);
        continue;
      }

      const opacity = Math.sin(progress * Math.PI) * 0.72;
      const tailX = st.x - st.vx * (st.length / 0.65);
      const tailY = st.y - st.vy * (st.length / 0.65);

      const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
      grad.addColorStop(0, `rgba(240, 248, 255, ${opacity.toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(169, 206, 255, ${(opacity * 0.45).toFixed(3)})`);
      grad.addColorStop(1, "rgba(169, 206, 255, 0)");

      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(tailX, tailY);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.3;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    // Destellos de luz interactivos
    for (let i = bursts.length - 1; i >= 0; i--) {
      const p = bursts[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.982;
      p.vy *= 0.982;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        bursts.splice(i, 1);
        continue;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(210, 232, 255, ${p.alpha.toFixed(3)})`;
      ctx.fill();
    }

    animFrameId = requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     2. Apertura del regalo y transición suave a la carta
     ------------------------------------------------------------------------ */
  const openGiftBtn = document.getElementById("openGiftBtn");
  const letterEl = document.getElementById("carta");
  const firstSection = document.getElementById("seccion-1");
  const topBar = document.getElementById("topBar");
  const progressFill = document.getElementById("progressFill");
  const chapterIndicator = document.getElementById("chapterIndicator");

  let isOpened = false;

  function openGift(sourceEvent, skipScroll = false) {
    if (isOpened) {
      if (!skipScroll) scrollToSection(firstSection);
      return;
    }

    isOpened = true;
    document.body.classList.remove("is-locked");
    document.body.classList.add("is-mounting");
    if (letterEl) letterEl.setAttribute("aria-hidden", "false");

    if (sourceEvent && openGiftBtn) {
      const rect = openGiftBtn.getBoundingClientRect();
      burstStarlight(rect.left + rect.width / 2, rect.top + rect.height / 2, 22);
    }

    if (openGiftBtn) {
      const textEl = openGiftBtn.querySelector(".open-gift-btn__text");
      if (textEl) textEl.textContent = "Seguir leyendo";
    }

    // Activar transición suave en el siguiente fotograma
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.body.classList.add("is-opened");
        setupLetterObservers();
        revealVisibleElements();
        updateProgress();
      });
    });

    // Desplazamiento suave hacia la Sección 1 una vez desbloqueada la carta
    if (!skipScroll) {
      window.setTimeout(() => {
        scrollToSection(firstSection);
      }, 220);
    }

    // Mostrar cabecera flotante suavemente
    window.setTimeout(() => {
      if (topBar) topBar.classList.add("is-visible");
      updateProgress();
    }, 520);
  }

  function scrollToSection(el) {
    if (!el) return;
    el.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  if (openGiftBtn) {
    openGiftBtn.addEventListener("click", (event) => openGift(event));
  }

  /* ------------------------------------------------------------------------
     3. Barra de progreso discreta y capítulo activo
     ------------------------------------------------------------------------ */
  let progressTicking = false;

  function updateProgress() {
    progressTicking = false;
    if (!isOpened || !progressFill) return;

    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
    progressFill.style.width = `${(ratio * 100).toFixed(2)}%`;

    if (topBar) {
      topBar.classList.toggle("is-visible", scrollTop > 120 || isOpened);
    }

    revealVisibleElements();
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!progressTicking) {
        progressTicking = true;
        requestAnimationFrame(updateProgress);
      }
    },
    { passive: true }
  );

  // Actualizar indicador de capítulo actual y aparición progresiva (optimizado para iOS Safari)
  const chapters = document.querySelectorAll(".chapter[data-chapter]");
  const revealItems = document.querySelectorAll(".reveal");
  const finaleSection = document.getElementById("cierre");
  let observersInitialized = false;
  let finaleTriggered = false;

  function revealVisibleElements() {
    if (!isOpened) return;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    revealItems.forEach((el) => {
      if (el.classList.contains("is-visible")) return;
      const rect = el.getBoundingClientRect();
      if (rect.top <= vh * 0.94 && rect.bottom >= 0) {
        el.classList.add("is-visible");
      }
    });
  }

  function setupLetterObservers() {
    if (observersInitialized) return;
    observersInitialized = true;

    if ("IntersectionObserver" in window && chapters.length && chapterIndicator) {
      const chapterObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              const label = entry.target.getAttribute("data-chapter");
              if (label) chapterIndicator.textContent = label;
            }
          }
        },
        { rootMargin: "-35% 0px -50% 0px", threshold: 0.01 }
      );
      chapters.forEach((section) => chapterObserver.observe(section));
    }

    if (!prefersReducedMotion && "IntersectionObserver" in window && revealItems.length) {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          }
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.05 }
      );
      revealItems.forEach((el) => revealObserver.observe(el));
    } else {
      revealItems.forEach((el) => el.classList.add("is-visible"));
    }

    if (finaleSection && "IntersectionObserver" in window) {
      const finaleObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              finaleSection.classList.add("is-active");
              if (!finaleTriggered) {
                finaleTriggered = true;
                window.setTimeout(() => {
                  spawnShootingStar();
                  burstStarlight(window.innerWidth * 0.5, window.innerHeight * 0.48, 24);
                }, 550);
              }
            }
          }
        },
        { threshold: 0.3 }
      );
      finaleObserver.observe(finaleSection);
    } else if (finaleSection) {
      finaleSection.classList.add("is-active");
    }
  }

  /* ------------------------------------------------------------------------
     5. Detalles interactivos: frases que se revelan al pulsar
     ------------------------------------------------------------------------ */
  const whisperTriggers = document.querySelectorAll("[data-whisper]");
  whisperTriggers.forEach((btn) => {
    btn.addEventListener("click", (event) => {
      if (btn.classList.contains("is-revealed")) return;
      btn.classList.add("is-revealed");
      btn.setAttribute("aria-expanded", "true");

      const promptEl = btn.querySelector(".whisper-trigger__prompt");
      if (promptEl) {
        promptEl.innerHTML =
          '<span class="whisper-trigger__star" aria-hidden="true">✦</span> Para ti';
      }

      const rect = btn.getBoundingClientRect();
      const x = event.clientX || rect.left + rect.width / 2;
      const y = event.clientY || rect.top + rect.height / 2;
      burstStarlight(x, y, 16);
    });
  });

  /* ------------------------------------------------------------------------
     6. Constelación interactiva de promesas (Sección 5)
     ------------------------------------------------------------------------ */
  const promiseBtns = document.querySelectorAll(".promise-btn");
  const promiseCounter = document.getElementById("promiseCounter");

  function updatePromiseCounter() {
    if (!promiseCounter) return;
    const litCount = document.querySelectorAll(".promise-btn.is-lit").length;
    const total = promiseBtns.length;
    if (litCount === total) {
      promiseCounter.textContent = "Todas encendidas ✦";
    } else {
      promiseCounter.textContent = `${litCount} / ${total}`;
    }
  }

  promiseBtns.forEach((btn) => {
    btn.addEventListener("click", (event) => {
      const willLight = !btn.classList.contains("is-lit");
      btn.classList.toggle("is-lit", willLight);
      btn.setAttribute("aria-pressed", String(willLight));
      updatePromiseCounter();

      if (willLight) {
        const star = btn.querySelector(".promise-btn__star");
        const rect = (star || btn).getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        burstStarlight(x, y, 10);
      }
    });
  });

  /* ------------------------------------------------------------------------
     7. Menú de índice de capítulos
     ------------------------------------------------------------------------ */
  const indexToggle = document.getElementById("indexToggle");
  const chapterDrawer = document.getElementById("chapterDrawer");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const drawerClose = document.getElementById("drawerClose");
  const drawerLinks = document.querySelectorAll(".chapter-drawer__list a");

  function setDrawerOpen(open) {
    if (!chapterDrawer || !indexToggle) return;
    chapterDrawer.classList.toggle("is-open", open);
    chapterDrawer.setAttribute("aria-hidden", String(!open));
    indexToggle.setAttribute("aria-expanded", String(open));
  }

  if (indexToggle) indexToggle.addEventListener("click", () => setDrawerOpen(true));
  if (drawerClose) drawerClose.addEventListener("click", () => setDrawerOpen(false));
  if (drawerBackdrop) drawerBackdrop.addEventListener("click", () => setDrawerOpen(false));

  drawerLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const targetId = link.getAttribute("href");
      const target = targetId ? document.querySelector(targetId) : null;
      setDrawerOpen(false);
      if (!isOpened) openGift(null, true);
      window.setTimeout(() => scrollToSection(target), 220);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && chapterDrawer && chapterDrawer.classList.contains("is-open")) {
      setDrawerOpen(false);
    }
  });

  /* ------------------------------------------------------------------------
     8. Cierre especial ("Te quiero, mi niño")
     ------------------------------------------------------------------------ */
  const sparkleAgainBtn = document.getElementById("sparkleAgainBtn");
  const backToTopBtn = document.getElementById("backToTopBtn");
  const brandMark = document.getElementById("brandMark");

  if (sparkleAgainBtn) {
    sparkleAgainBtn.addEventListener("click", (event) => {
      const rect = sparkleAgainBtn.getBoundingClientRect();
      burstStarlight(
        event.clientX || rect.left + rect.width / 2,
        event.clientY || rect.top + rect.height / 2,
        20
      );
      spawnShootingStar();
    });
  }

  function returnToTop(event) {
    if (event) event.preventDefault();
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  if (backToTopBtn) backToTopBtn.addEventListener("click", returnToTop);
  if (brandMark) brandMark.addEventListener("click", returnToTop);

  /* ------------------------------------------------------------------------
     9. Reproductor de música opcional y discreto
        - Nunca se reproduce automáticamente.
        - Si existe assets/musica.mp3 (o .m4a/.ogg), lo reproduce suavemente.
        - Si aún no se ha añadido un archivo, ofrece una melodía nocturna
          ambiental generada con Web Audio API para que el botón funcione
          siempre de forma delicada.
     ------------------------------------------------------------------------ */
  const audioEl = document.getElementById("bgMusic");
  const audioToggle = document.getElementById("audioToggle");
  const audioLabel = document.getElementById("audioLabel");
  const coverAudioHint = document.getElementById("coverAudioHint");
  const coverAudioText = document.getElementById("coverAudioText");

  let isPlaying = false;
  let audioMode = "unknown"; // "file" | "ambient" | "unknown"

  // Sintetizador ambiental nocturno muy suave (respaldo si aún no hay archivo MP3)
  let audioCtx = null;
  let masterGain = null;
  let ambientTimer = null;
  let chordStep = 0;

  // Progresión nocturna suave en Re mayor / Si menor (frecuencias en Hz)
  const ambientChords = [
    [293.66, 369.99, 440.0, 554.37], // Dmaj7
    [246.94, 293.66, 369.99, 440.0], // Bm7
    [196.0, 293.66, 369.99, 493.88], // Gmaj7
    [220.0, 277.18, 329.63, 440.0],  // Aadd9
  ];

  function startAmbientNocturne() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(0.11, now + 1.6);

    const playChord = () => {
      if (!audioCtx || !masterGain || !isPlaying) return;
      const notes = ambientChords[chordStep % ambientChords.length];
      chordStep += 1;

      const t0 = audioCtx.currentTime;
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const noteGain = audioCtx.createGain();
        const filter = audioCtx.createBiquadFilter();

        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, t0 + idx * 0.28);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(760, t0);

        const peak = idx === 0 ? 0.22 : 0.11;
        const start = t0 + idx * 0.28;
        noteGain.gain.setValueAtTime(0.0001, start);
        noteGain.gain.exponentialRampToValueAtTime(peak, start + 1.4);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, start + 5.6);

        osc.connect(filter);
        filter.connect(noteGain);
        noteGain.connect(masterGain);

        osc.start(start);
        osc.stop(start + 5.8);
      });
    };

    playChord();
    clearInterval(ambientTimer);
    ambientTimer = window.setInterval(playChord, 5200);
    return true;
  }

  function stopAmbientNocturne() {
    clearInterval(ambientTimer);
    ambientTimer = null;
    if (audioCtx && masterGain) {
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.8);
    }
  }

  function updateAudioUI() {
    if (audioToggle) {
      audioToggle.classList.toggle("is-playing", isPlaying);
      audioToggle.setAttribute("aria-pressed", String(isPlaying));
      audioToggle.setAttribute(
        "aria-label",
        isPlaying ? "Pausar música" : "Reproducir música"
      );
    }
    if (audioLabel) {
      audioLabel.textContent = isPlaying ? "Pausar" : "Música";
    }
    if (coverAudioHint) {
      coverAudioHint.classList.toggle("is-playing", isPlaying);
    }
    if (coverAudioText) {
      coverAudioText.textContent = isPlaying
        ? "Música sonando · pulsar para pausar"
        : "Añadir música suave (opcional)";
    }
  }

  async function toggleAudio() {
    if (isPlaying) {
      isPlaying = false;
      if (audioMode === "file" && audioEl) {
        audioEl.pause();
      } else {
        stopAmbientNocturne();
      }
      updateAudioUI();
      return;
    }

    // Si sabemos que el archivo no está disponible, iniciamos el ambiente suave directamente
    if (audioMode === "ambient") {
      isPlaying = true;
      startAmbientNocturne();
      updateAudioUI();
      return;
    }

    // Intentamos reproducir assets/musica.mp3 primero
    if (audioEl) {
      try {
        audioEl.volume = 0.55;
        await audioEl.play();
        audioMode = "file";
        isPlaying = true;
        updateAudioUI();
        return;
      } catch (_err) {
        // No existe archivo aún o no se pudo cargar -> respaldo ambiental nocturno
        audioMode = "ambient";
      }
    }

    isPlaying = true;
    const started = startAmbientNocturne();
    if (!started) isPlaying = false;
    updateAudioUI();
  }

  if (audioToggle) audioToggle.addEventListener("click", toggleAudio);
  if (coverAudioHint) coverAudioHint.addEventListener("click", toggleAudio);

  /* Inicialización */
  initStarfield();
})();
