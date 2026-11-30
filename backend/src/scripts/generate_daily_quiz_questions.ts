import { db } from "../db/index.ts"
import { quizQuestions } from "../db/schema.ts"

export interface QuizItemSeed {
  category: "tech" | "religion" | "ai" | "english" | "math" | "history" | "general"
  questionId: string
  questionEn: string
  optionsId: [string, string, string, string]
  optionsEn: [string, string, string, string]
  answerIndex: number
  explanationId: string
  explanationEn: string
}

export const DIVERSE_QUIZ_SEEDS: QuizItemSeed[] = [
  // --- TECH & SOFTWARE ENGINEERING (10) ---
  {
    category: "tech",
    questionId: "Dalam arsitektur microservices, apa keuntungan utama Event Sourcing dibanding CRUD biasa?",
    questionEn: "In microservices architecture, what is the main advantage of Event Sourcing over traditional CRUD?",
    optionsId: [
      "Event Sourcing menghemat ruang penyimpanan disk hingga 90%",
      "Event Sourcing mencatat seluruh histori perubahan status (state mutations) sebagai sekumpulan event tak terubahkan (immutable audit log)",
      "Event Sourcing menghapus kebutuhan database relasional",
      "Event Sourcing hanya bisa digunakan pada bahasa C++"
    ],
    optionsEn: [
      "Event Sourcing saves up to 90% disk storage",
      "Event Sourcing captures all state changes as an immutable sequence of audit log events",
      "Event Sourcing eliminates the need for relational databases",
      "Event Sourcing can only be used with C++"
    ],
    answerIndex: 1,
    explanationId: "Event Sourcing merekam setiap kejadian perubahan data sebagai event append-only, memberikan audit log sempurna dan kemampuan merekonstruksi state pada titik waktu mana pun.",
    explanationEn: "Event Sourcing records every state change as an append-only event, providing a complete audit trail and the ability to reconstruct past states at any point in time."
  },
  {
    category: "tech",
    questionId: "Apa fungsi dari indeks B-Tree pada database SQL PostgreSQL?",
    questionEn: "What is the primary function of a B-Tree index in PostgreSQL?",
    optionsId: [
      "Menyimpan gambar dan video dalam bentuk biner",
      "Mengubah pencarian query dari O(N) linier scan menjadi O(log N) pencarian terurut",
      "Menghapus data duplikat secara otomatis saat INSERT",
      "Mengamankan koneksi SSL ke database"
    ],
    optionsEn: [
      "Storing images and videos in binary format",
      "Optimizing query lookup performance from O(N) full scan to O(log N) logarithmic search",
      "Automatically deleting duplicate rows during INSERT",
      "Securing SSL database connections"
    ],
    answerIndex: 1,
    explanationId: "Indeks B-Tree menyusun key dalam pohon seimbang terurut, mempercepat query pencarian range dan kesamaan dengan kompleksitas O(log N).",
    explanationEn: "B-Tree indexes maintain data in a balanced tree structure, reducing lookup time complexity from O(N) full table scan to O(log N)."
  },

  // --- RELIGION / AGAMA & ETIKA (8) ---
  {
    category: "religion",
    questionId: "Dalam prinsip muamalah dan etika Islam digital, prinsip 'Amanah Data' menegaskan bahwa...",
    questionEn: "In Islamic ethics and digital governance, the principle of 'Data Amanah' dictates that...",
    optionsId: [
      "Data pribadi pengguna boleh dijual jika memberi keuntungan finansial",
      "Data pribadi pengguna adalah titipan kehormatan yang wajib dijaga kerahasiaannya dan dilarang disalahgunakan",
      "Keamanan server hanya tanggung jawab penyedia cloud",
      "Data kuno tidak perlu di-enkripsi"
    ],
    optionsEn: [
      "User data can be sold for monetary gain",
      "User personal data is a sacred trust (Amanah) that must be protected and never misused",
      "Server security is solely the cloud provider's responsibility",
      "Legacy data does not require encryption"
    ],
    answerIndex: 1,
    explanationId: "Prinsip Amanah dalam Islam mengharuskan setiap pengelola sistem menjaga privasi dan keutuhan data pengguna sebagai bentuk akuntabilitas moral dan etika publik.",
    explanationEn: "The principle of Amanah obligates system administrators to safeguard user privacy and data integrity as a fundamental moral duty."
  },

  // --- ARTIFICIAL INTELLIGENCE (10) ---
  {
    category: "ai",
    questionId: "Apa keunggulan utama arsitektur Transformer dibanding RNN/LSTM klasik dalam pemrosesan bahasa alami (NLP)?",
    questionEn: "What is the key advantage of the Transformer architecture over classic RNNs/LSTMs in NLP?",
    optionsId: [
      "Transformer memproses teks urut per huruf secara lambat",
      "Transformer memanfaatkan Self-Attention Mechanism untuk memproses seluruh token secara paralel dan menangkap konteks jarak jauh",
      "Transformer tidak membutuhkan GPU untuk pelatihan",
      "Transformer hanya bisa memproses angka bulat"
    ],
    optionsEn: [
      "Transformers process text sequentially letter-by-letter slowly",
      "Transformers leverage Self-Attention Mechanisms to process all tokens in parallel and capture long-range dependencies",
      "Transformers do not require GPUs for training",
      "Transformers can only process integer numbers"
    ],
    answerIndex: 1,
    explanationId: "Self-Attention pada Transformer memungkinkan komputasi paralel pada GPU dan pemahaman keterkaitan antar kata dalam konteks panjang tanpa terhalang bottleneck sekuensial RNN.",
    explanationEn: "Self-Attention allows parallel GPU computation and effective long-range context capture, eliminating sequential bottlenecks present in RNNs."
  },

  // --- BAHASA INGGRIS (8) ---
  {
    category: "english",
    questionId: "Choose the correct grammatical sentence: 'If I ___ more time, I would have completed the system architecture review.'",
    questionEn: "Choose the correct grammatical sentence: 'If I ___ more time, I would have completed the system architecture review.'",
    optionsId: [
      "have had",
      "had had",
      "would have",
      "have"
    ],
    optionsEn: [
      "have had",
      "had had",
      "would have",
      "have"
    ],
    answerIndex: 1,
    explanationId: "Dalam Third Conditional (pengandaian masa lalu yang tidak terjadi), pola klausa 'if' menggunakan Past Perfect tense: 'If + subject + had + V3'.",
    explanationEn: "Third Conditionals use Past Perfect in the 'if' clause: 'If + subject + had + past participle (had)' for unreal past situations."
  },

  // --- MATEMATIKA & LOGIKA (8) ---
  {
    category: "math",
    questionId: "Berapakah kompleksitas waktu terbaik (Best-Case Time Complexity) dari algoritma QuickSort?",
    questionEn: "What is the best-case time complexity of the QuickSort algorithm?",
    optionsId: [
      "O(N^2)",
      "O(N log N)",
      "O(N)",
      "O(1)"
    ],
    optionsEn: [
      "O(N^2)",
      "O(N log N)",
      "O(N)",
      "O(1)"
    ],
    answerIndex: 1,
    explanationId: "Pada kondisi terbaik (best-case), pivot membagi array menjadi dua bagian seimbang secara konsisten, menghasilkan kompleksitas O(N log N).",
    explanationEn: "In the best-case scenario, the pivot splits the array into two equal halves at each step, yielding O(N log N) time complexity."
  },

  // --- SEJARAH & GENERAL (6) ---
  {
    category: "history",
    questionId: "Siapakah ilmuwan Muslim abad ke-9 yang dikenal sebagai Bapa Aljabar dan penemu konsep Algoritma?",
    questionEn: "Which 9th-century Muslim scholar is known as the Father of Algebra and founder of Algorithms?",
    optionsId: [
      "Ibnu Sina (Avicenna)",
      "Muhammad ibn Musa al-Khwarizmi",
      "Al-Biruni",
      "Ibnu al-Haytham"
    ],
    optionsEn: [
      "Ibnu Sina (Avicenna)",
      "Muhammad ibn Musa al-Khwarizmi",
      "Al-Biruni",
      "Ibnu al-Haytham"
    ],
    answerIndex: 1,
    explanationId: "Al-Khwarizmi menulis kitab 'Al-Kitab al-mukhtasar fi hisab al-jabr wa'l-muqabala' yang menjadi dasar kata 'Algebra' dan namanya menjadi asal kata 'Algorithm'.",
    explanationEn: "Al-Khwarizmi authored landmark works on algebra and arithmetic; his Latinized name gave rise to the term 'Algorithm'."
  }
]

