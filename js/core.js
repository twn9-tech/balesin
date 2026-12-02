/* Logika inti Balesin: penyimpanan, deteksi kategori, dan generator balasan. */
(function () {
  "use strict";

  const D = window.BALESIN_DATA;
  const TONES = D.TONES;
  const RATING_TEXT = D.RATING_TEXT;
  const CATEGORY_KEYS = D.CATEGORY_KEYS;
  const DETECT_KEYS = D.DETECT_KEYS;
  const CATEGORIES = D.CATEGORIES;
  const SAMPLES = D.SAMPLES;

  const STORAGE_KEY = "balesin.data.v1";
  const MAX_HISTORY = 200;
  const MAX_CUSTOM = 60;

  const DEFAULT_SETTINGS = {
    storeName: "",
    signature: true,
    defaultTone: "ramah",
  };

  function emptyData() {
    return {
      history: [],
      custom: [],
      settings: Object.assign({}, DEFAULT_SETTINGS),
      draft: null,
    };
  }

  function clampRating(value) {
    const n = Number(value);
    if (!n || n < 1) return 5;
    return Math.min(5, Math.max(1, Math.round(n)));
  }

  function uid() {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
      }
    } catch (error) {
      /* fallback di bawah */
    }
    return "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  }

  function sanitizeHistory(item) {
    if (!item || typeof item !== "object") return null;
    const reply = String(item.reply || "").trim().slice(0, 8000);
    if (!reply) return null;
    return {
      id: item.id ? String(item.id) : uid(),
      ts: Number(item.ts) || Date.now(),
      rating: clampRating(item.rating),
      category: CATEGORIES[item.category] ? item.category : "generic_negative",
      tone: TONES.indexOf(item.tone) >= 0 ? item.tone : "ramah",
      buyer: String(item.buyer || "").slice(0, 80),
      product: String(item.product || "").slice(0, 120),
      review: String(item.review || "").slice(0, 8000),
      reply: reply,
    };
  }

  function sanitizeCustom(item) {
    if (!item || typeof item !== "object") return null;
    const category = CATEGORIES[item.category] ? item.category : "";
    const tone = TONES.indexOf(item.tone) >= 0 ? item.tone : "";
    const text = String(item.text || "").trim().slice(0, 800);
    if (!category || !tone || !text) return null;
    return {
      id: item.id ? String(item.id) : uid(),
      category: category,
      tone: tone,
      text: text,
      createdAt: Number(item.createdAt) || Date.now(),
    };
  }

  function loadData() {
    const base = emptyData();
    let parsed;
    try {
      parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
    } catch (error) {
      return base;
    }
    if (!parsed || typeof parsed !== "object") return base;

    const rawSettings =
      parsed.settings && typeof parsed.settings === "object" ? parsed.settings : {};
    const rawDraft = parsed.draft && typeof parsed.draft === "object" ? parsed.draft : null;

    return {
      history: Array.isArray(parsed.history)
        ? parsed.history.map(sanitizeHistory).filter(Boolean).slice(0, MAX_HISTORY)
        : [],
      custom: Array.isArray(parsed.custom)
        ? parsed.custom.map(sanitizeCustom).filter(Boolean).slice(0, MAX_CUSTOM)
        : [],
      settings: {
        storeName:
          typeof rawSettings.storeName === "string"
            ? rawSettings.storeName.slice(0, 40)
            : "",
        signature:
          typeof rawSettings.signature === "boolean" ? rawSettings.signature : true,
        defaultTone:
          TONES.indexOf(rawSettings.defaultTone) >= 0
            ? rawSettings.defaultTone
            : "ramah",
      },
      draft: rawDraft
        ? {
            rating: clampRating(rawDraft.rating),
            buyer: String(rawDraft.buyer || "").slice(0, 40),
            product: String(rawDraft.product || "").slice(0, 80),
            review: String(rawDraft.review || "").slice(0, 8000),
            category:
              rawDraft.category === "auto" || CATEGORIES[rawDraft.category]
                ? rawDraft.category
                : "auto",
            tone: TONES.indexOf(rawDraft.tone) >= 0 ? rawDraft.tone : "ramah",
          }
        : null,
    };
  }

  const data = loadData();

  const state = {
    rating: 5,
    tone: "ramah",
    variant: 0,
    lastInput: null,
    current: null,
    templateCategory: "praise",
    templateTone: "ramah",
    editingCustom: null,
    batch: [],
  };

  function saveData() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      /* Penyimpanan penuh atau diblokir: app tetap berjalan di memori. */
    }
  }

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function keywordHit(haystack, keyword) {
    const key = String(keyword || "").toLowerCase();
    if (!key) return false;
    if (key.length <= 2) {
      return (" " + haystack + " ").indexOf(" " + key + " ") !== -1;
    }
    return haystack.indexOf(key) !== -1;
  }

  function detectCategory(text) {
    const haystack = normalize(text);
    if (!haystack) return { key: "", matches: [] };

    let bestKey = "";
    let bestMatches = [];

    DETECT_KEYS.forEach(function (key) {
      const words = CATEGORIES[key].keywords || [];
      const matches = words.filter(function (word) {
        return keywordHit(haystack, word);
      });
      if (matches.length > bestMatches.length) {
        bestKey = key;
        bestMatches = matches;
      }
    });

    return { key: bestKey, matches: bestMatches };
  }

  function resolveCategory(rating, text, manual) {
    if (manual && manual !== "auto" && CATEGORIES[manual]) {
      return { key: manual, matches: [], manual: true, fallback: false };
    }

    const detected = detectCategory(text);
    let key = detected.key;

    if (key) {
      if (rating <= 2 && (key === "praise" || key === "neutral")) {
        key = "generic_negative";
      } else if (rating === 3 && key === "praise") {
        key = "neutral";
      }
      return {
        key: key,
        matches: detected.matches,
        manual: false,
        fallback: false,
      };
    }

    if (rating <= 2) key = "generic_negative";
    else if (rating === 3) key = "neutral";
    else key = "praise";

    return { key: key, matches: [], manual: false, fallback: true };
  }

  function replyPool(categoryKey, tone) {
    const key = CATEGORIES[categoryKey] ? categoryKey : "generic_negative";
    const safeTone = TONES.indexOf(tone) >= 0 ? tone : "ramah";
    const custom = data.custom
      .filter(function (item) {
        return item.category === key && item.tone === safeTone;
      })
      .map(function (item) {
        return { text: item.text, mine: true };
      });
    const builtin = (CATEGORIES[key].replies[safeTone] || []).map(function (text) {
      return { text: text, mine: false };
    });
    return custom.concat(builtin);
  }

  function fillTemplate(raw, context) {
    const buyer = context && context.buyer ? String(context.buyer).trim() : "";
    const product = context && context.product ? String(context.product).trim() : "";
    let text = String(raw || "")
      .replace(/\{nama\}/g, buyer ? " " + buyer : "")
      .replace(/\{produk\}/g, product || "produknya")
      .trim();

    const store = String(data.settings.storeName || "").trim();
    if (store && data.settings.signature !== false) {
      text += "\n\n— " + store;
    }
    return text;
  }

  function generateReply(input) {
    const category = resolveCategory(input.rating, input.review, input.category);
    const pool = replyPool(category.key, input.tone);
    const fallbackText = "Terima kasih atas ulasannya.";
    const list = pool.length ? pool : [{ text: fallbackText, mine: false }];
    const index = ((input.variant || 0) % list.length + list.length) % list.length;
    const chosen = list[index];
    const text = fillTemplate(chosen.text, input);

    return {
      category: category.key,
      categoryLabel: CATEGORIES[category.key].label,
      categoryShort: CATEGORIES[category.key].short,
      text: text,
      variant: input.variant || 0,
      source: chosen.mine ? "custom" : "builtin",
      matches: category.matches,
      manual: category.manual,
      fallback: category.fallback,
      index: index,
      poolSize: list.length,
    };
  }

  function computeSignature(input) {
    return [
      input.rating,
      input.category,
      input.tone,
      input.buyer,
      input.product,
      input.review,
    ].join("\u0001");
  }

  function parseBatch(text, defaultRating) {
    const fallback = clampRating(defaultRating);
    return String(text || "")
      .split(/\r?\n/)
      .map(function (line) {
        return line.trim();
      })
      .filter(function (line) {
        return line && line.charAt(0) !== "#";
      })
      .map(function (line) {
        const match = line.match(/^([1-5])\s*[|:]\s*(.+)$/);
        if (match) {
          return { rating: Number(match[1]), review: match[2].trim() };
        }
        return { rating: fallback, review: line };
      })
      .filter(function (item) {
        return item.review.length > 0;
      });
  }

  function formatDate(ts) {
    try {
      return new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date(ts));
    } catch (error) {
      return new Date(ts).toLocaleString();
    }
  }

  function dateStamp() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return now.getFullYear() + "-" + month + "-" + day;
  }

  function csvCell(value) {
    return '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"';
  }

  function toCsv(rows) {
    return rows
      .map(function (row) {
        return row.map(csvCell).join(",");
      })
      .join("\r\n");
  }

  function historyCsv() {
    const rows = [
      [
        "Tanggal",
        "Rating",
        "Kategori",
        "Nada",
        "Pembeli",
        "Produk",
        "Ulasan",
        "Balasan",
      ],
    ];
    data.history.forEach(function (item) {
      rows.push([
        new Date(item.ts).toISOString(),
        item.rating,
        CATEGORIES[item.category] ? CATEGORIES[item.category].label : item.category,
        item.tone,
        item.buyer,
        item.product,
        item.review,
        item.reply,
      ]);
    });
    return "\ufeff" + toCsv(rows);
  }

  function batchCsv(batch) {
    const rows = [["No", "Rating", "Kategori", "Ulasan", "Balasan"]];
    batch.forEach(function (item, index) {
      rows.push([
        index + 1,
        item.rating,
        item.categoryLabel,
        item.review,
        item.reply,
      ]);
    });
    return "\ufeff" + toCsv(rows);
  }

  function exportPayload() {
    return {
      app: "Balesin",
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: data.settings,
      custom: data.custom,
      history: data.history,
    };
  }

  function importData(parsed) {
    const rawHistory = Array.isArray(parsed)
      ? parsed
      : parsed && Array.isArray(parsed.history)
        ? parsed.history
        : [];
    const rawCustom =
      parsed && !Array.isArray(parsed) && Array.isArray(parsed.custom)
        ? parsed.custom
        : [];

    const incomingHistory = rawHistory.map(sanitizeHistory).filter(Boolean);
    const incomingCustom = rawCustom.map(sanitizeCustom).filter(Boolean);

    const historyIds = {};
    data.history.forEach(function (item) {
      historyIds[item.id] = true;
    });
    let addedHistory = 0;
    incomingHistory.forEach(function (item) {
      if (!historyIds[item.id]) {
        data.history.push(item);
        historyIds[item.id] = true;
        addedHistory += 1;
      }
    });

    const customIds = {};
    data.custom.forEach(function (item) {
      customIds[item.id] = true;
    });
    let addedCustom = 0;
    incomingCustom.forEach(function (item) {
      if (!customIds[item.id] && data.custom.length < MAX_CUSTOM) {
        data.custom.push(item);
        customIds[item.id] = true;
        addedCustom += 1;
      }
    });

    if (parsed && !Array.isArray(parsed) && parsed.settings && typeof parsed.settings === "object") {
      const settings = parsed.settings;
      if (!data.settings.storeName && typeof settings.storeName === "string") {
        data.settings.storeName = settings.storeName.slice(0, 40);
      }
      if (typeof settings.signature === "boolean") {
        data.settings.signature = settings.signature;
      }
      if (TONES.indexOf(settings.defaultTone) >= 0) {
        data.settings.defaultTone = settings.defaultTone;
      }
    }

    data.history.sort(function (a, b) {
      return b.ts - a.ts;
    });
    data.history = data.history.slice(0, MAX_HISTORY);
    data.custom = data.custom.slice(0, MAX_CUSTOM);
    saveData();

    return {
      history: addedHistory,
      custom: addedCustom,
      found: incomingHistory.length + incomingCustom.length,
    };
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  window.Balesin = {
    data: data,
    state: state,
    TONES: TONES,
    RATING_TEXT: RATING_TEXT,
    CATEGORY_KEYS: CATEGORY_KEYS,
    DETECT_KEYS: DETECT_KEYS,
    CATEGORIES: CATEGORIES,
    SAMPLES: SAMPLES,
    MAX_HISTORY: MAX_HISTORY,
    MAX_CUSTOM: MAX_CUSTOM,
    saveData: saveData,
    uid: uid,
    clampRating: clampRating,
    sanitizeHistory: sanitizeHistory,
    sanitizeCustom: sanitizeCustom,
    normalize: normalize,
    detectCategory: detectCategory,
    resolveCategory: resolveCategory,
    replyPool: replyPool,
    fillTemplate: fillTemplate,
    generateReply: generateReply,
    computeSignature: computeSignature,
    parseBatch: parseBatch,
    formatDate: formatDate,
    dateStamp: dateStamp,
    historyCsv: historyCsv,
    batchCsv: batchCsv,
    exportPayload: exportPayload,
    importData: importData,
    downloadFile: downloadFile,
  };
})();
