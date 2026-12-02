/* Antarmuka Balesin: render, event, PWA, dan riwayat. */
(function () {
  "use strict";

  const B = window.Balesin;
  const D = window.BALESIN_DATA;
  const data = B.data;
  const state = B.state;
  const CATEGORIES = B.CATEGORIES;
  const CATEGORY_KEYS = B.CATEGORY_KEYS;
  const TONES = B.TONES;
  const RATING_TEXT = B.RATING_TEXT;
  const SAMPLES = B.SAMPLES;

  const doc = document;

  function $(selector, root) {
    return (root || doc).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || doc).querySelectorAll(selector));
  }

  function makeEl(tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  const dom = {};
  let toastTimer = null;
  let draftTimer = null;
  let deferredPrompt = null;
  let lastFocused = null;

  /* ============================================================
     Toast & clipboard
     ============================================================ */

  function toast(message) {
    if (!dom.toast) return;
    dom.toast.textContent = message;
    dom.toast.classList.add("is-on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      dom.toast.classList.remove("is-on");
    }, 2800);
  }

  function fallbackCopy(text) {
    const area = doc.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    doc.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = doc.execCommand("copy");
    } catch (error) {
      ok = false;
    }
    area.remove();
    return ok;
  }

  function copyText(text, message) {
    const value = String(text || "");
    if (!value) {
      toast("Tidak ada teks untuk disalin.");
      return Promise.resolve(false);
    }

    function done(ok) {
      toast(ok ? message : "Gagal menyalin. Pilih teks lalu salin manual.");
      return ok;
    }

    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard
        .writeText(value)
        .then(function () {
          return done(true);
        })
        .catch(function () {
          return done(fallbackCopy(value));
        });
    }
    return Promise.resolve(done(fallbackCopy(value)));
  }

  /* ============================================================
     Cache DOM
     ============================================================ */

  function cacheDom() {
    dom.header = $(".site-header");
    dom.nav = $("#nav");
    dom.navToggle = $("#navToggle");
    dom.modeBtns = $$(".mode-tab");
    dom.panelSingle = $("#panelSingle");
    dom.panelBatch = $("#panelBatch");

    dom.form = $("#replyForm");
    dom.ratingStars = $("#ratingStars");
    dom.ratingHint = $("#ratingHint");
    dom.category = $("#category");
    dom.buyer = $("#buyer");
    dom.product = $("#product");
    dom.review = $("#review");
    dom.detectHint = $("#detectHint");
    dom.toneGroup = $("#toneGroup");
    dom.storeName = $("#storeName");
    dom.signatureToggle = $("#signatureToggle");
    dom.sampleBtn = $("#sampleBtn");
    dom.resetBtn = $("#resetBtn");

    dom.resultCard = $("#resultCard");
    dom.resultCategory = $("#resultCategory");
    dom.resultNote = $("#resultNote");
    dom.resultEmpty = $("#resultEmpty");
    dom.resultBody = $("#resultBody");
    dom.reply = $("#reply");
    dom.charCount = $("#charCount");
    dom.charWarn = $("#charWarn");
    dom.copyBtn = $("#copyBtn");
    dom.copyShopeeBtn = $("#copyShopeeBtn");
    dom.regenBtn = $("#regenBtn");
    dom.saveBtn = $("#saveBtn");

    dom.batchRating = $("#batchRating");
    dom.batchToneGroup = $("#batchToneGroup");
    dom.batchReviews = $("#batchReviews");
    dom.batchSampleBtn = $("#batchSampleBtn");
    dom.batchGenerateBtn = $("#batchGenerateBtn");
    dom.batchResetBtn = $("#batchResetBtn");
    dom.batchResultCard = $("#batchResultCard");
    dom.batchSummary = $("#batchSummary");
    dom.batchEmpty = $("#batchEmpty");
    dom.batchResults = $("#batchResults");
    dom.batchList = $("#batchList");
    dom.batchCopyAll = $("#batchCopyAll");
    dom.batchCsv = $("#batchCsv");
    dom.batchSaveAll = $("#batchSaveAll");

    dom.templateList = $("#templateList");
    dom.templateTitle = $("#templateTitle");
    dom.templateTone = $("#templateTone");
    dom.templateBubbles = $("#templateBubbles");
    dom.useTemplateBtn = $("#useTemplateBtn");
    dom.templateNote = $("#templateNote");

    dom.customWrap = $("#customWrap");
    dom.customForm = $("#customForm");
    dom.customFormTitle = $("#customFormTitle");
    dom.customCategory = $("#customCategory");
    dom.customTone = $("#customTone");
    dom.customText = $("#customText");
    dom.customSubmit = $("#customSubmit");
    dom.customCancel = $("#customCancel");
    dom.customList = $("#customList");
    dom.customEmpty = $("#customEmpty");
    dom.customCount = $("#customCount");

    dom.historySearch = $("#historySearch");
    dom.historyList = $("#historyList");
    dom.historyEmpty = $("#historyEmpty");
    dom.historyCount = $("#historyCount");
    dom.exportJsonBtn = $("#exportJsonBtn");
    dom.exportCsvBtn = $("#exportCsvBtn");
    dom.importBtn = $("#importBtn");
    dom.importFile = $("#importFile");
    dom.clearHistoryBtn = $("#clearHistoryBtn");

    dom.installBtns = $$(".js-install");
    dom.installHelp = $("#installHelp");
    dom.installHelpClose = $("#installHelpClose");
    dom.toast = $("#toast");
    dom.year = $("#year");
  }

  /* ============================================================
     Rating, tone, kategori
     ============================================================ */

  function renderRating() {
    const stars = $$(".star", dom.ratingStars);
    stars.forEach(function (button) {
      const value = Number(button.dataset.value);
      const active = value <= state.rating;
      button.classList.toggle("is-on", active);
      button.setAttribute("aria-checked", value === state.rating ? "true" : "false");
      button.tabIndex = value === state.rating ? 0 : -1;
    });
    dom.ratingHint.textContent =
      state.rating + " bintang — " + (RATING_TEXT[state.rating] || "");
  }

  function setRating(value) {
    state.rating = B.clampRating(value);
    renderRating();
    updateDetectionHint();
    scheduleDraftSave();
  }

  function setTone(tone, persist) {
    const safe = TONES.indexOf(tone) >= 0 ? tone : "ramah";
    state.tone = safe;
    const input = dom.toneGroup.querySelector('input[value="' + safe + '"]');
    if (input) input.checked = true;
    if (persist) {
      data.settings.defaultTone = safe;
      B.saveData();
    }
  }

  function getTone(group) {
    const checked = group.querySelector("input:checked");
    return checked ? checked.value : "ramah";
  }

  function populateCategories() {
    CATEGORY_KEYS.forEach(function (key) {
      dom.category.add(new Option(CATEGORIES[key].label, key));
      dom.customCategory.add(new Option(CATEGORIES[key].label, key));
    });
    dom.customCategory.value = "praise";
  }

  function updateDetectionHint() {
    const manual = dom.category.value;
    if (manual !== "auto" && CATEGORIES[manual]) {
      dom.detectHint.textContent = "Kategori dipilih manual: " + CATEGORIES[manual].label + ".";
      return;
    }

    const review = dom.review.value.trim();
    if (!review) {
      dom.detectHint.textContent = "Kategori terdeteksi otomatis saat Anda mengetik.";
      return;
    }

    const detected = B.detectCategory(review);
    if (detected.key) {
      const words = detected.matches
        .slice(0, 3)
        .map(function (word) {
          return "“" + word + "”";
        })
        .join(", ");
      dom.detectHint.textContent =
        "Terdeteksi: " +
        CATEGORIES[detected.key].label +
        (words ? " — kata kunci " + words : "") +
        ".";
      return;
    }

    const fallback =
      state.rating <= 2
        ? "bintang rendah"
        : state.rating === 3
          ? "bintang 3 / netral"
          : "pujian";
    dom.detectHint.textContent =
      "Tidak ada kata kunci khusus — memakai kategori " + fallback + ".";
  }

  /* ============================================================
     Draft & pengaturan
     ============================================================ */

  function scheduleDraftSave() {
    window.clearTimeout(draftTimer);
    draftTimer = window.setTimeout(function () {
      data.draft = {
        rating: state.rating,
        buyer: dom.buyer.value.trim(),
        product: dom.product.value.trim(),
        review: dom.review.value,
        category: dom.category.value,
        tone: state.tone,
      };
      B.saveData();
    }, 300);
  }

  function applyStoreSettings() {
    dom.storeName.value = data.settings.storeName || "";
    dom.signatureToggle.checked = data.settings.signature !== false;
  }

  function restoreDraft() {
    const draft = data.draft;
    if (draft) {
      state.rating = B.clampRating(draft.rating);
      dom.buyer.value = draft.buyer || "";
      dom.product.value = draft.product || "";
      dom.review.value = draft.review || "";
      if (draft.category === "auto" || CATEGORIES[draft.category]) {
        dom.category.value = draft.category;
      }
      setTone(draft.tone, false);
    } else {
      setTone(data.settings.defaultTone, false);
    }

    const batchTone = data.settings.defaultTone || "ramah";
    const batchInput = dom.batchToneGroup.querySelector(
      'input[value="' + batchTone + '"]'
    );
    if (batchInput) batchInput.checked = true;

    renderRating();
    updateDetectionHint();
  }

  /* ============================================================
     Generator tunggal
     ============================================================ */

  function readInput() {
    return {
      rating: state.rating,
      buyer: dom.buyer.value.trim(),
      product: dom.product.value.trim(),
      review: dom.review.value.trim(),
      category: dom.category.value,
      tone: state.tone,
      variant: 0,
    };
  }

  function updateCharCount() {
    const length = dom.reply.value.length;
    dom.charCount.textContent = length.toLocaleString("id-ID") + " karakter";
    dom.charWarn.hidden = length <= 500;
  }

  function setResultText(text, categoryKey, note) {
    dom.resultCategory.hidden = false;
    dom.resultCategory.textContent = CATEGORIES[categoryKey]
      ? CATEGORIES[categoryKey].label
      : "Balasan";
    dom.resultNote.hidden = !note;
    dom.resultNote.textContent = note || "";
    dom.resultEmpty.hidden = true;
    dom.resultBody.hidden = false;
    dom.reply.value = text;
    updateCharCount();
  }

  function renderResult(result) {
    dom.resultCategory.hidden = false;
    dom.resultCategory.textContent = result.categoryLabel;

    let note = "";
    if (result.manual) {
      note = "Kategori dipilih manual.";
    } else if (result.matches && result.matches.length) {
      note = "Terdeteksi dari kata kunci: " + result.matches.slice(0, 4).join(", ") + ".";
    } else if (result.fallback) {
      note = "Tidak ada kata kunci khusus — kategori dipilih dari rating.";
    }

    dom.resultNote.hidden = !note;
    dom.resultNote.textContent = note;
    dom.resultEmpty.hidden = true;
    dom.resultBody.hidden = false;
    dom.reply.value = result.text;
    updateCharCount();
  }

  function gotoResult() {
    const target = window.innerWidth < 980 ? dom.resultCard : doc.getElementById("alat");
    if (target && target.scrollIntoView) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleGenerate() {
    const input = readInput();
    const signature = B.computeSignature(input);
    if (state.lastInput && state.lastInput.signature === signature) {
      input.variant = state.lastInput.variant + 1;
    }
    const result = B.generateReply(input);
    state.lastInput = Object.assign({}, input, { signature: signature });
    state.current = result;
    renderResult(result);
    scheduleDraftSave();
    if (window.innerWidth < 980) gotoResult();
    toast("Balasan dibuat. Silakan edit atau salin.");
  }

  function handleVariation() {
    const current = readInput();
    const signature = B.computeSignature(current);
    if (!state.lastInput || state.lastInput.signature !== signature) {
      handleGenerate();
      return;
    }
    const input = Object.assign({}, state.lastInput, {
      variant: state.lastInput.variant + 1,
    });
    const result = B.generateReply(input);
    state.lastInput = Object.assign({}, input, { signature: signature });
    state.current = result;
    renderResult(result);
    toast("Variasi balasan diperbarui.");
  }

  function handleSave() {
    const text = dom.reply.value.trim();
    if (!text) {
      toast("Belum ada balasan untuk disimpan.");
      return;
    }

    const input = state.lastInput || readInput();
    const category =
      state.current && state.current.category
        ? state.current.category
        : B.resolveCategory(input.rating, input.review, input.category).key;

    const duplicate = data.history.some(function (item) {
      return (
        item.reply === text &&
        item.review === input.review &&
        item.buyer === input.buyer
      );
    });
    if (duplicate) {
      toast("Balasan ini sudah ada di riwayat.");
      return;
    }

    data.history.unshift({
      id: B.uid(),
      ts: Date.now(),
      rating: input.rating,
      category: category,
      tone: input.tone,
      buyer: input.buyer,
      product: input.product,
      review: input.review,
      reply: text,
    });
    if (data.history.length > B.MAX_HISTORY) {
      data.history.length = B.MAX_HISTORY;
    }
    B.saveData();
    renderHistory();
    toast("Balasan disimpan di riwayat.");
  }

  function handleSample() {
    const sample = SAMPLES[Math.floor(Math.random() * SAMPLES.length)];
    state.rating = sample.rating;
    dom.buyer.value = sample.buyer;
    dom.product.value = sample.product;
    dom.review.value = sample.review;
    dom.category.value = "auto";
    renderRating();
    updateDetectionHint();
    scheduleDraftSave();
    toast("Contoh ulasan diisi. Silakan buat balasan.");
  }

  function handleReset() {
    state.rating = 5;
    dom.buyer.value = "";
    dom.product.value = "";
    dom.review.value = "";
    dom.category.value = "auto";
    setTone(data.settings.defaultTone, false);
    renderRating();
    updateDetectionHint();
    state.lastInput = null;
    state.current = null;
    dom.resultCategory.hidden = true;
    dom.resultNote.hidden = true;
    dom.resultNote.textContent = "";
    dom.resultEmpty.hidden = false;
    dom.resultBody.hidden = true;
    dom.reply.value = "";
    updateCharCount();
    data.draft = null;
    B.saveData();
    toast("Formulir direset.");
  }

  function handleCopyShopee() {
    const text = dom.reply.value.trim();
    if (!text) {
      toast("Buat balasan dulu sebelum membuka Shopee.");
      return;
    }
    copyText(text, "Salinan dibuat. Membuka Seller Centre…");
    window.open("https://seller.shopee.co.id/", "_blank", "noopener");
  }

  /* ============================================================
     Riwayat
     ============================================================ */

  function actionButton(label, icon, action, id, danger) {
    const button = makeEl("button", "icon-btn" + (danger ? " danger" : ""));
    button.type = "button";
    button.dataset.action = action;
    button.dataset.id = id;
    button.innerHTML =
      '<svg class="icon" aria-hidden="true"><use href="#' +
      icon +
      '"/></svg> ' +
      label;
    return button;
  }

  function createHistoryItem(item) {
    const card = makeEl("article", "history-item");
    const top = makeEl("div", "history-top");
    top.appendChild(
      makeEl(
        "span",
        "badge",
        "★".repeat(item.rating) + "☆".repeat(5 - item.rating)
      )
    );
    top.appendChild(
      makeEl(
        "span",
        "badge",
        CATEGORIES[item.category] ? CATEGORIES[item.category].short : item.category
      )
    );
    const time = makeEl("time", "history-time", B.formatDate(item.ts));
    time.dateTime = new Date(item.ts).toISOString();
    top.appendChild(time);
    card.appendChild(top);

    card.appendChild(makeEl("p", "history-label", "Ulasan"));
    card.appendChild(
      makeEl("p", "history-review", item.review || "(tanpa teks ulasan)")
    );
    card.appendChild(makeEl("p", "history-label", "Balasan"));
    card.appendChild(makeEl("p", "history-reply", item.reply));

    const actions = makeEl("div", "history-actions");
    actions.appendChild(actionButton("Muat", "i-arrow", "load", item.id, false));
    actions.appendChild(actionButton("Salin", "i-copy", "copy", item.id, false));
    actions.appendChild(actionButton("Hapus", "i-trash", "delete", item.id, true));
    card.appendChild(actions);
    return card;
  }

  function renderHistory() {
    const query = dom.historySearch.value.trim().toLowerCase();
    const items = data.history
      .slice()
      .sort(function (a, b) {
        return b.ts - a.ts;
      })
      .filter(function (item) {
        if (!query) return true;
        const haystack = [
          item.review,
          item.reply,
          item.buyer,
          item.product,
          item.category,
          CATEGORIES[item.category] ? CATEGORIES[item.category].label : "",
        ]
          .join(" ")
          .toLowerCase();
        return haystack.indexOf(query) !== -1;
      });

    dom.historyCount.textContent = query
      ? items.length + " dari " + data.history.length + " balasan"
      : data.history.length + " balasan tersimpan";

    dom.historyList.textContent = "";

    if (!items.length) {
      dom.historyEmpty.hidden = false;
      const title = dom.historyEmpty.querySelector("h4");
      const text = dom.historyEmpty.querySelector("p");
      if (query) {
        title.textContent = "Tidak ada hasil";
        text.textContent = "Coba kata kunci lain, atau kosongkan kolom pencarian.";
      } else {
        title.textContent = "Belum ada riwayat";
        text.textContent =
          "Setelah membuat balasan, tekan Simpan untuk menyimpannya di sini. Riwayat tetap ada meski halaman ditutup.";
      }
      return;
    }

    dom.historyEmpty.hidden = true;
    items.forEach(function (item) {
      dom.historyList.appendChild(createHistoryItem(item));
    });
  }

  function loadHistoryItem(item) {
    state.rating = item.rating;
    dom.buyer.value = item.buyer;
    dom.product.value = item.product;
    dom.review.value = item.review;
    dom.category.value = item.category;
    setTone(item.tone, false);
    renderRating();
    updateDetectionHint();
    setResultText(
      item.reply,
      item.category,
      "Dimuat dari riwayat " + B.formatDate(item.ts) + "."
    );
    state.current = {
      category: item.category,
      categoryLabel: CATEGORIES[item.category].label,
    };
    const input = {
      rating: item.rating,
      buyer: item.buyer,
      product: item.product,
      review: item.review,
      category: item.category,
      tone: item.tone,
      variant: 0,
    };
    state.lastInput = Object.assign({}, input, {
      signature: B.computeSignature(input),
    });
    scheduleDraftSave();
    gotoResult();
    toast("Riwayat dimuat ke alat.");
  }

  function exportHistoryJson() {
    B.downloadFile(
      "balesin-backup-" + B.dateStamp() + ".json",
      JSON.stringify(B.exportPayload(), null, 2),
      "application/json"
    );
    toast("Backup JSON diunduh.");
  }

  function exportHistoryCsv() {
    if (!data.history.length) {
      toast("Belum ada riwayat untuk diekspor.");
      return;
    }
    B.downloadFile(
      "balesin-riwayat-" + B.dateStamp() + ".csv",
      B.historyCsv(),
      "text/csv;charset=utf-8"
    );
    toast("CSV riwayat diunduh.");
  }

  function handleImportFile(file) {
    const reader = new FileReader();
    reader.onload = function () {
      let parsed;
      try {
        parsed = JSON.parse(String(reader.result || ""));
      } catch (error) {
        toast("File backup tidak valid (bukan JSON).");
        dom.importFile.value = "";
        return;
      }
      const result = B.importData(parsed);
      applyStoreSettings();
      renderHistory();
      renderCustomTemplates();
      renderTemplatePreview();
      if (!result.found) {
        toast("File valid, tetapi tidak ada data yang bisa diimpor.");
      } else {
        toast(
          "Impor selesai: " +
            result.history +
            " riwayat, " +
            result.custom +
            " template."
        );
      }
      dom.importFile.value = "";
    };
    reader.onerror = function () {
      toast("Gagal membaca file.");
      dom.importFile.value = "";
    };
    reader.readAsText(file);
  }

  function clearHistory() {
    if (!data.history.length) {
      toast("Riwayat masih kosong.");
      return;
    }
    const ok = window.confirm(
      "Hapus semua " +
        data.history.length +
        " riwayat? Tindakan ini tidak bisa dibatalkan."
    );
    if (!ok) return;
    data.history = [];
    B.saveData();
    renderHistory();
    toast("Semua riwayat dihapus.");
  }

  function handleHistoryClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.dataset.id;
    const item = data.history.filter(function (entry) {
      return entry.id === id;
    })[0];
    if (!item) return;

    if (button.dataset.action === "copy") {
      copyText(item.reply, "Balasan disalin ke clipboard.");
      return;
    }
    if (button.dataset.action === "load") {
      loadHistoryItem(item);
      return;
    }
    if (button.dataset.action === "delete") {
      const ok = window.confirm(
        "Hapus balasan untuk " + (item.buyer || "pembeli ini") + "?"
      );
      if (!ok) return;
      data.history = data.history.filter(function (entry) {
        return entry.id !== id;
      });
      B.saveData();
      renderHistory();
      toast("Riwayat dihapus.");
    }
  }

  /* ============================================================
     Mode massal
     ============================================================ */

  function handleBatchGenerate() {
    const defaultRating = Number(dom.batchRating.value) || 5;
    const tone = getTone(dom.batchToneGroup);
    const items = B.parseBatch(dom.batchReviews.value, defaultRating);

    if (!items.length) {
      toast("Tempel minimal satu ulasan (satu baris satu ulasan).");
      dom.batchReviews.focus();
      return;
    }
    if (items.length > 100) {
      toast("Maksimal 100 ulasan sekali proses. Bagi menjadi beberapa bagian.");
      return;
    }

    state.batch = items.map(function (item) {
      const result = B.generateReply({
        rating: item.rating,
        buyer: "",
        product: "",
        review: item.review,
        category: "auto",
        tone: tone,
        variant: 0,
      });
      return {
        id: B.uid(),
        rating: item.rating,
        review: item.review,
        category: result.category,
        categoryLabel: result.categoryLabel,
        tone: tone,
        reply: result.text,
      };
    });

    renderBatch();
    toast(state.batch.length + " balasan dibuat.");
    if (window.innerWidth < 980 && dom.batchResultCard.scrollIntoView) {
      dom.batchResultCard.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function renderBatch() {
    dom.batchEmpty.hidden = true;
    dom.batchResults.hidden = false;
    dom.batchSummary.hidden = false;
    dom.batchSummary.textContent = state.batch.length + " balasan";
    dom.batchList.textContent = "";

    state.batch.forEach(function (item, index) {
      const card = makeEl("div", "batch-item");
      card.dataset.index = String(index);

      const head = makeEl("div", "batch-item-head");
      head.appendChild(makeEl("span", "batch-num", String(index + 1)));
      head.appendChild(
        makeEl(
          "span",
          "batch-stars",
          "★".repeat(item.rating) + "☆".repeat(5 - item.rating)
        )
      );
      head.appendChild(makeEl("span", "badge", item.categoryLabel));
      card.appendChild(head);

      const review = makeEl("p", "batch-review");
      review.appendChild(makeEl("strong", null, "Ulasan:"));
      review.appendChild(doc.createTextNode(" " + item.review));
      card.appendChild(review);

      const area = makeEl("textarea");
      area.rows = 4;
      area.value = item.reply;
      area.dataset.replyIndex = String(index);
      area.setAttribute("aria-label", "Balasan nomor " + (index + 1));
      card.appendChild(area);

      const foot = makeEl("div", "batch-item-foot");
      foot.appendChild(
        makeEl("span", "batch-char", item.reply.length + " karakter")
      );
      const copy = makeEl("button", "icon-btn");
      copy.type = "button";
      copy.dataset.copyIndex = String(index);
      copy.innerHTML =
        '<svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg> Salin';
      foot.appendChild(copy);
      card.appendChild(foot);

      dom.batchList.appendChild(card);
    });
  }

  function batchCopyAll() {
    if (!state.batch.length) return;
    const text = state.batch
      .map(function (item, index) {
        return (
          "#" +
          (index + 1) +
          " (" +
          item.rating +
          "★ — " +
          item.categoryLabel +
          ")\nUlasan: " +
          item.review +
          "\nBalasan: " +
          item.reply
        );
      })
      .join("\n\n---\n\n");
    copyText(text, "Semua balasan disalin.");
  }

  function batchDownloadCsv() {
    if (!state.batch.length) return;
    B.downloadFile(
      "balesin-massal-" + B.dateStamp() + ".csv",
      B.batchCsv(state.batch),
      "text/csv;charset=utf-8"
    );
    toast("CSV hasil massal diunduh.");
  }

  function batchSaveAll() {
    if (!state.batch.length) return;
    let added = 0;
    state.batch.forEach(function (item) {
      const reply = item.reply.trim();
      if (!reply) return;
      const exists = data.history.some(function (entry) {
        return entry.reply === reply && entry.review === item.review;
      });
      if (exists) return;
      data.history.unshift({
        id: B.uid(),
        ts: Date.now(),
        rating: item.rating,
        category: item.category,
        tone: item.tone,
        buyer: "",
        product: "",
        review: item.review,
        reply: reply,
      });
      added += 1;
    });

    if (!added) {
      toast("Tidak ada balasan baru untuk disimpan.");
      return;
    }
    if (data.history.length > B.MAX_HISTORY) {
      data.history.length = B.MAX_HISTORY;
    }
    B.saveData();
    renderHistory();
    toast(added + " balasan disimpan ke riwayat.");
  }

  function resetBatch() {
    dom.batchReviews.value = "";
    state.batch = [];
    dom.batchSummary.hidden = true;
    dom.batchResults.hidden = true;
    dom.batchEmpty.hidden = false;
    dom.batchList.textContent = "";
    toast("Hasil massal dibersihkan.");
  }

  function fillBatchSample() {
    dom.batchReviews.value =
      "5|Barang bagus banget, sesuai foto. Pengiriman cepat dan packing rapi.\n" +
      "2|Ukuran kekecilan dan sol sepatu lepas. Kecewa.\n" +
      "1|Paket belum sampai sudah 10 hari, ekspedisi lama sekali.";
    toast("Tiga contoh ulasan diisi.");
  }

  /* ============================================================
     Template
     ============================================================ */

  function renderTemplateList() {
    dom.templateList.textContent = "";
    CATEGORY_KEYS.forEach(function (key) {
      const category = CATEGORIES[key];
      const active = key === state.templateCategory;
      const button = makeEl(
        "button",
        "template-item" + (active ? " is-active" : "")
      );
      button.type = "button";
      button.dataset.key = key;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-selected", active ? "true" : "false");

      const icon = makeEl("span", "template-icon");
      icon.innerHTML =
        '<svg class="icon" aria-hidden="true"><use href="#' +
        category.icon +
        '"/></svg>';
      button.appendChild(icon);
      button.appendChild(makeEl("span", "template-label", category.label));

      const count =
        category.replies.ramah.length +
        category.replies.formal.length +
        category.replies.singkat.length;
      button.appendChild(makeEl("span", "template-count", count + " contoh"));
      dom.templateList.appendChild(button);
    });
  }

  function renderTemplatePreview() {
    const category = CATEGORIES[state.templateCategory];
    dom.templateTitle.textContent = category.label;

    $$("button", dom.templateTone).forEach(function (button) {
      const active = button.dataset.tone === state.templateTone;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
    });

    const pool = B.replyPool(state.templateCategory, state.templateTone);
    const context = {
      buyer: dom.buyer.value.trim(),
      product: dom.product.value.trim(),
    };

    dom.templateBubbles.textContent = "";
    pool.slice(0, 3).forEach(function (item, index) {
      const bubble = makeEl("div", "template-bubble");
      const head = makeEl("div", "template-bubble-head");
      head.appendChild(makeEl("span", null, "Variasi " + (index + 1)));
      if (item.mine) {
        head.appendChild(makeEl("span", "mine", "template saya"));
      }
      bubble.appendChild(head);
      bubble.appendChild(makeEl("p", null, B.fillTemplate(item.text, context)));
      dom.templateBubbles.appendChild(bubble);
    });

    const mine = pool.filter(function (item) {
      return item.mine;
    }).length;
    dom.templateNote.textContent = mine
      ? mine + " template saya dipakai lebih dulu untuk kategori dan nada ini."
      : "Template memakai nama pembeli dan produk yang sedang Anda isi di alat di atas.";
  }

  function useTemplate() {
    const category = CATEGORIES[state.templateCategory];
    const pool = B.replyPool(state.templateCategory, state.templateTone);
    if (!pool.length) return;

    const context = {
      buyer: dom.buyer.value.trim(),
      product: dom.product.value.trim(),
    };
    const text = B.fillTemplate(pool[0].text, context);
    setResultText(
      text,
      state.templateCategory,
      "Template “" +
        category.label +
        "” · nada " +
        state.templateTone +
        ". Edit dulu bila perlu."
    );
    state.current = {
      category: state.templateCategory,
      categoryLabel: category.label,
    };

    const input = {
      rating: state.rating,
      buyer: context.buyer,
      product: context.product,
      review: dom.review.value.trim(),
      category: state.templateCategory,
      tone: state.templateTone,
      variant: 0,
    };
    state.lastInput = Object.assign({}, input, {
      signature: B.computeSignature(input),
    });
    dom.category.value = state.templateCategory;
    setTone(state.templateTone, false);
    scheduleDraftSave();
    updateDetectionHint();
    gotoResult();
    toast("Template diterapkan. Silakan edit atau salin.");
  }

  function renderCustomTemplates() {
    dom.customCount.textContent = String(data.custom.length);
    dom.customEmpty.hidden = data.custom.length > 0;
    dom.customList.textContent = "";

    data.custom.forEach(function (item) {
      const card = makeEl("div", "custom-item");
      const head = makeEl("div", "custom-item-head");
      head.appendChild(
        makeEl(
          "span",
          "badge",
          CATEGORIES[item.category] ? CATEGORIES[item.category].short : item.category
        )
      );
      head.appendChild(makeEl("span", "tone-chip", item.tone));
      card.appendChild(head);
      card.appendChild(makeEl("p", null, item.text));

      const actions = makeEl("div", "custom-item-actions");
      const edit = makeEl("button", "icon-btn");
      edit.type = "button";
      edit.dataset.action = "edit";
      edit.dataset.id = item.id;
      edit.innerHTML =
        '<svg class="icon" aria-hidden="true"><use href="#i-edit"/></svg> Edit';
      actions.appendChild(edit);

      const remove = makeEl("button", "icon-btn danger");
      remove.type = "button";
      remove.dataset.action = "delete";
      remove.dataset.id = item.id;
      remove.innerHTML =
        '<svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg> Hapus';
      actions.appendChild(remove);

      card.appendChild(actions);
      dom.customList.appendChild(card);
    });
  }

  function resetCustomForm() {
    state.editingCustom = null;
    dom.customForm.reset();
    dom.customCategory.value = "praise";
    dom.customFormTitle.textContent = "Tambah template";
    dom.customSubmit.textContent = "Simpan template";
    dom.customCancel.hidden = true;
  }

  function editCustom(id) {
    const item = data.custom.filter(function (entry) {
      return entry.id === id;
    })[0];
    if (!item) return;
    state.editingCustom = id;
    dom.customCategory.value = item.category;
    dom.customTone.value = item.tone;
    dom.customText.value = item.text;
    dom.customFormTitle.textContent = "Edit template";
    dom.customSubmit.textContent = "Perbarui template";
    dom.customCancel.hidden = false;
    dom.customWrap.open = true;
    dom.customText.focus();
    if (dom.customWrap.scrollIntoView) {
      dom.customWrap.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function deleteCustom(id) {
    const ok = window.confirm("Hapus template ini?");
    if (!ok) return;
    data.custom = data.custom.filter(function (item) {
      return item.id !== id;
    });
    if (state.editingCustom === id) resetCustomForm();
    B.saveData();
    renderCustomTemplates();
    renderTemplatePreview();
    toast("Template dihapus.");
  }

  function handleCustomSubmit(event) {
    event.preventDefault();
    const category = dom.customCategory.value;
    const tone = dom.customTone.value;
    const text = dom.customText.value.trim();

    if (!CATEGORIES[category] || TONES.indexOf(tone) === -1) return;
    if (text.length < 8) {
      toast("Template terlalu pendek (minimal 8 karakter).");
      dom.customText.focus();
      return;
    }

    if (state.editingCustom) {
      const item = data.custom.filter(function (entry) {
        return entry.id === state.editingCustom;
      })[0];
      if (item) {
        item.category = category;
        item.tone = tone;
        item.text = text;
        toast("Template diperbarui.");
      }
    } else {
      if (data.custom.length >= B.MAX_CUSTOM) {
        toast("Batas " + B.MAX_CUSTOM + " template sudah tercapai.");
        return;
      }
      data.custom.unshift({
        id: B.uid(),
        category: category,
        tone: tone,
        text: text,
        createdAt: Date.now(),
      });
      toast("Template ditambahkan.");
    }

    B.saveData();
    state.lastInput = null;
    renderCustomTemplates();
    renderTemplatePreview();
    resetCustomForm();
  }

  function handleCustomClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    if (button.dataset.action === "edit") {
      editCustom(button.dataset.id);
    } else if (button.dataset.action === "delete") {
      deleteCustom(button.dataset.id);
    }
  }

  /* ============================================================
     Mode, navigasi, reveal
     ============================================================ */

  function setMode(mode) {
    const batch = mode === "batch";
    dom.modeBtns.forEach(function (button) {
      const active = button.dataset.mode === mode;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
    });
    dom.panelSingle.hidden = batch;
    dom.panelBatch.hidden = !batch;
  }

  function closeNav() {
    dom.nav.classList.remove("is-open");
    dom.navToggle.setAttribute("aria-expanded", "false");
  }

  function initNav() {
    dom.navToggle.addEventListener("click", function () {
      const open = dom.nav.classList.toggle("is-open");
      dom.navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$("a", dom.nav).forEach(function (link) {
      link.addEventListener("click", closeNav);
    });
    doc.addEventListener("click", function (event) {
      if (!dom.nav.classList.contains("is-open")) return;
      if (
        !dom.nav.contains(event.target) &&
        !dom.navToggle.contains(event.target)
      ) {
        closeNav();
      }
    });
    doc.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeNav();
        if (!dom.installHelp.hidden) closeInstallHelp();
      }
    });
  }

  function initHeader() {
    function onScroll() {
      dom.header.classList.toggle("is-scrolled", window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function initReveal() {
    const elements = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      elements.forEach(function (element) {
        element.classList.add("in");
      });
      return;
    }
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    elements.forEach(function (element) {
      observer.observe(element);
    });
  }

  /* ============================================================
     PWA install
     ============================================================ */

  function canInstall() {
    return (
      window.location.protocol === "http:" ||
      window.location.protocol === "https:"
    );
  }

  function isStandalone() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  }

  function updateInstallButtons() {
    const hide = isStandalone() || !canInstall();
    dom.installBtns.forEach(function (button) {
      button.hidden = hide;
    });
  }

  function openInstallHelp() {
    lastFocused = doc.activeElement;
    dom.installHelp.hidden = false;
    doc.body.classList.add("modal-open");
    if (dom.installHelpClose) dom.installHelpClose.focus();
  }

  function closeInstallHelp() {
    dom.installHelp.hidden = true;
    doc.body.classList.remove("modal-open");
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
  }

  function initInstall() {
    updateInstallButtons();

    window.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      deferredPrompt = event;
      updateInstallButtons();
    });

    dom.installBtns.forEach(function (button) {
      button.addEventListener("click", function () {
        if (deferredPrompt) {
          const prompt = deferredPrompt;
          deferredPrompt = null;
          prompt.prompt();
          if (prompt.userChoice) {
            prompt.userChoice
              .then(function (choice) {
                if (choice && choice.outcome === "dismissed") {
                  toast("Instalasi dibatalkan. Anda bisa mencoba lagi nanti.");
                }
              })
              .catch(function () {
                /* abaikan */
              });
          }
        } else {
          openInstallHelp();
        }
      });
    });

    window.addEventListener("appinstalled", function () {
      deferredPrompt = null;
      updateInstallButtons();
      toast("Balesin terpasang di layar utama.");
    });

    dom.installHelpClose.addEventListener("click", closeInstallHelp);
    dom.installHelp.addEventListener("click", function (event) {
      if (event.target === dom.installHelp) closeInstallHelp();
    });

    if ("serviceWorker" in navigator && canInstall()) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js").catch(function () {
          /* Offline tidak aktif; halaman tetap berjalan. */
        });
      });
    }
  }

  /* ============================================================
     Event
     ============================================================ */

  function bindEvents() {
    dom.form.addEventListener("submit", function (event) {
      event.preventDefault();
      handleGenerate();
    });

    dom.ratingStars.addEventListener("click", function (event) {
      const star = event.target.closest(".star");
      if (!star) return;
      setRating(star.dataset.value);
    });

    dom.ratingStars.addEventListener("keydown", function (event) {
      const keys = [
        "ArrowRight",
        "ArrowUp",
        "ArrowLeft",
        "ArrowDown",
        "Home",
        "End",
      ];
      if (keys.indexOf(event.key) === -1) return;
      event.preventDefault();
      let next = state.rating;
      if (event.key === "ArrowRight" || event.key === "ArrowUp") {
        next = Math.min(5, state.rating + 1);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
        next = Math.max(1, state.rating - 1);
      } else if (event.key === "Home") {
        next = 1;
      } else if (event.key === "End") {
        next = 5;
      }
      setRating(next);
      const target = $('.star[data-value="' + next + '"]', dom.ratingStars);
      if (target) target.focus();
    });

    dom.toneGroup.addEventListener("change", function (event) {
      if (event.target.name !== "tone") return;
      state.tone = event.target.value;
      data.settings.defaultTone = state.tone;
      B.saveData();
      scheduleDraftSave();
    });

    dom.category.addEventListener("change", function () {
      updateDetectionHint();
      scheduleDraftSave();
    });

    [dom.buyer, dom.product, dom.review].forEach(function (field) {
      field.addEventListener("input", function () {
        scheduleDraftSave();
        if (field === dom.review) updateDetectionHint();
      });
    });

    dom.review.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        handleGenerate();
      }
    });

    dom.sampleBtn.addEventListener("click", handleSample);
    dom.resetBtn.addEventListener("click", handleReset);

    dom.reply.addEventListener("input", updateCharCount);
    dom.copyBtn.addEventListener("click", function () {
      copyText(dom.reply.value.trim(), "Balasan disalin ke clipboard.");
    });
    dom.copyShopeeBtn.addEventListener("click", handleCopyShopee);
    dom.regenBtn.addEventListener("click", handleVariation);
    dom.saveBtn.addEventListener("click", handleSave);

    dom.modeBtns.forEach(function (button) {
      button.addEventListener("click", function () {
        setMode(button.dataset.mode);
      });
    });

    dom.batchGenerateBtn.addEventListener("click", handleBatchGenerate);
    dom.batchSampleBtn.addEventListener("click", fillBatchSample);
    dom.batchResetBtn.addEventListener("click", resetBatch);
    dom.batchCopyAll.addEventListener("click", batchCopyAll);
    dom.batchCsv.addEventListener("click", batchDownloadCsv);
    dom.batchSaveAll.addEventListener("click", batchSaveAll);

    dom.batchList.addEventListener("input", function (event) {
      const area = event.target.closest("textarea[data-reply-index]");
      if (!area) return;
      const index = Number(area.dataset.replyIndex);
      if (!state.batch[index]) return;
      state.batch[index].reply = area.value;
      const count = area.closest(".batch-item").querySelector(".batch-char");
      if (count) count.textContent = area.value.length + " karakter";
    });

    dom.batchList.addEventListener("click", function (event) {
      const button = event.target.closest("button[data-copy-index]");
      if (!button) return;
      const item = state.batch[Number(button.dataset.copyIndex)];
      if (item) copyText(item.reply, "Balasan disalin ke clipboard.");
    });

    dom.templateList.addEventListener("click", function (event) {
      const button = event.target.closest(".template-item");
      if (!button) return;
      state.templateCategory = button.dataset.key;
      renderTemplateList();
      renderTemplatePreview();
    });

    dom.templateTone.addEventListener("click", function (event) {
      const button = event.target.closest("button[data-tone]");
      if (!button) return;
      state.templateTone = button.dataset.tone;
      renderTemplatePreview();
    });

    dom.useTemplateBtn.addEventListener("click", useTemplate);

    dom.customForm.addEventListener("submit", handleCustomSubmit);
    dom.customList.addEventListener("click", handleCustomClick);
    dom.customCancel.addEventListener("click", resetCustomForm);

    dom.storeName.addEventListener("input", function () {
      data.settings.storeName = dom.storeName.value.slice(0, 40);
      B.saveData();
    });
    dom.storeName.addEventListener("change", renderTemplatePreview);
    dom.signatureToggle.addEventListener("change", function () {
      data.settings.signature = dom.signatureToggle.checked;
      B.saveData();
      renderTemplatePreview();
    });

    dom.historySearch.addEventListener("input", renderHistory);
    dom.historyList.addEventListener("click", handleHistoryClick);
    dom.exportJsonBtn.addEventListener("click", exportHistoryJson);
    dom.exportCsvBtn.addEventListener("click", exportHistoryCsv);
    dom.clearHistoryBtn.addEventListener("click", clearHistory);
    dom.importBtn.addEventListener("click", function () {
      dom.importFile.click();
    });
    dom.importFile.addEventListener("change", function () {
      const file = dom.importFile.files && dom.importFile.files[0];
      if (file) handleImportFile(file);
    });
  }

  /* ============================================================
     Init
     ============================================================ */

  function init() {
    cacheDom();
    populateCategories();
    applyStoreSettings();
    restoreDraft();
    renderTemplateList();
    renderTemplatePreview();
    renderCustomTemplates();
    renderHistory();
    bindEvents();
    initNav();
    initHeader();
    initReveal();
    initInstall();

    if (dom.year) dom.year.textContent = String(new Date().getFullYear());
  }

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
