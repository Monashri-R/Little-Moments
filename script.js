/* ============================================
   Little Moments – Main Application Script
   ============================================ */

(() => {
  const state = {
    memories: [],
    currentMonth: new Date(2026, 11, 1), // December 2026 to match your calendar
    selectedDate: null,
    activeDetailId: null,
    draftPhotos: []
  };

  // DOM References
  const starsLayer = document.getElementById("starsLayer");
  const firefliesLayer = document.getElementById("firefliesLayer");
  const memoriesContainer = document.getElementById("memoriesContainer");
  const emptyState = document.getElementById("emptyState");

  // Calendar DOM (optional now that the home calendar card is removed)
  const calMonthYear = document.getElementById("calMonthYear");
  const calendarDays = document.getElementById("calendarDays");
  const prevMonthBtn = document.getElementById("prevMonthBtn");
  const nextMonthBtn = document.getElementById("nextMonthBtn");
  const clearDateFilterBtn = document.getElementById("clearDateFilterBtn");

  // Add Memory Modal DOM
  const addMemoryModal = document.getElementById("addMemoryModal");
  const openAddModalBtn = document.getElementById("openAddModalBtn");
  const closeAddModalBtn = document.getElementById("closeAddModalBtn");
  const cancelAddModalBtn = document.getElementById("cancelAddModalBtn");
  const memoryForm = document.getElementById("memoryForm");
  const memoryTitle = document.getElementById("memoryTitle");
  const memoryDate = document.getElementById("memoryDate");
  const memoryStory = document.getElementById("memoryStory");
  const memoryPhotos = document.getElementById("memoryPhotos");
  const photoPreviewGrid = document.getElementById("photoPreviewGrid");

  // Detail Modal DOM
  const detailModal = document.getElementById("detailModal");
  const closeDetailModalBtn = document.getElementById("closeDetailModalBtn");
  const detailCloseBottomBtn = document.getElementById("detailCloseBottomBtn");
  const detailDeleteBtn = document.getElementById("detailDeleteBtn");
  const detailTitle = document.getElementById("detailTitle");
  const detailDate = document.getElementById("detailDate");
  const detailGallery = document.getElementById("detailGallery");
  const detailStory = document.getElementById("detailStory");

  // ============================================
  // Ambient Visuals (Stars & Golden Fireflies)
  // ============================================
  function createAmbientEffects() {
    if (starsLayer) {
      for (let i = 0; i < 45; i++) {
        const star = document.createElement("span");
        star.className = "star";
        const size = Math.random() * 2.4 + 1;
        star.style.width = `${size}px`;
        star.style.height = `${size}px`;
        star.style.left = `${Math.random() * 100}%`;
        star.style.top = `${Math.random() * 65}%`;
        star.style.setProperty("--dur", `${(Math.random() * 3 + 2.2).toFixed(1)}s`);
        star.style.animationDelay = `${(Math.random() * 3).toFixed(1)}s`;
        starsLayer.appendChild(star);
      }
    }

    if (firefliesLayer) {
      for (let i = 0; i < 14; i++) {
        const firefly = document.createElement("span");
        firefly.className = "firefly";
        firefly.style.left = `${Math.random() * 100}%`;
        firefly.style.top = `${Math.random() * 88 + 6}%`;
        firefly.style.setProperty("--dur", `${(Math.random() * 6 + 6).toFixed(1)}s`);
        firefly.style.setProperty("--dx", `${(Math.random() * 44 - 22).toFixed(0)}px`);
        firefly.style.setProperty("--dy", `${(Math.random() * 44 - 22).toFixed(0)}px`);
        firefly.style.animationDelay = `${(Math.random() * 4).toFixed(1)}s`;
        firefliesLayer.appendChild(firefly);
      }
    }
  }

  // ============================================
  // Helpers
  // ============================================
  function formatDateDisplay(isoDate) {
    if (!isoDate) return "";
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function compressImageFile(file, maxWidth = 1000, quality = 0.78) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.onerror = () => resolve(e.target.result);
        img.src = e.target.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  // ============================================
  // Render Memories
  // ============================================
  function renderMemories() {
    if (!memoriesContainer) return;

    const filtered = state.selectedDate
      ? state.memories.filter((m) => m.date === state.selectedDate)
      : state.memories;

    memoriesContainer.querySelectorAll(".memory-card").forEach((el) => el.remove());

    if (!filtered.length) {
      if (emptyState) {
        emptyState.hidden = false;
        emptyState.innerHTML = state.selectedDate
          ? `<p>No memories saved on <strong>${formatDateDisplay(state.selectedDate)}</strong>. ✨</p>`
          : `<p>No memories saved yet. Click <strong>+ Add Memory</strong> to plant your first moment in the garden. ✨</p>`;
      }
      return;
    }

    if (emptyState) emptyState.hidden = true;

    filtered.forEach((memory) => {
      const card = document.createElement("article");
      card.className = "memory-card";

      const coverSrc = memory.photos && memory.photos.length ? memory.photos[0] : "night-background.jpg";

      const img = document.createElement("img");
      img.className = "memory-card-img";
      img.src = coverSrc;
      img.alt = memory.title || "Memory photo";
      img.loading = "lazy";

      const body = document.createElement("div");
      body.className = "memory-card-body";

      const title = document.createElement("h3");
      title.className = "memory-card-title";
      title.textContent = memory.title;

      const dateEl = document.createElement("p");
      dateEl.className = "memory-card-date";
      dateEl.textContent = `📅 ${formatDateDisplay(memory.date)}`;

      const excerpt = document.createElement("p");
      excerpt.className = "memory-card-excerpt";
      excerpt.textContent = memory.story;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-delete";
      delBtn.textContent = "🗑 Delete Memory";
      delBtn.addEventListener("click", async (ev) => {
        ev.stopPropagation();
        const confirmed = window.confirm(`Delete "${memory.title}"?`);
        if (!confirmed) return;
        await LittleMomentsStorage.deleteMemory(memory.id);
        await loadAndRender();
      });

      body.append(title, dateEl, excerpt, delBtn);
      card.append(img, body);

      card.addEventListener("click", () => openDetailModal(memory.id));
      memoriesContainer.appendChild(card);
    });
  }

  // ============================================
  // Render Custom Calendar (safe when removed)
  // ============================================
  function renderCalendar() {
    if (!calMonthYear || !calendarDays) return;

    const year = state.currentMonth.getFullYear();
    const month = state.currentMonth.getMonth();

    calMonthYear.textContent = state.currentMonth.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric"
    });

    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const memoryDates = new Set(state.memories.map((m) => m.date));
    const today = new Date();
    const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    calendarDays.innerHTML = "";

    for (let i = 0; i < firstDayIndex; i++) {
      const blank = document.createElement("span");
      blank.className = "cal-day empty";
      calendarDays.appendChild(blank);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      btn.textContent = String(day);

      if (memoryDates.has(iso)) btn.classList.add("has-memory");
      if (iso === todayIso) btn.classList.add("today");
      if (state.selectedDate === iso) btn.classList.add("selected");

      btn.addEventListener("click", () => {
        state.selectedDate = state.selectedDate === iso ? null : iso;
        if (clearDateFilterBtn) clearDateFilterBtn.hidden = !state.selectedDate;
        renderCalendar();
        renderMemories();
      });

      calendarDays.appendChild(btn);
    }
  }

  // ============================================
  // Modals
  // ============================================
  function openAddModal(defaultDate = "") {
    memoryForm?.reset();
    state.draftPhotos = [];
    if (photoPreviewGrid) photoPreviewGrid.innerHTML = "";
    if (memoryDate) memoryDate.value = defaultDate || state.selectedDate || "2026-12-26";
    if (addMemoryModal) addMemoryModal.hidden = false;
    memoryTitle?.focus();
  }

  function closeAddModal() {
    if (addMemoryModal) addMemoryModal.hidden = true;
    state.draftPhotos = [];
    if (photoPreviewGrid) photoPreviewGrid.innerHTML = "";
  }

  function openDetailModal(id) {
    const memory = state.memories.find((m) => m.id === id);
    if (!memory) return;

    state.activeDetailId = memory.id;
    if (detailTitle) detailTitle.textContent = memory.title;
    if (detailDate) detailDate.textContent = `📅 ${formatDateDisplay(memory.date)}`;
    if (detailStory) detailStory.textContent = memory.story;

    if (detailGallery) {
      detailGallery.innerHTML = "";
      const photos = memory.photos && memory.photos.length ? memory.photos : ["night-background.jpg"];
      photos.forEach((src) => {
        const img = document.createElement("img");
        img.src = src;
        img.alt = memory.title;
        detailGallery.appendChild(img);
      });
    }

    if (detailModal) detailModal.hidden = false;
  }

  function closeDetailModal() {
    if (detailModal) detailModal.hidden = true;
    state.activeDetailId = null;
  }

  // ============================================
  // Event Listeners
  // ============================================
  openAddModalBtn?.addEventListener("click", () => openAddModal());
  closeAddModalBtn?.addEventListener("click", closeAddModal);
  cancelAddModalBtn?.addEventListener("click", closeAddModal);

  addMemoryModal?.addEventListener("click", (e) => {
    if (e.target === addMemoryModal) closeAddModal();
  });

  closeDetailModalBtn?.addEventListener("click", closeDetailModal);
  detailCloseBottomBtn?.addEventListener("click", closeDetailModal);
  detailModal?.addEventListener("click", (e) => {
    if (e.target === detailModal) closeDetailModal();
  });

  detailDeleteBtn?.addEventListener("click", async () => {
    if (!state.activeDetailId) return;
    const confirmed = window.confirm("Are you sure you want to delete this memory?");
    if (!confirmed) return;
    await LittleMomentsStorage.deleteMemory(state.activeDetailId);
    closeDetailModal();
    await loadAndRender();
  });

  memoryPhotos?.addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const compressedList = [];
    for (const file of files) {
      const compressed = await compressImageFile(file);
      if (compressed) compressedList.push(compressed);
    }
    state.draftPhotos = compressedList;
  });

  memoryForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = memoryTitle?.value.trim() || "";
    const date = memoryDate?.value || "";
    const story = memoryStory?.value.trim() || "";
    if (!title || !date || !story) return;

    // Ensure any accumulated files in memoryPhotos are compressed if draftPhotos is empty
    let photosToSave = state.draftPhotos;
    if ((!photosToSave || !photosToSave.length) && memoryPhotos?.files?.length) {
      photosToSave = [];
      for (const file of Array.from(memoryPhotos.files)) {
        const compressed = await compressImageFile(file);
        if (compressed) photosToSave.push(compressed);
      }
    }

    await LittleMomentsStorage.saveMemory({
      title,
      date,
      story,
      photos: photosToSave || []
    });

    closeAddModal();
    await loadAndRender();
  });

  prevMonthBtn?.addEventListener("click", () => {
    state.currentMonth = new Date(
      state.currentMonth.getFullYear(),
      state.currentMonth.getMonth() - 1,
      1
    );
    renderCalendar();
  });

  nextMonthBtn?.addEventListener("click", () => {
    state.currentMonth = new Date(
      state.currentMonth.getFullYear(),
      state.currentMonth.getMonth() + 1,
      1
    );
    renderCalendar();
  });

  clearDateFilterBtn?.addEventListener("click", () => {
    state.selectedDate = null;
    if (clearDateFilterBtn) clearDateFilterBtn.hidden = true;
    renderCalendar();
    renderMemories();
  });

  // Active nav highlight on scroll
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  window.addEventListener("scroll", () => {
    const scrollPos = window.scrollY + 180;
    const memoriesEl = document.getElementById("memories");
    const aboutEl = document.getElementById("about");

    let activeHref = "#home";
    if (aboutEl && scrollPos >= aboutEl.offsetTop) activeHref = "#about";
    else if (memoriesEl && scrollPos >= memoriesEl.offsetTop) activeHref = "#memories";

    navLinks.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === activeHref);
    });
  });

  // ============================================
  // Load & Init
  // ============================================
  async function loadAndRender() {
    state.memories = await LittleMomentsStorage.getAllMemories();
    renderCalendar();
    renderMemories();
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("service-worker.js").catch(() => {
          // Ignore registration errors in local preview
        });
      });
    }
  }

  createAmbientEffects();
  registerServiceWorker();
  loadAndRender();
})();