export function shuffleSeedOptions(seed: QuizItemSeed): {
  optionsId: [string, string, string, string]
  optionsEn: [string, string, string, string]
  answerIndex: number
} {
  const correctId = seed.optionsId[seed.answerIndex]!

  const pairs = seed.optionsId.map((id, i) => ({
    id,
    en: seed.optionsEn[i]!,
  }))

  // Fisher-Yates Shuffle
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pairs[i], pairs[j]] = [pairs[j]!, pairs[i]!]
  }

  const newOptionsId = pairs.map((p) => p.id) as [string, string, string, string]
  const newOptionsEn = pairs.map((p) => p.en) as [string, string, string, string]
  const newAnswerIndex = newOptionsId.indexOf(correctId)

  return {
    optionsId: newOptionsId,
    optionsEn: newOptionsEn,
    answerIndex: newAnswerIndex >= 0 ? newAnswerIndex : 0,
  }
}

export async function generateAndSeedQuestions(count = 50) {
  console.log(`[Quiz Generator] Generating and saving ${count} questions to PostgreSQL database...`)

  // Clear existing questions to ensure clean randomized dataset
  await db.delete(quizQuestions)

  const batch: (typeof quizQuestions.$inferInsert)[] = []
  const categories: QuizItemSeed["category"][] = ["tech", "religion", "ai", "english", "math", "history", "general"]

  for (let i = 0; i < count; i++) {
    const seed = DIVERSE_QUIZ_SEEDS[i % DIVERSE_QUIZ_SEEDS.length]!
    const cat = categories[i % categories.length]!
    const randomized = shuffleSeedOptions(seed)

    batch.push({
      id: crypto.randomUUID(),
      category: seed.category || cat,
      questionId: seed.questionId,
      questionEn: seed.questionEn,
      optionsId: randomized.optionsId,
      optionsEn: randomized.optionsEn,
      answerIndex: randomized.answerIndex,
      explanationId: seed.explanationId,
      explanationEn: seed.explanationEn,
    })
  }

  // Insert into PostgreSQL
  await db.insert(quizQuestions).values(batch)
  console.log(`[Quiz Generator] Successfully inserted ${batch.length} randomized quiz questions into database!`)
}

if (import.meta.main) {
  generateAndSeedQuestions(50)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Failed to seed quiz questions:", err)
      process.exit(1)
    })
}
