export interface QuizQuestion {
  id: string
  category: "web" | "backend" | "ai" | "devops"
  question: { id: string; en: string }
  options: { id: string[]; en: string[] }
  answer: number
  explanation: { id: string; en: string }
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "q1",
    category: "web",
    question: {
      id: "Apa perbedaan utama arsitektur SolidJS dibanding React?",
      en: "What is the key architectural difference of SolidJS compared to React?",
    },
    options: {
      id: [
        "SolidJS menggunakan Virtual DOM yang lebih cepat dari React",
        "SolidJS tidak menggunakan Virtual DOM, melainkan fine-grained reactivity langsung ke DOM",
        "SolidJS hanya berjalan di server side tanpa Client Hydration",
        "SolidJS memerlukan kompilasi ke WebAssembly",
      ],
      en: [
        "SolidJS uses a faster Virtual DOM than React",
        "SolidJS uses no Virtual DOM, compiling to fine-grained DOM updates directly",
        "SolidJS only runs server-side without Client Hydration",
        "SolidJS requires compilation to WebAssembly",
      ],
    },
    answer: 1,
    explanation: {
      id: "SolidJS meninggalkan Virtual DOM (VDOM) dan mengompilasi JSX menjadi pembaruan DOM granular (fine-grained DOM updates) yang mengeksekusi setter properti secara presisi hanya pada node DOM yang berubah.",
      en: "SolidJS dispenses with the Virtual DOM and compiles JSX into fine-grained reactive DOM updates, setting element properties directly only when signals change.",
    },
  },
  {
    id: "q2",
    category: "backend",
    question: {
      id: "Keunggulan utama runtime Bun dibanding Node.js standar adalah...",
      en: "The primary advantage of the Bun runtime over standard Node.js is...",
    },
    options: {
      id: [
        "Bun ditulis dalam Rust dan mengabaikan TypeScript",
        "Bun memiliki bundler, test runner, package manager ultra-cepat bawaan dan ditulis dalam Zig/JavaScriptCore",
        "Bun hanya mendukung OS Linux tanpa support macOS",
        "Bun tidak mendukung modul CommonJS",
      ],
      en: [
        "Bun is written in Rust and ignores TypeScript",
        "Bun includes a built-in ultra-fast bundler, test runner, package manager and uses Zig/JavaScriptCore",
        "Bun only supports Linux without macOS support",
        "Bun does not support CommonJS modules",
      ],
    },
    answer: 1,
    explanation: {
      id: "Bun dibangun menggunakan bahasa Zig dan mesin JavaScriptCore Apple, menggabungkan runtime, package manager (bun install), bundler, dan test runner dalam satu biner yang sangat cepat.",
      en: "Bun is built with Zig and Apple's JavaScriptCore engine, bundling runtime, package manager, bundler, and test runner into a single high-performance binary.",
    },
  },
  {
    id: "q3",
    category: "ai",
    question: {
      id: "Dalam arsitektur Agentic AI, apa fungsi utama Model Context Protocol (MCP)?",
      en: "In Agentic AI architecture, what is the core role of the Model Context Protocol (MCP)?",
    },
    options: {
      id: [
        "Menghasilkan gambar AI secara cepat tanpa GPU",
        "Menyediakan standar terbuka untuk menghubungkan model LLM ke alat (tools), data, dan konteks aplikasi secara aman",
        "Menggantikan fungsi database relasional dengan memori vektor",
        "Mempercepat waktu pelatihan model dasar (Foundation Model)",
      ],
      en: [
        "Generating AI images quickly without GPUs",
        "Providing an open standard for connecting LLM models to external tools, data, and application contexts securely",
        "Replacing relational databases with vector memory",
        "Accelerating foundation model training times",
      ],
    },
    answer: 1,
    explanation: {
      id: "MCP (Model Context Protocol) yang diciptakan Anthropic adalah protokol terstandarisasi agar LLM dapat berinteraksi dengan alat eksternal, API, dan sumber data tanpa perlu menulis integrasi kustom berulang.",
      en: "MCP is an open standard created by Anthropic that enables AI agents and LLMs to interface securely with external tools, APIs, and data sources through a unified protocol.",
    },
  },
  {
    id: "q4",
    category: "backend",
    question: {
      id: "Mengapa Two-Phase Commit (2PC) dihindari pada arsitektur Microservices terdistribusi?",
      en: "Why is Two-Phase Commit (2PC) avoided in distributed Microservices architecture?",
    },
    options: {
      id: [
        "Karena 2PC tidak mendukung database SQL",
        "Karena 2PC melakukan penguncian (locking) terdistribusi yang menyebabkan latency tinggi dan kerentanan deadlock",
        "Karena 2PC hanya bisa digunakan pada jaringan 5G",
        "Karena 2PC membutuhkan memori RAM di atas 128GB",
      ],
      en: [
        "Because 2PC does not support SQL databases",
        "Because 2PC introduces blocking distributed locks, leading to high latency and deadlock risks",
        "Because 2PC only works over 5G networks",
        "Because 2PC requires over 128GB of RAM",
      ],
    },
    answer: 1,
    explanation: {
      id: "2PC mengunci baris data di beberapa database melalui jaringan (blocking protocol). Pada skala terdistribusi, ini menyebabkan bottleneck performa parah dan risiko deadlock. Industri beralih ke Saga Pattern.",
      en: "2PC holds distributed locks across network boundaries. Under high concurrency, this creates severe latency bottlenecks and deadlock vulnerabilities, which is why modern architectures prefer the Saga Pattern.",
    },
  },
  {
    id: "q5",
    category: "devops",
    question: {
      id: "Apa perbedaan algoritma enkripsi JWT RS256 vs HS256?",
      en: "What is the key difference between JWT RS256 and HS256 signing algorithms?",
    },
    options: {
      id: [
        "RS256 menggunakan Kunci Simetris tunggal, HS256 menggunakan Asimetris",
        "RS256 menggunakan Asimetris (Kunci Privat untuk sign, Kunci Publik untuk verifikasi), sedangkan HS256 menggunakan Kunci Rahasia Simetris",
        "RS256 hanya bisa dipakai di browser Firefox",
        "HS256 tidak memiliki batas kedaluwarsa token",
      ],
      en: [
        "RS256 uses a single Symmetric Key, HS256 uses Asymmetric",
        "RS256 uses Asymmetric keys (Private to sign, Public to verify), while HS256 uses a shared Symmetric secret",
        "RS256 can only be used in Firefox browsers",
        "HS256 tokens have no expiration limit",
      ],
    },
    answer: 1,
    explanation: {
      id: "RS256 memakai sepasang kunci (Public/Private key). Server autentikasi menyimpan Private Key untuk membuat token, sedangkan microservices lain cukup memverifikasi token memakai Public Key secara aman.",
      en: "RS256 uses an asymmetric key pair. The auth server holds the Private Key to sign tokens, while resource microservices verify tokens using only the Public Key without sharing secrets.",
    },
  },
  {
    id: "q6",
    category: "ai",
    question: {
      id: "Teknik RAG (Retrieval-Augmented Generation) pada LLM berfungsi untuk...",
      en: "The Retrieval-Augmented Generation (RAG) technique in LLMs is used to...",
    },
    options: {
      id: [
        "Mengurangi ukuran file biner LLM menjadi 1MB",
        "Menyuntikkan dokumen/fakta eksternal relevan ke dalam prompt agar jawaban AI akurat dan berbasis data terbaru",
        "Mengubah kode Python menjadi executable C++",
        "Menghapus kebutuhan prompt engineering secara total",
      ],
      en: [
        "Reduce the LLM binary size to 1MB",
        "Inject relevant external documents/facts into the prompt so AI responses are grounded and accurate",
        "Compile Python code into C++ executables",
        "Eliminate prompt engineering entirely",
      ],
    },
    answer: 1,
    explanation: {
      id: "RAG melakukan pencarian vektor (vector search) terhadap dokumen/database eksternal, kemudian menyisipkan potongan teks ter-retrive ke dalam konteks prompt LLM untuk mencegah halusinasi.",
      en: "RAG retrieves relevant passages from a vector database and inserts them into the LLM prompt context, grounding model answers in up-to-date, factual domain knowledge.",
    },
  },
  {
    id: "q7",
    category: "web",
    question: {
      id: "Apa manfaat utama atribut CSS `content-visibility: auto`?",
      en: "What is the primary benefit of the CSS property `content-visibility: auto`?",
    },
    options: {
      id: [
        "Mengubah warna teks otomatis sesuai mode gelap",
        "Meningkatkan performa rendering dengan mengabaikan kalkulasi layout & paint pada elemen di luar viewport sampai di-scroll",
        "Menyembunyikan elemen dari skrip web crawler",
        "Memaksa semua gambar di-download secara paralel",
      ],
      en: [
        "Automatically tweaking text color for dark mode",
        "Boosting rendering performance by skipping layout & paint for off-screen elements until scrolled into view",
        "Hiding elements from web crawler scripts",
        "Forcing all images to download in parallel",
      ],
    },
    answer: 1,
    explanation: {
      id: "Property CSS `content-visibility: auto` memungkinkan browser menunda rendering (layout & paint) elemen yang berada di luar layar sampai pengguna mendekati elemen tersebut saat di-scroll, menghemat CPU & RAM.",
      en: "CSS `content-visibility: auto` allows the browser to skip layout and rendering work for off-screen elements until they approach the viewport, significantly accelerating initial page rendering.",
    },
  },
  {
    id: "q8",
    category: "backend",
    question: {
      id: "Pola 'Transactional Outbox Pattern' digunakan untuk menyelesaikan masalah...",
      en: "The 'Transactional Outbox Pattern' is used to solve the problem of...",
    },
    options: {
      id: [
        "Email spam yang menumpuk di inbox user",
        "Gagalnya konsistensi antara simpan data ke Database dan kirim event ke Message Broker secara atomik",
        "Mempercepat query SELECT JOIN pada SQL",
        "Mengamankan koneksi HTTPS dengan SSL wildcard",
      ],
      en: [
        "Accumulated email spam in user inboxes",
        "Inconsistency when saving to a Database and publishing events to a Message Broker atomically",
        "Accelerating SELECT JOIN queries in SQL",
        "Securing HTTPS connections with wildcard SSL",
      ],
    },
    answer: 1,
    explanation: {
      id: "Outbox Pattern menyimpan event ke tabel `outbox` dalam transaksi database yang sama, lalu proses background meneruskannya ke Message Broker. Ini menjamin data terkirim tanpa dual-write hazard.",
      en: "The Outbox Pattern writes events to a dedicated database outbox table within the same ACID transaction, guaranteeing event publishing to message brokers without dual-write inconsistency.",
    },
  },
]