/* Roaming Little Hearts */
(function spawnHearts() {
  const layer = document.getElementById("heartsLayer");
  if (!layer) return;

  const symbols = ["♡", "♥", "❤"];
  const count = 16;

  for (let i = 0; i < count; i++) {
    const heart = document.createElement("span");
    heart.className = "floating-heart";
    heart.textContent = symbols[i % symbols.length];

    heart.style.left = `${Math.random() * 100}vw`;
    heart.style.setProperty("--size", `${10 + Math.random() * 12}px`);
    heart.style.setProperty("--dur", `${10 + Math.random() * 10}s`);
    heart.style.setProperty("--delay", `${Math.random() * 12}s`);
    heart.style.setProperty("--drift", `${(Math.random() - 0.5) * 90}px`);

    layer.appendChild(heart);
  }
})();

(function initMultiPhotoAccumulator() {
  const photoInput = document.getElementById("memoryPhotos");
  const previewGrid = document.getElementById("photoPreviewGrid");
  const memoryForm = document.getElementById("memoryForm");
  if (!photoInput || !previewGrid) return;

  let selectedPhotos = [];

  function fileKey(file) {
    return `${file.name}__${file.size}__${file.lastModified}`;
  }

  function syncInputFiles() {
    const dt = new DataTransfer();
    selectedPhotos.forEach((file) => dt.items.add(file));
    photoInput.files = dt.files;
  }

  function renderPreviews() {
    previewGrid.innerHTML = "";
    selectedPhotos.forEach((file, index) => {
      const wrap = document.createElement("div");
      wrap.className = "preview-item";

      const img = document.createElement("img");
      const url = URL.createObjectURL(file);
      img.src = url;
      img.alt = file.name;
      img.onload = () => URL.revokeObjectURL(url);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "preview-remove-btn";
      removeBtn.setAttribute("aria-label", `Remove ${file.name}`);
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        selectedPhotos.splice(index, 1);
        syncInputFiles();
        renderPreviews();
      });

      wrap.appendChild(img);
      wrap.appendChild(removeBtn);
      previewGrid.appendChild(wrap);
    });
  }

  photoInput.addEventListener("change", () => {
    const incoming = Array.from(photoInput.files || []);
    if (!incoming.length) return;

    const existingKeys = new Set(selectedPhotos.map(fileKey));
    incoming.forEach((file) => {
      const key = fileKey(file);
      if (!existingKeys.has(key)) {
        selectedPhotos.push(file);
        existingKeys.add(key);
      }
    });

    syncInputFiles();
    renderPreviews();
  });

  memoryForm?.addEventListener("reset", () => {
    selectedPhotos = [];
    previewGrid.innerHTML = "";
  });

  document.getElementById("closeAddModalBtn")?.addEventListener("click", () => {
    selectedPhotos = [];
    previewGrid.innerHTML = "";
  });

  document.getElementById("cancelAddModalBtn")?.addEventListener("click", () => {
    selectedPhotos = [];
    previewGrid.innerHTML = "";
  });
})();

