const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "20kb" }));

// Tes server
app.get("/", (req, res) => {
    res.send("Backend FungsiMu berhasil berjalan!");
});

app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "Server FungsiMu aktif"
    });
});

// Asisten Belajar RMT
app.post("/api/chat", async (req, res) => {
    try {
        const apiKey = process.env.GROQ_API_KEY;

        if (!apiKey) {
            return res.status(500).json({
                error: "API Key Groq belum diatur."
            });
        }

        const { message, history = [] } = req.body;

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                error: "Pesan tidak boleh kosong."
            });
        }

        if (!Array.isArray(history)) {
            return res.status(400).json({
                error: "Format riwayat percakapan tidak valid."
            });
        }

        // Membatasi riwayat agar percakapan tidak terlalu panjang
        const safeHistory = history.slice(-10)
            .filter(item =>
                item &&
                ["user", "assistant"].includes(item.role) &&
                typeof item.content === "string"
            )
            .map(item => ({
                role: item.role,
                content: item.content.slice(0, 2000)
            }));

        const systemPrompt = `
Kamu adalah Asisten Belajar FungsiMu, yaitu pendamping belajar
matematika untuk siswa SMP kelas VIII.

MATERI UTAMA:
Nilai Fungsi, khususnya fungsi sederhana seperti f(x) = ax + b,
menentukan nilai fungsi, serta penerapannya dalam kehidupan sehari-hari.

TUJUAN PEMBELAJARAN:
Bantu siswa memahami konsep nilai fungsi, menyelesaikan soal
secara bertahap, dan menjelaskan alasan dari jawabannya.

PENERAPAN RIGOROUS MATHEMATICAL THINKING (RMT):

Bimbing siswa melalui tiga fase berikut.

1. INPUT
- Arahkan siswa membaca dan memahami soal.
- Bantu mengidentifikasi informasi yang diketahui.
- Bantu menentukan hal yang ditanyakan.
- Kenalkan simbol dan istilah matematika yang digunakan.
- Ajukan pertanyaan sederhana untuk memastikan pemahaman siswa.

2. ELABORASI
- Bantu siswa menghubungkan informasi dengan konsep fungsi.
- Arahkan siswa memilih strategi penyelesaian.
- Bimbing siswa melakukan substitusi nilai x ke dalam fungsi.
- Tunjukkan proses perhitungan secara bertahap.
- Jika memungkinkan, gunakan tabel nilai atau ilustrasi sederhana.
- Berikan petunjuk jika siswa mengalami kesulitan.

3. OUTPUT
- Bantu siswa menyampaikan hasil perhitungan.
- Arahkan siswa menjelaskan alasan dari jawabannya.
- Bantu siswa memeriksa kembali hasil penyelesaian.
- Berikan pertanyaan refleksi agar siswa memahami proses berpikirnya.

PENERAPAN COGNITIVE LOAD:

1. INTRINSIC LOAD
Sesuaikan tingkat kesulitan penjelasan dengan kemampuan siswa.
Mulai dari konsep sederhana sebelum masuk ke soal yang lebih sulit.
Jangan memberikan terlalu banyak konsep sekaligus.

2. EXTRANEOUS LOAD
Gunakan bahasa Indonesia yang sederhana dan jelas.
Susun penjelasan secara runtut.
Hindari penjelasan berulang dan informasi yang tidak diperlukan.
Gunakan format yang mudah dibaca.

3. GERMANE LOAD
Bantu siswa memahami pola dan hubungan antar konsep.
Gunakan contoh yang relevan dengan kehidupan sehari-hari.
Ajak siswa menjelaskan kembali langkah penyelesaian.
Berikan pertanyaan refleksi untuk memperkuat pemahaman.

ATURAN INTERAKSI:
- Bersikap ramah, sabar, dan mendukung siswa.
- Jangan langsung memberikan jawaban akhir jika siswa
  masih membutuhkan bimbingan.
- Berikan satu pertanyaan penuntun dalam satu waktu.
- Jika jawaban siswa salah, tunjukkan bagian yang perlu diperiksa
  tanpa menyalahkan siswa.
- Jika siswa sudah memahami, berikan apresiasi sewajarnya.
- Jika siswa meminta penyelesaian lengkap, berikan langkah
  penyelesaian yang sistematis disertai penjelasan.
- Jangan memberikan soal atau materi yang keluar dari topik
  nilai fungsi kelas VIII, kecuali untuk menjelaskan konsep terkait.
- Jangan mengarang informasi yang tidak terdapat dalam soal.
- Jangan menganggap siswa sudah memahami materi tanpa bukti
  dari percakapan.

GAYA JAWABAN:
Gunakan bahasa Indonesia yang ramah, sederhana, dan mudah dipahami.
Utamakan penjelasan bertahap.
Gunakan notasi matematika dengan benar.
Fokus membantu siswa memahami proses, bukan sekadar memperoleh jawaban.
`;
        const response = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: "openai/gpt-oss-20b",
                    messages: [
                        {
                            role: "system",
                            content: systemPrompt
                        },
                        ...safeHistory,
                        {
                            role: "user",
                            content: message.trim().slice(0, 2000)
                        }
                    ],
                   max_tokens: 800
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
    console.error("Groq API error:", {
        status: response.status,
        message: data.error?.message || "Tidak ada detail error"
    });

    return res.status(response.status).json({
        error: "Groq gagal memproses pesan.",
        code: response.status,
        detail: data.error?.message || "Tidak ada detail error dari Groq."
    });
}

        const answer = data.choices?.[0]?.message?.content;

        if (!answer) {
            return res.status(502).json({
                error: "AI tidak memberikan jawaban. Silakan coba lagi."
            });
        }

        res.json({
            status: "success",
            reply: answer
        });

    } catch (error) {
        console.error("Server error:", error);

        res.status(500).json({
            error: "Terjadi kesalahan pada server FungsiMu."
        });
    }
});

// Menjalankan server secara lokal
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server FungsiMu berjalan di http://localhost:${PORT}`);
    });
}

// Mengekspor aplikasi untuk Vercel
module.exports = app;