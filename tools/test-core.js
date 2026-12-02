/* Uji logika inti Balesin tanpa browser (dijalankan dengan qjs). */
"use strict";

const store = {};
globalThis.window = globalThis;
globalThis.localStorage = {
  getItem: function (key) {
    return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
  },
  setItem: function (key, value) {
    store[key] = String(value);
  },
  removeItem: function (key) {
    delete store[key];
  },
};
globalThis.crypto = {
  randomUUID: function () {
    return "id-" + Math.random().toString(36).slice(2);
  },
};

function load(path) {
  const source = std.loadFile(path);
  if (source === null) throw new Error("tidak bisa memuat " + path);
  std.evalScript(source, { filename: path });
}

load("js/data.js");
load("js/core.js");

const B = window.Balesin;
let pass = 0;
let fail = 0;

function check(name, condition, detail) {
  if (condition) {
    pass += 1;
    console.log("  ok  " + name);
  } else {
    fail += 1;
    console.log("FAIL  " + name + (detail ? " — " + detail : ""));
  }
}

function detect(text) {
  return B.resolveCategory(5, text, "auto").key;
}

console.log("Deteksi kategori:");
check("pujian", detect("Barang bagus banget, sesuai foto. Recommended!") === "praise");
check("barang rusak", detect("Barang rusak, ada lubang di lengan") === "damaged");
check("salah ukuran", detect("Ukurannya kekecilan dan solnya lepas") === "wrong_item");
check("pengiriman lambat", detect("Paket lama sekali, ekspedisi telat") === "late");
check("belum diterima", detect("Sudah seminggu paket belum sampai") === "not_received");
check("kemasan", detect("Kemasannya penyok dan kardusnya rusak") === "packaging");
check("refund", detect("Saya mau refund dan retur") === "refund");
check("ongkir", detect("Ongkirnya mahal sekali") === "shipping_cost");
check("kontak luar", detect("Boleh minta nomor WA kak?") === "outside_contact");
check(
  "bintang rendah tanpa kata kunci",
  B.resolveCategory(1, "Bintang satu", "auto").key === "generic_negative"
);
check(
  "manual menang",
  B.resolveCategory(5, "barang rusak", "praise").key === "praise"
);

console.log("Generator:");
const result = B.generateReply({
  rating: 1,
  buyer: "Dewi",
  product: "Sepatu",
  review: "Barang rusak dan sol lepas",
  category: "auto",
  tone: "ramah",
  variant: 0,
});
check("kategori hasil", result.category === "damaged", result.category);
check("nama pembeli terisi", result.text.indexOf("Dewi") !== -1);
check("nama produk terisi", result.text.indexOf("Sepatu") !== -1);
check("tidak ada placeholder tersisa", !/\{(nama|produk)\}/.test(result.text));

const v1 = B.generateReply({
  rating: 5,
  buyer: "Rina",
  product: "Blender",
  review: "Bagus",
  category: "auto",
  tone: "ramah",
  variant: 0,
});
const v2 = B.generateReply({
  rating: 5,
  buyer: "Rina",
  product: "Blender",
  review: "Bagus",
  category: "auto",
  tone: "ramah",
  variant: 1,
});
check("variasi berbeda", v1.text !== v2.text);
check("tone formal berbeda", B.generateReply({
  rating: 5, buyer: "Rina", product: "Blender", review: "Bagus",
  category: "auto", tone: "formal", variant: 0,
}).text !== v1.text);

B.data.settings.storeName = "Toko Uji";
B.data.settings.signature = true;
const signed = B.generateReply({
  rating: 2, buyer: "Andi", product: "Headset",
  review: "Paket belum sampai", category: "auto", tone: "singkat", variant: 0,
});
check("tanda tangan toko", signed.text.indexOf("— Toko Uji") !== -1);
B.data.settings.signature = false;
const unsigned = B.generateReply({
  rating: 2, buyer: "Andi", product: "Headset",
  review: "Paket belum sampai", category: "auto", tone: "singkat", variant: 0,
});
check("tanda tangan bisa dimatikan", unsigned.text.indexOf("Toko Uji") === -1);

console.log("Template sendiri:");
B.data.custom = [];
B.data.custom.push({
  id: "c1", category: "praise", tone: "ramah",
  text: "Halo Kak{nama}, terima kasih sudah membeli {produk}.",
  createdAt: Date.now(),
});
const custom = B.generateReply({
  rating: 5, buyer: "Sari", product: "Tas",
  review: "Bagus", category: "auto", tone: "ramah", variant: 0,
});
check("template sendiri dipakai lebih dulu", custom.source === "custom", custom.source);
check("placeholder template sendiri", custom.text.indexOf("Sari") !== -1 && custom.text.indexOf("Tas") !== -1);

console.log("Batch:");
const parsed = B.parseBatch("5|Barang bagus\n1 Paket belum sampai\n# komentar\n2|Rusak", 4);
check("jumlah baris", parsed.length === 3, String(parsed.length));
check("rating eksplisit", parsed[0].rating === 5 && parsed[1].rating === 4);
check("komentar dilewati", parsed[2].review === "Rusak");

console.log("Ekspor/impor:");
B.data.history = [{
  id: "h1", ts: 1700000000000, rating: 5, category: "praise", tone: "ramah",
  buyer: "Rina", product: "Blender", review: "Bagus", reply: "Terima kasih",
}];
const payload = B.exportPayload();
check("payload punya versi", payload.app === "Balesin" && payload.version === 1);
B.data.history = [];
const imported = B.importData(payload);
check("impor riwayat", imported.history === 1, String(imported.history));
check("riwayat kembali", B.data.history.length === 1 && B.data.history[0].id === "h1");
const importedAgain = B.importData(payload);
check("impor tidak duplikat", importedAgain.history === 0, String(importedAgain.history));
check("csv punya header", B.historyCsv().indexOf('"Tanggal","Rating"') !== -1);
check("csv mengutip sel", B.historyCsv().indexOf('"Rina"') !== -1);

console.log("Sanitasi:");
check("rating dijepit", B.sanitizeHistory({
  rating: 99, reply: "x", category: "ngawur", tone: "ngawur",
}).rating === 5);
check("riwayat tanpa balasan ditolak", B.sanitizeHistory({ reply: "" }) === null);
check("template tanpa kategori ditolak", B.sanitizeCustom({
  category: "", tone: "ramah", text: "halo dunia",
}) === null);

console.log("");
console.log(pass + " lulus, " + fail + " gagal");
if (fail > 0) throw new Error("ada uji yang gagal");