(function fixModalCalendarButton() {
  const toggleBtn = document.getElementById("toggleModalCalendarBtn");
  const popup = document.getElementById("modalCalendarPopup");
  const dateInput = document.getElementById("memoryDate");
  if (!toggleBtn || !popup || !dateInput) return;

  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  function renderCustomCalendar(year, month, selectedIso) {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const yearOptions = Array.from({ length: 2035 - 1980 + 1 }, (_, i) => 1980 + i)
      .map((y) => `<option value="${y}" ${y === year ? "selected" : ""}>${y}</option>`)
      .join("");

    const monthOptions = MONTHS
      .map((m, idx) => `<option value="${idx}" ${idx === month ? "selected" : ""}>${m}</option>`)
      .join("");

    const weekdays = ["Su","Mo","Tu","We","Th","Fr","Sa"]
      .map((d) => `<div class="modal-cal-weekday">${d}</div>`)
      .join("");

    const blanks = Array.from({ length: firstDay }, () => `<span></span>`).join("");

    const days = Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1;
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const active = iso === selectedIso ? "selected" : "";
      return `<button type="button" class="modal-cal-day ${active}" data-date="${iso}">${day}</button>`;
    }).join("");

    popup.innerHTML = `
      <div class="modal-cal-header">
        <button type="button" class="cal-nav-btn" data-nav="-1" aria-label="Previous month">‹</button>
        <div class="modal-cal-selects">
          <select id="calMonthSelect" aria-label="Month">${monthOptions}</select>
          <select id="calYearSelect" aria-label="Year">${yearOptions}</select>
        </div>
        <button type="button" class="cal-nav-btn" data-nav="1" aria-label="Next month">›</button>
      </div>
      <div class="modal-cal-grid">${weekdays}${blanks}${days}</div>
    `;

    popup.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const delta = Number(btn.dataset.nav);
        const next = new Date(year, month + delta, 1);
        renderCustomCalendar(next.getFullYear(), next.getMonth(), dateInput.value);
      });
    });

    popup.querySelector("#calMonthSelect")?.addEventListener("change", (e) => {
      renderCustomCalendar(year, Number(e.target.value), dateInput.value);
    });

    popup.querySelector("#calYearSelect")?.addEventListener("change", (e) => {
      renderCustomCalendar(Number(e.target.value), month, dateInput.value);
    });

    popup.querySelectorAll(".modal-cal-day").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        dateInput.value = btn.dataset.date;
        popup.classList.add("hidden");
      });
    });
  }

  toggleBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    const willOpen = popup.classList.contains("hidden");
    if (willOpen) {
      const base = dateInput.value ? new Date(`${dateInput.value}T00:00:00`) : new Date();
      const safeDate = Number.isNaN(base.getTime()) ? new Date() : base;
      renderCustomCalendar(safeDate.getFullYear(), safeDate.getMonth(), dateInput.value);
      popup.classList.remove("hidden");
    } else {
      popup.classList.add("hidden");
    }
  });

  document.addEventListener("click", (e) => {
    if (!popup.contains(e.target) && e.target !== toggleBtn) {
      popup.classList.add("hidden");
    }
  });
})();
(function initPwaInstallButton() {
  const installBtn = document.getElementById("installPwaBtn");
  if (!installBtn) return;

  let deferredPrompt = null;

  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  if (isStandalone) {
    installBtn.hidden = true;
    return;
  }

  const ua = window.navigator.userAgent.toLowerCase();
  const isIosSafari =
    /iphone|ipad|ipod/.test(ua) && /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);

  // Android / Chrome / Edge desktop install prompt
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.textContent = "⬇ Install App";
    installBtn.hidden = false;
  });

  // iPhone Safari doesn't fire beforeinstallprompt, so show a quick guide button
  if (isIosSafari) {
    installBtn.textContent = "📲 Add to Home Screen";
    installBtn.hidden = false;
  }

  installBtn.addEventListener("click", async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (outcome === "accepted") {
        installBtn.hidden = true;
      }
      return;
    }

    if (isIosSafari) {
      window.alert("In Safari, tap Share (⬆️) and choose 'Add to Home Screen' to install Little Moments.");
    }
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installBtn.hidden = true;
  });
})();
