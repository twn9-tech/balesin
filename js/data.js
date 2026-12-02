/* Data kategori, template balasan, dan contoh ulasan untuk Balesin. */
(function () {
  "use strict";

  const TONES = ["ramah", "formal", "singkat"];

  const RATING_TEXT = {
    5: "sangat puas",
    4: "puas",
    3: "cukup",
    2: "kurang puas",
    1: "kecewa",
  };

  const CATEGORY_KEYS = [
    "praise",
    "neutral",
    "damaged",
    "wrong_item",
    "late",
    "not_received",
    "packaging",
    "refund",
    "shipping_cost",
    "outside_contact",
    "generic_negative",
  ];

  /* Urutan prioritas ketika skor deteksi sama. */
  const DETECT_KEYS = [
    "not_received",
    "wrong_item",
    "damaged",
    "refund",
    "packaging",
    "late",
    "shipping_cost",
    "outside_contact",
    "praise",
    "neutral",
  ];

  const CATEGORIES = {
    praise: {
      label: "Pujian / Bintang 5",
      short: "Pujian",
      icon: "i-spark",
      keywords: [
        "bagus", "mantap", "cepat", "sesuai", "suka", "recommended",
        "rekomen", "terima kasih", "kualitas", "keren", "puas", "murah",
        "original", "asli", "sempurna", "memuaskan", "rapi",
      ],
      replies: {
        ramah: [
          "Terima kasih banyak, Kak{nama}! Senang sekali {produk} sampai dengan baik dan sesuai harapan. Ditunggu order berikutnya ya! 🙏",
          "Wah, terima kasih atas ulasannya, Kak{nama}! Masukan seperti ini bikin kami makin semangat. Semoga {produk} bermanfaat, dan sampai jumpa di order berikutnya!",
        ],
        formal: [
          "Terima kasih atas penilaian dan kepercayaan Anda, Bapak/Ibu{nama}. Kami senang {produk} sesuai dengan harapan. Kami menantikan pesanan berikutnya.",
          "Terima kasih banyak atas ulasan positifnya, Bapak/Ibu{nama}. Kepuasan Anda adalah prioritas kami. Semoga {produk} memberikan manfaat, dan kami siap melayani kembali.",
        ],
        singkat: [
          "Terima kasih banyak, Kak{nama}! Senang {produk} sesuai harapan. Ditunggu order berikutnya ya! 🙏",
          "Makasih ulasannya, Kak{nama}! Senang Anda puas. Sampai jumpa di order berikutnya!",
        ],
      },
    },

    neutral: {
      label: "Bintang 3 / Netral",
      short: "Netral",
      icon: "i-chat",
      keywords: ["lumayan", "biasa", "cukup", "standar", "oke", "ok"],
      replies: {
        ramah: [
          "Terima kasih sudah berbelanja dan memberi penilaian, Kak{nama}. Kami ingin pengalaman Anda berikutnya lebih baik. Kalau ada kendala atau masukan, silakan hubungi kami lewat chat ya.",
          "Terima kasih atas penilaiannya, Kak{nama}. Kami terbuka terhadap masukan supaya pelayanan dan {produk} bisa lebih baik lagi. Jangan ragu menghubungi kami lewat chat.",
        ],
        formal: [
          "Terima kasih atas penilaian Anda, Bapak/Ibu{nama}. Kami mohon maaf apabila pelayanan kami belum sepenuhnya memenuhi harapan. Masukan Anda sangat kami hargai untuk perbaikan ke depan.",
          "Terima kasih sudah berbelanja, Bapak/Ibu{nama}. Kami akan terus meningkatkan kualitas produk dan layanan. Apabila ada kendala, silakan menghubungi kami melalui chat Shopee.",
        ],
        singkat: [
          "Terima kasih penilaiannya, Kak{nama}. Kami terbuka pada masukan untuk perbaikan. Ada kendala? Hubungi kami lewat chat ya.",
          "Makasih ulasannya, Kak{nama}. Kami akan terus berbenah. Kalau ada kendala, silakan chat kami.",
        ],
      },
    },

    damaged: {
      label: "Barang Rusak",
      short: "Barang rusak",
      icon: "i-alert",
      keywords: [
        "rusak", "pecah", "retak", "penyok", "bocor", "mati",
        "tidak menyala", "gak menyala", "nggak menyala", "patah", "error",
        "tidak berfungsi", "gak berfungsi", "lubang", "lepas", "sol lepas",
      ],
      replies: {
        ramah: [
          "Mohon maaf atas ketidaknyamanannya, Kak{nama}. Kami bantu proses penggantian atau pengembalian dana sesuai kebijakan Shopee. Silakan kirim foto/video kondisi {produk} lewat chat, ya. 🙏",
          "Maaf banget {produk} sampai dalam kondisi kurang baik, Kak{nama}. Kami ingin segera membantu — kirimkan foto/video barangnya lewat chat, nanti kami carikan solusi terbaik.",
        ],
        formal: [
          "Kami mohon maaf atas kondisi {produk} yang Anda terima, Bapak/Ibu{nama}. Silakan menghubungi kami melalui chat Shopee dengan menyertakan foto atau video kondisi barang agar kami dapat memproses penggantian sesuai kebijakan yang berlaku.",
          "Mohon maaf atas ketidaknyamanan ini, Bapak/Ibu{nama}. Kami akan membantu penyelesaiannya. Mohon kirimkan bukti foto/video dan nomor pesanan melalui chat Shopee agar dapat segera kami tindak lanjuti.",
        ],
        singkat: [
          "Mohon maaf, Kak{nama}. Kirim foto/video kondisi {produk} lewat chat ya, kami bantu proses penggantian/refund sesuai kebijakan Shopee.",
          "Maaf atas kendalanya, Kak. Kami bantu penyelesaiannya — silakan chat dengan foto/video barangnya.",
        ],
      },
    },

    wrong_item: {
      label: "Salah Kirim / Tidak Sesuai",
      short: "Tidak sesuai",
      icon: "i-copy",
      keywords: [
        "salah kirim", "salah ukuran", "salah warna", "salah item",
        "salah produk", "salah model", "tidak sesuai", "nggak sesuai",
        "gak sesuai", "beda", "kekecilan", "kebesaran", "terlalu kecil",
        "terlalu besar", "ukuran tidak pas", "tidak pas", "model berbeda",
      ],
      replies: {
        ramah: [
          "Mohon maaf atas ketidaksesuaian pesanan, Kak{nama}. Boleh kirimkan foto produk, label, dan kemasannya lewat chat? Kami bantu proses tukar atau pengembalian sesuai kebijakan Shopee. 🙏",
          "Maaf ya, Kak{nama}, pesanan yang diterima ternyata tidak sesuai. Kirimkan foto barang dan labelnya lewat chat, nanti kami bantu carikan solusi terbaik.",
        ],
        formal: [
          "Kami mohon maaf atas ketidaksesuaian produk yang diterima, Bapak/Ibu{nama}. Mohon kirimkan foto produk, label, dan kemasan melalui chat Shopee agar kami dapat memverifikasi dan memproses penukaran sesuai ketentuan.",
          "Mohon maaf atas kesalahan pengiriman ini, Bapak/Ibu{nama}. Kami akan membantu penyelesaiannya. Silakan menghubungi chat Shopee dengan menyertakan foto produk dan label untuk kami tindak lanjuti.",
        ],
        singkat: [
          "Mohon maaf, Kak{nama}. Kirim foto produk dan labelnya lewat chat ya, kami bantu tukar sesuai stok dan kebijakan Shopee.",
          "Maaf atas ketidaksesuaiannya, Kak. Silakan chat dengan foto barang dan label agar kami bantu prosesnya.",
        ],
      },
    },

    late: {
      label: "Pengiriman Lambat",
      short: "Pengiriman lambat",
      icon: "i-clock",
      keywords: [
        "lambat", "telat", "lama", "lama sekali", "pengiriman lama",
        "belum dikirim", "telat kirim", "pengiriman lambat", "terlambat",
      ],
      replies: {
        ramah: [
          "Mohon maaf atas lamanya pengiriman, Kak{nama}. Kami sudah teruskan ke pihak ekspedisi dan akan kami evaluasi. Terima kasih sudah bersabar dan tetap memberi penilaian. 🙏",
          "Maaf banget paketnya lebih lama dari perkiraan, Kak{nama}. Kami paham ini merepotkan. Kami akan koordinasikan dengan ekspedisi agar kejadian ini tidak terulang.",
        ],
        formal: [
          "Kami mohon maaf atas keterlambatan pengiriman pesanan Anda, Bapak/Ibu{nama}. Kami telah meneruskan hal ini kepada pihak ekspedisi untuk dievaluasi. Terima kasih atas kesabaran dan pengertiannya.",
          "Mohon maaf atas ketidaknyamanan terkait waktu pengiriman, Bapak/Ibu{nama}. Kami akan meningkatkan koordinasi dengan mitra ekspedisi agar pengiriman berikutnya lebih tepat waktu.",
        ],
        singkat: [
          "Mohon maaf atas keterlambatannya, Kak{nama}. Sudah kami teruskan ke ekspedisi untuk dievaluasi. Terima kasih sudah bersabar.",
          "Maaf paketnya lama, Kak. Kami akan koordinasikan dengan ekspedisi. Terima kasih atas pengertiannya.",
        ],
      },
    },

    not_received: {
      label: "Paket Belum Diterima",
      short: "Belum diterima",
      icon: "i-search",
      keywords: [
        "belum diterima", "belum sampai", "belum kirim", "paket hilang",
        "hilang", "tidak sampai", "nggak sampai", "gak sampai",
        "tidak diterima", "belum terima", "paket tidak datang", "tidak datang",
      ],
      replies: {
        ramah: [
          "Mohon maaf atas kendala pengiriman ini, Kak{nama}. Silakan hubungi chat dengan nomor pesanan agar kami bantu cek status dan ajukan klaim ke ekspedisi. Kami dampingi sampai selesai. 🙏",
          "Maaf paketnya belum sampai, Kak{nama}. Kami bantu cek ya — kirimkan nomor pesanan lewat chat, nanti kami koordinasikan dengan ekspedisi sampai ada kejelasan.",
        ],
        formal: [
          "Kami mohon maaf atas belum diterimanya pesanan Anda, Bapak/Ibu{nama}. Mohon hubungi chat Shopee dengan menyertakan nomor pesanan agar kami dapat mengecek status pengiriman dan mengajukan klaim kepada ekspedisi.",
          "Mohon maaf atas ketidaknyamanan ini, Bapak/Ibu{nama}. Kami akan membantu pengecekan. Silakan kirimkan nomor pesanan melalui chat Shopee agar segera kami tindak lanjuti.",
        ],
        singkat: [
          "Mohon maaf, Kak{nama}. Kirim nomor pesanan lewat chat ya, kami bantu cek dan klaim ke ekspedisi.",
          "Maaf paketnya belum sampai, Kak. Chat kami dengan nomor pesanan agar segera kami cek.",
        ],
      },
    },

    packaging: {
      label: "Kemasan Rusak",
      short: "Kemasan rusak",
      icon: "i-bag",
      keywords: [
        "kemasan", "packing", "packaging", "dus", "kardus",
        "bubble wrap", "plastik", "kemasan rusak", "packing rusak",
      ],
      replies: {
        ramah: [
          "Mohon maaf atas kondisi kemasannya, Kak{nama}. Kami akan perbaiki pengemasan ke depannya. Kalau isi {produk} ikut rusak, kirimkan foto lewat chat ya — kami bantu proses penggantian. 🙏",
          "Maaf kemasan paketnya kurang rapi, Kak{nama}. Masukan Anda kami catat untuk perbaikan. Jika produk ikut terdampak, silakan chat dengan foto kondisinya.",
        ],
        formal: [
          "Kami mohon maaf atas kondisi kemasan yang Anda terima, Bapak/Ibu{nama}. Masukan ini akan kami jadikan evaluasi. Apabila produk ikut rusak, mohon kirimkan foto melalui chat Shopee untuk kami bantu proses penggantian.",
          "Mohon maaf atas ketidaknyamanan terkait kemasan, Bapak/Ibu{nama}. Kami akan meningkatkan standar pengemasan. Bila ada kendala pada produk, silakan menghubungi chat Shopee.",
        ],
        singkat: [
          "Mohon maaf soal kemasannya, Kak{nama}. Kami akan perbaiki. Kalau produk ikut rusak, kirim fotonya lewat chat ya.",
          "Maaf kemasannya kurang rapi, Kak. Masukan Anda kami catat untuk perbaikan ke depan.",
        ],
      },
    },

    refund: {
      label: "Retur / Refund",
      short: "Retur / refund",
      icon: "i-download",
      keywords: [
        "refund", "retur", "pengembalian", "uang kembali",
        "uangnya kembali", "batal", "tukar", "penukaran",
      ],
      replies: {
        ramah: [
          "Baik, Kak{nama}. Silakan ajukan pengembalian melalui halaman pesanan di Shopee, lalu kirim nomor pengajuannya lewat chat. Kami bantu prosesnya sampai selesai sesuai kebijakan yang berlaku. 🙏",
          "Siap, Kak{nama}. Kami bantu proses retur/refund-nya. Ajukan lewat halaman pesanan dulu ya, lalu kabari kami di chat agar bisa kami tindak lanjuti.",
        ],
        formal: [
          "Baik, Bapak/Ibu{nama}. Silakan mengajukan pengembalian dana melalui halaman pesanan di aplikasi Shopee. Setelah pengajuan dibuat, mohon informasikan nomor pengajuan melalui chat agar kami dapat membantu proses selanjutnya.",
          "Kami akan membantu proses pengembalian sesuai kebijakan Shopee, Bapak/Ibu{nama}. Mohon ajukan retur melalui halaman pesanan dan hubungi kami melalui chat dengan nomor pengajuan.",
        ],
        singkat: [
          "Baik, Kak{nama}. Ajukan retur lewat halaman pesanan, lalu kirim nomor pengajuannya di chat. Kami bantu prosesnya.",
          "Siap, Kak. Silakan ajukan refund di halaman pesanan dan kabari kami lewat chat.",
        ],
      },
    },

    shipping_cost: {
      label: "Ongkir / Harga",
      short: "Ongkir / harga",
      icon: "i-bag",
      keywords: [
        "ongkir", "ongkos kirim", "biaya kirim", "mahal",
        "gratis ongkir", "potongan", "harga mahal", "harga tidak sesuai",
      ],
      replies: {
        ramah: [
          "Terima kasih atas masukannya, Kak{nama}. Untuk ongkir dan promo, nominalnya mengikuti sistem Shopee saat checkout. Kalau ada yang terasa janggal, silakan hubungi chat agar kami bantu cek. 🙏",
          "Makasih masukannya, Kak{nama}. Ongkir dan potongan harga memang diatur otomatis oleh Shopee. Kami bantu cek kalau ada yang kurang sesuai — silakan chat kami ya.",
        ],
        formal: [
          "Terima kasih atas masukan Anda, Bapak/Ibu{nama}. Besaran ongkos kirim dan promo mengikuti ketentuan yang berlaku di Shopee saat checkout. Apabila terdapat kejanggalan, silakan menghubungi kami melalui chat untuk pengecekan.",
          "Kami menghargai masukan Anda terkait biaya pengiriman, Bapak/Ibu{nama}. Nominal ongkir ditentukan oleh sistem Shopee dan mitra ekspedisi. Silakan menghubungi chat bila memerlukan bantuan pengecekan.",
        ],
        singkat: [
          "Terima kasih masukannya, Kak{nama}. Ongkir mengikuti sistem Shopee saat checkout. Kalau ada kejanggalan, chat kami ya.",
          "Makasih masukannya, Kak. Ongkir dan promo diatur otomatis oleh Shopee. Silakan chat kalau perlu dibantu cek.",
        ],
      },
    },

    outside_contact: {
      label: "Minta Kontak di Luar Shopee",
      short: "Kontak luar",
      icon: "i-shield",
      keywords: [
        "whatsapp", "wa", "nomor hp", "no hp", "telepon", "telp",
        "dm", "ig", "instagram", "hubungi saya", "chat pribadi", "luar shopee",
      ],
      replies: {
        ramah: [
          "Terima kasih, Kak{nama}. Demi keamanan transaksi, kami hanya melayani komunikasi dan penyelesaian melalui chat Shopee ya. Silakan kirim detail kendalanya di chat, kami bantu. 🙏",
          "Mohon maaf, Kak{nama}, kami tidak bisa melayani transaksi di luar Shopee demi keamanan bersama. Semua komunikasi dan penyelesaian bisa lewat chat Shopee — kami siap bantu di sana.",
        ],
        formal: [
          "Terima kasih atas pengertiannya, Bapak/Ibu{nama}. Demi keamanan dan kenyamanan bersama, seluruh komunikasi serta penyelesaian transaksi dilakukan melalui chat Shopee. Silakan sampaikan kendala Anda di sana.",
          "Kami hanya melayani komunikasi melalui chat Shopee, Bapak/Ibu{nama}, agar transaksi tetap aman dan terlindungi. Mohon sampaikan kebutuhan Anda melalui chat resmi kami.",
        ],
        singkat: [
          "Demi keamanan, kami hanya melayani lewat chat Shopee ya, Kak{nama}. Silakan kirim detailnya di sana.",
          "Maaf, Kak. Komunikasi dan penyelesaian hanya lewat chat Shopee demi keamanan transaksi.",
        ],
      },
    },

    generic_negative: {
      label: "Bintang Rendah Tanpa Keterangan",
      short: "Bintang rendah",
      icon: "i-alert",
      keywords: [],
      replies: {
        ramah: [
          "Mohon maaf jika ada pengalaman yang kurang menyenangkan, Kak{nama}. Kami ingin memperbaikinya — boleh diinfokan kendalanya lewat chat? Masukan Anda sangat berarti untuk kami. 🙏",
          "Maaf belum bisa memberikan pengalaman terbaik, Kak{nama}. Kami ingin tahu kendalanya agar bisa diperbaiki. Silakan hubungi kami lewat chat ya.",
        ],
        formal: [
          "Kami mohon maaf apabila pelayanan atau produk kami belum memenuhi harapan Anda, Bapak/Ibu{nama}. Mohon berkenan menyampaikan kendala melalui chat Shopee agar dapat kami tindak lanjuti dan perbaiki.",
          "Mohon maaf atas pengalaman yang kurang memuaskan, Bapak/Ibu{nama}. Kami terbuka terhadap masukan. Silakan menghubungi kami melalui chat Shopee untuk menyampaikan detail kendalanya.",
        ],
        singkat: [
          "Mohon maaf, Kak{nama}. Boleh info kendalanya lewat chat? Kami ingin bantu perbaiki. 🙏",
          "Maaf atas pengalaman kurang menyenangkannya, Kak. Silakan chat kami agar bisa kami bantu.",
        ],
      },
    },
  };

  const SAMPLES = [
    {
      rating: 5,
      buyer: "Rina",
      product: "Blender Mini",
      review: "Barangnya bagus banget, sesuai foto. Pengiriman cepat dan packing rapi. Recommended!",
    },
    {
      rating: 2,
      buyer: "Dewi",
      product: "Sepatu Sneakers",
      review: "Barang sampai tapi ukurannya kekecilan dan solnya ada yang lepas. Kecewa.",
    },
    {
      rating: 1,
      buyer: "Andi",
      product: "Headset Bluetooth",
      review: "Sudah seminggu paket belum sampai, ekspedisinya lama sekali.",
    },
    {
      rating: 4,
      buyer: "Sari",
      product: "Tas Kanvas",
      review: "Produknya bagus, tapi kemasannya penyok dan kardusnya rusak.",
    },
    {
      rating: 3,
      buyer: "Budi",
      product: "Lampu Tidur",
      review: "Lumayan, tapi ongkirnya menurut saya mahal.",
    },
    {
      rating: 1,
      buyer: "Maya",
      product: "Parfum",
      review: "Salah kirim warna, saya pesan yang hitam tapi datang yang putih.",
    },
    {
      rating: 2,
      buyer: "Tono",
      product: "Powerbank",
      review: "Mohon info WA ya kak, mau tanya-tanya dulu.",
    },
    {
      rating: 1,
      buyer: "Lina",
      product: "Kemeja",
      review: "Barang rusak, ada lubang di bagian lengan. Minta refund.",
    },
  ];

  window.BALESIN_DATA = {
    TONES: TONES,
    RATING_TEXT: RATING_TEXT,
    CATEGORY_KEYS: CATEGORY_KEYS,
    DETECT_KEYS: DETECT_KEYS,
    CATEGORIES: CATEGORIES,
    SAMPLES: SAMPLES,
  };
})();
