/**
 * Hiba & Aiman — Recovered Original Template Logic (Offline/Safe Draft)
 * - Silent cover & zero audio/R2 music config
 * - RSVP & Wishes disconnected from old couple's Firebase/live records
 * - Peeking cat scroll sprite, IST countdown, Calendar .ics, Gallery lightbox
 */
(function () {
  "use strict";

  const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const byId = (id) => document.getElementById(id);

  /* ── 1. Cover video fallback & Open Invite transition ── */
  const landing = byId("landing");
  const vid = byId("chand");
  const openBtn = byId("openBtn");
  const main = byId("main");
  const bgmAudio = byId("bgmAudio");
  const bgmBtn = byId("bgmBtn");
  const bgmPlayIcon = byId("bgmPlay");
  const bgmMuteIcon = byId("bgmMute");

  function syncBgmUI(playing) {
    if (bgmPlayIcon) bgmPlayIcon.style.display = playing ? "block" : "none";
    if (bgmMuteIcon) bgmMuteIcon.style.display = playing ? "none" : "block";
    if (bgmBtn) {
      bgmBtn.setAttribute("aria-label", playing ? "Pause music" : "Play music");
      bgmBtn.setAttribute("aria-pressed", String(playing));
    }
  }

  function startBgmFromBeginning() {
    if (!bgmAudio) return;
    try {
      bgmAudio.currentTime = 0;
    } catch {}
    const playPromise = bgmAudio.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => syncBgmUI(true))
        .catch(() => syncBgmUI(false));
    } else {
      syncBgmUI(!bgmAudio.paused);
    }
  }

  if (bgmAudio) {
    bgmAudio.addEventListener("play", () => syncBgmUI(true));
    bgmAudio.addEventListener("pause", () => syncBgmUI(false));
  }

  if (bgmBtn && bgmAudio) {
    bgmBtn.addEventListener("click", () => {
      if (bgmAudio.paused) {
        const p = bgmAudio.play();
        if (p && typeof p.catch === "function") p.catch(() => syncBgmUI(false));
      } else {
        bgmAudio.pause();
      }
    });
  }

  if (vid) {
    if (prefersReducedMotion) {
      landing.classList.add("noplay");
      vid.pause();
    } else {
      const p = vid.play();
      if (p && typeof p.catch === "function") p.catch(() => landing.classList.add("noplay"));
      vid.addEventListener("error", () => landing.classList.add("noplay"));
    }
  }

  let opened = false;
  function revealSections() {
    const els = Array.from(document.querySelectorAll(".reveal"));
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("on"));
      return;
    }
    const check = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      els.forEach((el) => {
        if (!el.classList.contains("on") && el.getBoundingClientRect().top <= vh * 1.08) {
          el.classList.add("on");
        }
      });
    };
    const io = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("on");
            obs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "0px 0px 80px 0px" }
    );
    els.forEach((el) => io.observe(el));
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check, { passive: true });
    check();
  }

  function openInvite() {
    if (opened) return;
    // Start music synchronously inside the tap gesture, before the opening animation begins
    startBgmFromBeginning();
    opened = true;
    openBtn.setAttribute("aria-expanded", "true");
    if (bgmBtn) bgmBtn.classList.add("show");
    document.documentElement.classList.remove("covered");
    document.documentElement.classList.add("shown");
    window.scrollTo({ top: 0, behavior: "instant" });

    if (prefersReducedMotion) {
      landing.classList.add("gone", "torn");
      landing.setAttribute("aria-hidden", "true");
      revealSections();
      if (main) main.focus({ preventScroll: true });
      return;
    }

    landing.classList.add("playing", "gone");
    window.setTimeout(() => {
      landing.classList.add("torn");
      landing.setAttribute("aria-hidden", "true");
      if (vid) vid.pause();
      if (main) main.focus({ preventScroll: true });
    }, 1020);
    window.setTimeout(revealSections, 80);
  }

  if (openBtn) openBtn.addEventListener("click", openInvite);
  if (landing) {
    landing.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openInvite();
      }
    });
  }

  /* ── 2. Countdown to Nikah (IST: 2027-01-15T17:15:00+05:30) ── */
  const targetMs = Date.parse("2027-01-15T17:15:00+05:30");
  const pad = (n) => String(Math.max(0, Math.floor(n))).padStart(2, "0");
  function tick() {
    const rem = Math.max(0, targetMs - Date.now());
    const t = Math.floor(rem / 1000);
    const d = byId("cdDays"), h = byId("cdHours"), m = byId("cdMins"), s = byId("cdSecs");
    if (d) d.textContent = pad(t / 86400);
    if (h) h.textContent = pad((t % 86400) / 3600);
    if (m) m.textContent = pad((t % 3600) / 60);
    if (s) s.textContent = pad(t % 60);
    return rem > 0;
  }
  if (tick()) {
    const iv = window.setInterval(() => { if (!tick()) window.clearInterval(iv); }, 1000);
  }

  /* ── 3. Calendar .ics downloads for Nikah & Reception ── */
  function downloadICS({ filename, title, startUTC, endUTC, location, description }) {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Aiman and Hiba//Wedding Invitation//EN",
      "BEGIN:VEVENT",
      `DTSTART:${startUTC}`,
      `DTEND:${endUTC}`,
      `SUMMARY:${title}`,
      `LOCATION:${location}`,
      `DESCRIPTION:${description}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  byId("nikahCalBtn")?.addEventListener("click", () => {
    downloadICS({
      filename: "Aiman-Hiba-Nikah.ics",
      title: "Aiman & Hiba — Nikah",
      // 15 Jan 2027 5:15 PM IST = 11:45 UTC; Dinner starts 7:30 PM IST (2:00 PM UTC -> +3h block)
      startUTC: "20270115T114500Z",
      endUTC: "20270115T150000Z",
      location: "Shringar Palace, Gate No. 8, Palace Grounds, Bellary Rd, near Mekhri Circle, Jayamahal, Bangalore",
      description: "Nikah at 5:15 PM IST, Dinner at 7:30 PM IST",
    });
  });

  byId("recCalBtn")?.addEventListener("click", () => {
    downloadICS({
      filename: "Aiman-Hiba-Reception.ics",
      title: "Aiman & Hiba — Reception & Lunch",
      // 17 Jan 2027 12:30 PM IST = 07:00 UTC
      startUTC: "20270117T070000Z",
      endUTC: "20270117T100000Z",
      location: "Vokkaligara Samudaya Bhavana, Vijayapura, Chikkamagaluru",
      description: "Reception & lunch at 12:30 PM IST",
    });
  });

  /* ── 4. Gallery Lightbox (preserves exact 1 -> 4 order, original colours) ── */
  const galleryImgs = Array.from(document.querySelectorAll("#galleryRail .g-slot img"));
  const items = galleryImgs.map((img) => ({ src: img.getAttribute("src"), alt: img.alt || "" }));
  const box = byId("lightbox");
  const lbImg = byId("lightboxImg");
  let lbIdx = 0;

  function openLB(i) {
    if (!box || !lbImg || !items.length) return;
    lbIdx = i;
    lbImg.src = items[i].src;
    lbImg.alt = items[i].alt;
    box.hidden = false;
    document.body.style.overflow = "hidden";
    byId("lightboxClose")?.focus();
  }
  function closeLB() {
    if (!box || box.hidden) return;
    box.hidden = true;
    document.body.style.overflow = "";
  }
  function stepLB(delta) {
    if (!items.length) return;
    lbIdx = (lbIdx + delta + items.length) % items.length;
    lbImg.src = items[lbIdx].src;
    lbImg.alt = items[lbIdx].alt;
  }

  document.querySelectorAll("#galleryRail .g-slot").forEach((slot, idx) => {
    slot.addEventListener("click", (e) => {
      if (e.target.closest(".gal-like")) return;
      openLB(idx);
    });
    slot.addEventListener("keydown", (e) => {
      if (e.target.closest(".gal-like")) return;
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLB(idx); }
    });
  });

  /* ── 4b. Shared Gallery Photo Likes (anonymous ID, atomic backend) ── */
  const LIKES_API_BASE = (window.HIBA_AIMAN_LIKES_API || "").replace(/\/+$/, ""); // Same origin (`server.mjs`); override for static-only hosting
  const VOTER_KEY = "hiba_aiman_voter_id";
  const galStatus = byId("galLikeStatus");
  let statusTimer = null;

  function showLikeStatus(message) {
    if (!galStatus) return;
    if (statusTimer) window.clearTimeout(statusTimer);
    galStatus.textContent = message;
    galStatus.hidden = false;
    statusTimer = window.setTimeout(() => {
      galStatus.hidden = true;
    }, 4500);
  }

  function clearLikeStatus() {
    if (!galStatus) return;
    if (statusTimer) window.clearTimeout(statusTimer);
    statusTimer = null;
    galStatus.hidden = true;
  }

  function getVoterId() {
    try {
      let id = window.localStorage.getItem(VOTER_KEY);
      if (!id || id.length < 6) {
        id =
          window.crypto && typeof window.crypto.randomUUID === "function"
            ? window.crypto.randomUUID()
            : `v_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
        window.localStorage.setItem(VOTER_KEY, id);
      }
      return id;
    } catch {
      return `v_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    }
  }

  const voterId = getVoterId();
  const inFlight = new Set();
  let syncVersion = 0;

  function applyLikeState(photoId, count, isLiked) {
    const btn = document.querySelector(`.gal-like[data-like="${photoId}"]`);
    if (!btn) return;
    const numEl = btn.querySelector(".n");
    if (numEl && typeof count === "number" && Number.isFinite(count)) {
      numEl.textContent = String(Math.max(0, count));
    }
    if (typeof isLiked === "boolean") {
      btn.classList.toggle("liked", isLiked);
      btn.setAttribute("aria-pressed", String(isLiked));
    }
  }

  function applyAllLikes(payload, skipInFlight) {
    if (!payload || !payload.counts) return;
    Object.keys(payload.counts).forEach((photoId) => {
      if (skipInFlight && inFlight.has(photoId)) return;
      applyLikeState(
        photoId,
        payload.counts[photoId],
        payload.liked ? Boolean(payload.liked[photoId]) : undefined
      );
    });
  }

  async function refreshLikes() {
    const reqVersion = syncVersion;
    try {
      const res = await fetch(
        `${LIKES_API_BASE}/api/likes?voterId=${encodeURIComponent(voterId)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = await res.json();
      if (reqVersion !== syncVersion) return;
      applyAllLikes(data, true);
    } catch {
      // Keep current UI if backend is temporarily unreachable
    }
  }

  async function toggleLike(photoId, btn) {
    if (!photoId || inFlight.has(photoId)) return;
    const numEl = btn.querySelector(".n");
    const prevCount = numEl ? parseInt(numEl.textContent || "0", 10) || 0 : 0;
    const prevLiked = btn.classList.contains("liked");
    const nextLiked = !prevLiked;
    const nextCount = nextLiked ? prevCount + 1 : Math.max(0, prevCount - 1);

    inFlight.add(photoId);
    syncVersion += 1;
    btn.classList.add("saving");
    clearLikeStatus();
    applyLikeState(photoId, nextCount, nextLiked);

    try {
      const res = await fetch(`${LIKES_API_BASE}/api/likes/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ photoId, voterId, desiredLiked: nextLiked }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !data.counts || typeof data.counts[photoId] !== "number") {
        throw new Error("Invalid response");
      }
      syncVersion += 1;
      inFlight.delete(photoId);
      applyAllLikes(data, true);
    } catch {
      applyLikeState(photoId, prevCount, prevLiked);
      showLikeStatus("Couldn't save your like — please tap the heart to retry.");
    } finally {
      inFlight.delete(photoId);
      btn.classList.remove("saving");
    }
  }

  document.querySelectorAll(".gal-like[data-like]").forEach((btn) => {
    btn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
    });
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleLike(btn.getAttribute("data-like"), btn);
    });
  });

  refreshLikes();
  window.setInterval(() => {
    if (document.visibilityState === "visible") refreshLikes();
  }, 4000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshLikes();
  });
  byId("lightboxClose")?.addEventListener("click", closeLB);
  byId("lightboxPrev")?.addEventListener("click", () => stepLB(-1));
  byId("lightboxNext")?.addEventListener("click", () => stepLB(1));
  box?.addEventListener("click", (e) => { if (e.target === box) closeLB(); });
  document.addEventListener("keydown", (e) => {
    if (!box || box.hidden) return;
    if (e.key === "Escape") closeLB();
    if (e.key === "ArrowLeft") stepLB(-1);
    if (e.key === "ArrowRight") stepLB(1);
  });

  /* ── 5. Shared Guest Wishes (persistent wall + photo & video wish support) ── */
  const WISHES_API_BASE = (window.HIBA_AIMAN_WISHES_API || window.HIBA_AIMAN_LIKES_API || "").replace(/\/+$/, "");
  const wishForm = byId("wishForm");
  const wishName = byId("wisherName");
  const wishMsg = byId("wisherMsg");
  const wishSubmitBtn = byId("wishSubmitBtn");
  const wishStatus = byId("wishStatus");
  const wishCountEl = byId("wishCount");
  const wishCountLabel = byId("wishCountLabel");
  const wishesWall = byId("wishesWall");

  const wishPhotoBtn = byId("wishPhotoBtn");
  const wishPhotoInput = byId("wishPhotoInput");
  const wishPhotoIcon = byId("wishPhotoIcon");
  const wishPhotoPreview = byId("wishPhotoPreview");
  const wishPhotoText = byId("wishPhotoText");
  const wishPhotoRemove = byId("wishPhotoRemove");

  const wishVideoBtn = byId("wishVideoBtn");
  const wishVideoBtnLabel = byId("wishVideoBtnLabel");
  const wishVideoInput = byId("wishVideoInput");
  const wishVideoPreviewBox = byId("wishVideoPreviewBox");
  const wishVideoPreview = byId("wishVideoPreview");
  const wishVideoNote = byId("wishVideoNote");
  const wishVideoRemove = byId("wishVideoRemove");

  const wishRecorderBox = byId("wishRecorderBox");
  const wishLivePreview = byId("wishLivePreview");
  const wishRecStatus = byId("wishRecStatus");
  const wishRecStartBtn = byId("wishRecStartBtn");
  const wishRecStopBtn = byId("wishRecStopBtn");
  const wishRecCancelBtn = byId("wishRecCancelBtn");
  const wishUploadAlt = byId("wishUploadAlt");
  const wishUploadReason = byId("wishUploadReason");
  const wishVideoUploadBtn = byId("wishVideoUploadBtn");

  let selectedPhotoDataUrl = null;
  let selectedPhotoFile = null;
  let selectedVideoDataUrl = null;
  let selectedVideoBlob = null;
  let selectedVideoObjectUrl = null;
  let mediaStream = null;
  let mediaRecorder = null;
  let recordedChunks = [];
  let recTimer = null;
  let recSeconds = 0;

  function setWishStatus(text, kind) {
    if (!wishStatus) return;
    wishStatus.textContent = text;
    wishStatus.classList.remove("is-error", "is-ok");
    if (kind === "error") wishStatus.classList.add("is-error");
    if (kind === "ok") wishStatus.classList.add("is-ok");
    wishStatus.hidden = !text;
  }

  function resolveMediaUrl(url) {
    if (!url) return "";
    if (/^https?:\/\//i.test(url) || url.startsWith("data:")) return url;
    return WISHES_API_BASE ? `${WISHES_API_BASE}/${url.replace(/^\/+/, "")}` : url;
  }

  function formatWishDate(iso) {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return "";
      return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    } catch {
      return "";
    }
  }

  function renderWishes(wishes, count) {
    const list = Array.isArray(wishes) ? wishes : [];
    const total = typeof count === "number" ? count : list.length;
    if (wishCountEl) wishCountEl.textContent = String(total);
    if (wishCountLabel) {
      wishCountLabel.textContent = total === 1 ? "BLESSING RECEIVED" : "BLESSINGS RECEIVED";
    }
    if (!wishesWall) return;
    wishesWall.innerHTML = "";
    if (!list.length) {
      const empty = document.createElement("p");
      empty.className = "wish-empty";
      empty.textContent = "Be the first to leave a wish for Aiman & Hiba.";
      wishesWall.appendChild(empty);
      return;
    }

    list.forEach((w) => {
      const card = document.createElement("article");
      card.className = "wish-card";

      const head = document.createElement("div");
      head.className = "wish-card-head";

      const avatar = document.createElement("div");
      avatar.className = "wish-avatar";
      const safeName = (w.name || "Guest").trim();
      if (w.photoUrl) {
        const avImg = document.createElement("img");
        avImg.src = resolveMediaUrl(w.photoUrl);
        avImg.alt = `${safeName}`;
        avatar.appendChild(avImg);
      } else {
        avatar.textContent = safeName.charAt(0).toUpperCase() || "G";
      }

      const meta = document.createElement("div");
      const author = document.createElement("div");
      author.className = "wish-author";
      author.textContent = safeName;
      meta.appendChild(author);

      const dateStr = formatWishDate(w.createdAt);
      if (dateStr) {
        const dateEl = document.createElement("div");
        dateEl.className = "wish-date";
        dateEl.textContent = dateStr;
        meta.appendChild(dateEl);
      }

      head.appendChild(avatar);
      head.appendChild(meta);
      card.appendChild(head);

      if (w.message) {
        const msg = document.createElement("p");
        msg.className = "wish-msg";
        msg.textContent = w.message;
        card.appendChild(msg);
      }

      if (w.photoUrl) {
        const pImg = document.createElement("img");
        pImg.className = "wish-media-photo";
        pImg.src = resolveMediaUrl(w.photoUrl);
        pImg.alt = `Photo shared by ${safeName}`;
        pImg.loading = "lazy";
        card.appendChild(pImg);
      }

      if (w.videoUrl) {
        const vEl = document.createElement("video");
        vEl.className = "wish-media-video";
        vEl.src = resolveMediaUrl(w.videoUrl);
        vEl.controls = true;
        vEl.playsInline = true;
        vEl.preload = "metadata";
        card.appendChild(vEl);
      }

      wishesWall.appendChild(card);
    });
  }

  async function loadWishes() {
    try {
      const res = await fetch(`${WISHES_API_BASE}/api/wishes`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      renderWishes(data.wishes, data.count);
    } catch {
      // Leave current wall intact until next refresh
    }
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read file."));
      reader.readAsDataURL(file);
    });
  }

  function clearPhoto() {
    selectedPhotoDataUrl = null;
    selectedPhotoFile = null;
    if (wishPhotoInput) wishPhotoInput.value = "";
    if (wishPhotoPreview) {
      wishPhotoPreview.removeAttribute("src");
      wishPhotoPreview.hidden = true;
    }
    if (wishPhotoIcon) wishPhotoIcon.hidden = false;
    if (wishPhotoText) wishPhotoText.textContent = "Add your photo (optional)";
    if (wishPhotoRemove) wishPhotoRemove.hidden = true;
  }

  function clearVideo() {
    selectedVideoDataUrl = null;
    selectedVideoBlob = null;
    if (selectedVideoObjectUrl) {
      URL.revokeObjectURL(selectedVideoObjectUrl);
      selectedVideoObjectUrl = null;
    }
    if (wishVideoInput) wishVideoInput.value = "";
    if (wishVideoPreview) {
      wishVideoPreview.pause();
      wishVideoPreview.removeAttribute("src");
      wishVideoPreview.load();
    }
    if (wishVideoPreviewBox) wishVideoPreviewBox.hidden = true;
    if (wishVideoBtnLabel) wishVideoBtnLabel.textContent = "RECORD A VIDEO WISH";
  }

  function stopStream() {
    if (recTimer) {
      window.clearInterval(recTimer);
      recTimer = null;
    }
    if (mediaRecorder && mediaRecorder.state === "recording") {
      try { mediaRecorder.stop(); } catch {}
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
    if (wishLivePreview) wishLivePreview.srcObject = null;
    if (wishRecorderBox) wishRecorderBox.hidden = true;
    if (wishRecStartBtn) wishRecStartBtn.hidden = false;
    if (wishRecStopBtn) wishRecStopBtn.hidden = true;
  }

  async function attachVideoBlobOrFile(blob, labelText) {
    if (blob.size > 18 * 1024 * 1024) {
      setWishStatus("That video is larger than 18 MB. Please trim it or choose a shorter clip.", "error");
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(blob);
      clearVideo();
      selectedVideoBlob = blob;
      selectedVideoDataUrl = dataUrl;
      selectedVideoObjectUrl = URL.createObjectURL(blob);
      if (wishVideoPreview) wishVideoPreview.src = selectedVideoObjectUrl;
      if (wishVideoNote) wishVideoNote.textContent = labelText || "Video preview — ready to send";
      if (wishVideoPreviewBox) wishVideoPreviewBox.hidden = false;
      if (wishVideoBtnLabel) wishVideoBtnLabel.textContent = "REPLACE VIDEO WISH";
      if (wishUploadAlt) wishUploadAlt.hidden = true;
      setWishStatus("", "");
    } catch {
      setWishStatus("Couldn't load the video preview. Please try another clip.", "error");
    }
  }

  wishPhotoBtn?.addEventListener("click", () => wishPhotoInput?.click());
  wishPhotoRemove?.addEventListener("click", clearPhoto);
  wishPhotoInput?.addEventListener("change", async () => {
    const file = wishPhotoInput.files && wishPhotoInput.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setWishStatus("Please pick a photo smaller than 5 MB.", "error");
      wishPhotoInput.value = "";
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      selectedPhotoFile = file;
      selectedPhotoDataUrl = dataUrl;
      if (wishPhotoPreview) {
        wishPhotoPreview.src = dataUrl;
        wishPhotoPreview.hidden = false;
      }
      if (wishPhotoIcon) wishPhotoIcon.hidden = true;
      if (wishPhotoText) wishPhotoText.textContent = file.name || "Photo attached";
      if (wishPhotoRemove) wishPhotoRemove.hidden = false;
      setWishStatus("", "");
    } catch {
      setWishStatus("Couldn't read that photo. Please try another one.", "error");
    }
  });

  wishVideoRemove?.addEventListener("click", clearVideo);
  wishVideoUploadBtn?.addEventListener("click", () => wishVideoInput?.click());
  wishVideoInput?.addEventListener("change", async () => {
    const file = wishVideoInput.files && wishVideoInput.files[0];
    if (!file) return;
    await attachVideoBlobOrFile(file, "Uploaded video preview — ready to send");
  });

  function showVideoUploadFallback(reason) {
    stopStream();
    if (wishUploadReason) wishUploadReason.textContent = reason;
    if (wishUploadAlt) wishUploadAlt.hidden = false;
    setWishStatus(`${reason} You can upload a video instead.`, "ok");
  }

  wishVideoBtn?.addEventListener("click", async () => {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function" || typeof window.MediaRecorder === "undefined") {
      showVideoUploadFallback("Live camera recording isn't available in this browser.");
      return;
    }
    try {
      stopStream();
      mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: true });
      if (wishLivePreview) wishLivePreview.srcObject = mediaStream;
      if (wishRecorderBox) wishRecorderBox.hidden = false;
      if (wishRecStatus) wishRecStatus.textContent = "Ready to record (up to 60 seconds)";
      if (wishUploadAlt) wishUploadAlt.hidden = true;
      setWishStatus("", "");
    } catch {
      showVideoUploadFallback("Camera access is unavailable or blocked.");
    }
  });

  wishRecCancelBtn?.addEventListener("click", stopStream);
  wishRecStartBtn?.addEventListener("click", () => {
    if (!mediaStream) return;
    recordedChunks = [];
    recSeconds = 0;
    const candidates = ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
    const mimeType = candidates.find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";
    try {
      mediaRecorder = mimeType ? new MediaRecorder(mediaStream, { mimeType }) : new MediaRecorder(mediaStream);
    } catch {
      showVideoUploadFallback("Could not start video recording on this device.");
      return;
    }
    mediaRecorder.addEventListener("dataavailable", (e) => {
      if (e.data && e.data.size > 0) recordedChunks.push(e.data);
    });
    mediaRecorder.addEventListener("stop", async () => {
      const outType = (mediaRecorder && mediaRecorder.mimeType) || "video/webm";
      const blob = new Blob(recordedChunks, { type: outType.split(";")[0] });
      stopStream();
      if (blob.size > 0) {
        await attachVideoBlobOrFile(blob, "Recorded video preview — ready to send");
      }
    });
    mediaRecorder.start(250);
    if (wishRecStartBtn) wishRecStartBtn.hidden = true;
    if (wishRecStopBtn) wishRecStopBtn.hidden = false;
    if (wishRecStatus) wishRecStatus.textContent = "Recording… 0s / 60s";
    recTimer = window.setInterval(() => {
      recSeconds += 1;
      if (wishRecStatus) wishRecStatus.textContent = `Recording… ${recSeconds}s / 60s`;
      if (recSeconds >= 60 && mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
      }
    }, 1000);
  });

  wishRecStopBtn?.addEventListener("click", () => {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
    }
  });

  async function tryUploadViaSignedUrl(kind, blob) {
    if (!blob) return { mode: "none", path: null };
    const contentType = (blob.type || (kind === "video" ? "video/mp4" : "image/jpeg")).split(";")[0].trim();
    const res = await fetch(`${WISHES_API_BASE}/api/wishes/upload-url`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({
        kind,
        contentType,
        sizeBytes: blob.size,
      }),
    });
    // Local offline server.mjs does not expose /api/wishes/upload-url -> fall back to base64
    if (res.status === 404 || res.status === 405) {
      return { mode: "fallback", path: null };
    }
    const info = await res.json().catch(() => ({}));
    if (!res.ok || !info.uploadUrl || !info.path) {
      throw new Error(info.error || `Could not prepare ${kind} upload.`);
    }
    const putRes = await fetch(info.uploadUrl, {
      method: info.method || "PUT",
      headers: { "Content-Type": info.contentType || contentType },
      body: blob,
    });
    if (!putRes.ok) {
      throw new Error(`Could not upload ${kind} (${putRes.status}).`);
    }
    return { mode: "uploaded", path: info.path };
  }

  wishForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = (wishName?.value || "").trim();
    const message = (wishMsg?.value || "").trim();
    if (!name) {
      setWishStatus("Please enter your name.", "error");
      wishName?.focus();
      return;
    }
    if (!message && !selectedPhotoDataUrl && !selectedVideoDataUrl) {
      setWishStatus("Please write a wish or attach a photo/video.", "error");
      wishMsg?.focus();
      return;
    }
    if (wishSubmitBtn) {
      wishSubmitBtn.disabled = true;
      wishSubmitBtn.textContent = "SENDING…";
    }
    setWishStatus("", "");
    try {
      const payload = { name, message };

      if (selectedPhotoFile) {
        const up = await tryUploadViaSignedUrl("photo", selectedPhotoFile);
        if (up.mode === "uploaded") payload.photoPath = up.path;
        else if (up.mode === "fallback" && selectedPhotoDataUrl) payload.photoDataUrl = selectedPhotoDataUrl;
      } else if (selectedPhotoDataUrl) {
        payload.photoDataUrl = selectedPhotoDataUrl;
      }

      if (selectedVideoBlob) {
        const up = await tryUploadViaSignedUrl("video", selectedVideoBlob);
        if (up.mode === "uploaded") payload.videoPath = up.path;
        else if (up.mode === "fallback" && selectedVideoDataUrl) payload.videoDataUrl = selectedVideoDataUrl;
      } else if (selectedVideoDataUrl) {
        payload.videoDataUrl = selectedVideoDataUrl;
      }

      const res = await fetch(`${WISHES_API_BASE}/api/wishes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      renderWishes(data.wishes, data.count);
      wishForm.reset();
      clearPhoto();
      clearVideo();
      setWishStatus("Thank you! Your wish has been added to Aiman & Hiba's wall.", "ok");
    } catch (err) {
      // Preserve guest's name, message & attached media so they can retry without retyping
      setWishStatus(
        err && err.message && err.message !== "Failed to fetch"
          ? `Couldn't save your wish (${err.message}). Your message is still here — please try again.`
          : "Couldn't save your wish right now. Your message is still here — please tap Send Wish to retry.",
        "error"
      );
    } finally {
      if (wishSubmitBtn) {
        wishSubmitBtn.disabled = false;
        wishSubmitBtn.innerHTML = "SEND WISH &#10022;";
      }
    }
  });

  loadWishes();
  window.setInterval(() => {
    if (document.visibilityState === "visible") loadWishes();
  }, 8000);

  /* ── 6. Peeking bunny from the right edge as guest scrolls (original interaction) ── */
  const peek = byId("peekCat");
  if (peek && !prefersReducedMotion) {
    let peekTimer = null;
    window.addEventListener("scroll", () => {
      if (!opened) return;
      if (window.scrollY > 360) {
        peek.classList.add("in");
        if (peekTimer) window.clearTimeout(peekTimer);
        peekTimer = window.setTimeout(() => peek.classList.remove("in"), 1800);
      } else {
        peek.classList.remove("in");
      }
    }, { passive: true });
  }
})();
