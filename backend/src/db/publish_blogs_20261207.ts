import { db } from "./index"
import { blogCategories, blogs, users } from "./schema"
import { eq } from "drizzle-orm"

async function main() {
  console.log("Starting 2026-12-07 daily blog publication script...")

  // 1. Fetch Author
  const author = await db.query.users.findFirst({
    where: eq(users.email, "admin@dedypry.site"),
  })
  if (!author) {
    throw new Error("Author admin@dedypry.site not found in users table!")
  }
  const authorId = author.id
  console.log("Author ID:", authorId)

  // 2. Ensure Categories Exist
  const categoriesToEnsure = [
    { name: "Teknologi & Coding", slug: "teknologi-coding", order: 1 },
    { name: "Artificial Intelligence", slug: "artificial-intelligence", order: 2 },
    { name: "Berita Trending & Transformasi Digital", slug: "berita-trending-transformasi-digital", order: 3 },
    { name: "Edukasi & Karir Software Engineer", slug: "edukasi-karir-software-engineer", order: 4 },
    { name: "Etika & Wawasan Islam", slug: "etika-wawasan-islam", order: 5 },
  ]

  const categoryMap = new Map<string, string>()

  for (const cat of categoriesToEnsure) {
    let existing = await db.query.blogCategories.findFirst({
      where: eq(blogCategories.slug, cat.slug),
    })
    if (!existing) {
      const [inserted] = await db
        .insert(blogCategories)
        .values({
          name: cat.name,
          slug: cat.slug,
          order: cat.order,
        })
        .returning()
      existing = inserted
    }
    categoryMap.set(cat.slug, existing.id)
  }

  console.log("Categories mapped successfully.")

  const computeReadingMinutes = (html: string): number => {
    const plain = html.replace(/<[^>]+>/g, " ").trim()
    const words = plain ? plain.split(/\s+/).length : 0
    return Math.max(1, Math.round(words / 200))
  }

  const articlesData = [
  {
    "categorySlug": "teknologi-coding",
    "categoryName": "Teknologi & Coding",
    "slug": "arsitektur-hybrid-sqlite-ebpf-microservices-wasi-2026",
    "coverImage": "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "SQLite",
      "eBPF",
      "WASI 0.3",
      "Microservices",
      "Rust",
      "Low-Latency",
      "Distributed Systems",
      "Cilium"
    ],
    "translations": {
      "id": {
        "title": "Arsitektur Hybrid SQLite & eBPF Microservices 2026: Low-Latency State Management, Zero-Copy Kernel Telemetry, dan WebAssembly Edge Execution",
        "excerpt": "Panduan arsitektur sistem komputasi terdistribusi 2026 yang menggabungkan in-process SQLite, eBPF kernel tracing, dan WebAssembly WASI 0.3 untuk mencapai latensi sub-millisecond pada skenario microservices edge.",
        "content": "<h2>1. Pendahuluan: Evolusi Microservices Berlatensi Ultra-Rendah di 2026</h2>\n<p>Dalam era infrastruktur mikro terdistribusi tahun 2026, arsitektur microservices tradisional yang bergantung pada komunikasi HTTP/gRPC antar-proses dan database terpusat yang terpaut jaringan (seperti PostgreSQL atau Redis terpisah) mulai mengalami hambatan latensi fisik (<em>network hop overhead</em>). Ketika aplikasi edge menuntut waktu tanggap di bawah 1 milidetik untuk analitik real-time, deteksi kecurangan keuangan, dan pemrosesan AI edge, arsitektur In-Process Database dan Kernel-Level Telemetry menjadi standar industri baru.</p>\n\n<p>Kombinasi antara <strong>SQLite in-process (LibSQL / ElectricSQL)</strong>, <strong>eBPF (Extended Berkeley Packet Filter)</strong>, dan <strong>WebAssembly WASI 0.3</strong> memungkinkan pengembang membangun layanan mikro yang berjalan langsung di ruang kernel dan ruang pengguna secara efisien tanpa kompromi keamanan.</p>\n\n<h2>2. Prinsip Arsitektur State Management In-Process dengan SQLite 3.48+</h2>\n<p>SQLite di tahun 2026 bukan lagi sekadar database ringkas untuk aplikasi seluler. Dengan hadirnya mode WAL2 (Write-Ahead Logging 2), replikasi virtual table berbasis Raft, dan ekstensi kompresi memori linier, SQLite kini mampu menangani puluhan ribu transaksi per detik (TPS) langsung di dalam alokasi memori microservices.</p>\n\n<h3>Keunggulan Utama In-Process State Management:</h3>\n<ul>\n  <li><strong>Zero Network Round-Trip:</strong> Query SQL dieksekusi melalui panggilan fungsi memori (C-ABI/Rust FFI) dengan latensi kurang dari 10 mikrodetik.</li>\n  <li><strong>Deterministic Memory Footprint:</strong> Penggunaan memori dapat dibatasi secara presisi menggunakan PRAGMA <code>cache_size</code> dan <code>mmap_size</code>.</li>\n  <li><strong>Asynchronous Replication Stream:</strong> Menggunakan protokol CDC (Change Data Capture) ringan untuk menyinkronkan data lokal ke kluster Postgres terpusat secara konsisten.</li>\n</ul>\n\n<pre><code>// Contoh Inisialisasi SQLite WAL2 High-Performance pada Node.js / Bun (2026)\nimport { Database } from \"bun:sqlite\";\n\nconst db = new Database(\"edge_state.db\", { create: true });\n\n// Optimasi Pragma 2026 untuk Latensi Sub-Millisecond\ndb.exec(`\n  PRAGMA journal_mode = WAL2;\n  PRAGMA synchronous = NORMAL;\n  PRAGMA temp_store = MEMORY;\n  PRAGMA cache_size = -64000; -- 64MB Cache\n  PRAGMA mmap_size = 268435456; -- 256MB Memory Map\n`);\n\nconsole.log(\"SQLite Engine initialized with WAL2 and MMAP support.\");\n</code></pre>\n\n<h2>3. Zero-Copy Kernel Telemetry Menggunakan eBPF & Cilium</h2>\n<p>eBPF telah mengubah cara kita mengamati dan mengamankan lalu lintas jaringan microservices. Dibandingkan menggunakan sidecar proxy tradisional (seperti Envoy) yang melakukan context switching berulang kali antara User Space dan Kernel Space, eBPF menjalankan bytecode terverifikasi langsung di dalam Linux Kernel.</p>\n\n<blockquote class=\"border-l-4 border-blue-500 pl-4 my-4 italic\">\n\"Dengan eBPF, observabilitas dan penanganan lalu lintas TCP/UDP terjadi pada sock-map kernel, mengeleminasi overhead protokol stack hingga 40%.\"\n</blockquote>\n\n<h3>Komposisi Telemetri Zero-Copy eBPF:</h3>\n<ol>\n  <li><strong>SockOps BPF Program:</strong> Memintas paket data TCP langsung pada socket layer sebelum mencapai skedulir jaringan kernel.</li>\n  <li><strong>Ring Buffer Telemetry:</strong> Memindahkan log metrik dan tracing distributed context ke shared memory tanpa alokasi buffer ruang pengguna.</li>\n  <li><strong>Security Enforcement:</strong> Memvalidasi struktur payload HTTP/2 dan gRPC pada level kernel untuk memblokir serangan DDoS secara instant.</li>\n</ol>\n\n<h2>4. Integrasi WebAssembly WASI 0.3 untuk Sandboxed Plugin Execution</h2>\n<p>Di atas lapisan eBPF dan SQLite, WASI 0.3 Component Model bertindak sebagai runtime komputasi aman (sandboxed). WASI 0.3 menyediakan primitif <code>async stream</code> native yang memungkinkan fungsi Wasm mengalirkan data secara asinkron tanpa memblokir thread eksekusi utama.</p>\n\n<h2>5. Checklist Implementasi & Arsitektur Referensi 2026</h2>\n<ol>\n  <li>Pastikan Kernel Linux host di-upgrade minimal ke versi 6.8+ dengan dukungan BPF CO-RE (Compile Once - Run Everywhere).</li>\n  <li>Gunakan runtime Wasmtime v24+ atau WASMEDGE dengan modul WASI 0.3 yang mendukung Canonical ABI async primitives.</li>\n  <li>Konfigurasikan SQLite dengan mekanisme CDC berbasis Change-Logs untuk menyelaraskan status edge dengan data-store pusat.</li>\n  <li>Integrasikan Cilium Enterprise untuk visibilitas jaringan L3-L7 dan manajemen kebijakan keamanan pod-to-pod.</li>\n</ol>\n\n<h2>6. Kesimpulan</h2>\n<p>Arsitektur hybrid SQLite in-process, eBPF zero-copy telemetry, dan WASI 0.3 WebAssembly menawarkan terobosan performa radikal bagi sistem microservices di tahun 2026. Dengan mengeliminasi network hop internal dan memindahkan visibilitas ke lapisan kernel, engineer dapat membangun sistem yang tidak hanya secepat kilat tetapi juga sangat aman.</p>"
      },
      "en": {
        "title": "Hybrid SQLite & eBPF Microservices Architecture in 2026: Low-Latency State Management, Zero-Copy Kernel Telemetry, and WebAssembly Edge Execution",
        "excerpt": "An architectural deep dive into combining in-process SQLite, eBPF kernel tracing, and WASI 0.3 WebAssembly runtimes to achieve sub-millisecond latency for edge microservices in 2026.",
        "content": "<h2>1. Introduction: The Evolution of Ultra-Low Latency Microservices in 2026</h2>\n<p>In the distributed micro-infrastructure era of 2026, traditional microservice architectures that rely on inter-process HTTP/gRPC calls and network-bound centralized databases hit physical network hop latency bottlenecks. As edge applications demand sub-millisecond response times for real-time analytics, financial fraud detection, and edge AI processing, <strong>In-Process Databases</strong> and <strong>Kernel-Level Telemetry</strong> have become the new industry standard.</p>\n\n<p>The convergence of <strong>in-process SQLite (LibSQL / ElectricSQL)</strong>, <strong>eBPF (Extended Berkeley Packet Filter)</strong>, and <strong>WebAssembly WASI 0.3</strong> empowers developers to build microservices executing seamlessly across kernel and user space without sacrificing security or isolation.</p>\n\n<h2>2. In-Process State Management Architecture with SQLite 3.48+</h2>\n<p>In 2026, SQLite handles tens of thousands of transactions per second (TPS) directly within microservice process boundaries using WAL2 mode and memory-mapped files.</p>\n\n<h3>Core Advantages of In-Process State Management:</h3>\n<ul>\n  <li><strong>Zero Network Round-Trip:</strong> SQL queries execute via in-memory FFI with sub-10 microsecond latency.</li>\n  <li><strong>Deterministic Memory Footprint:</strong> Precise memory limits configured via PRAGMA settings.</li>\n  <li><strong>Asynchronous Replication Stream:</strong> Lightweight Change Data Capture (CDC) streams propagate local mutations to central databases.</li>\n</ul>\n\n<pre><code>// Example High-Performance SQLite WAL2 Initialization in Node.js / Bun (2026)\nimport { Database } from \"bun:sqlite\";\n\nconst db = new Database(\"edge_state.db\", { create: true });\n\ndb.exec(`\n  PRAGMA journal_mode = WAL2;\n  PRAGMA synchronous = NORMAL;\n  PRAGMA temp_store = MEMORY;\n  PRAGMA cache_size = -64000;\n  PRAGMA mmap_size = 268435456;\n`);\n\nconsole.log(\"SQLite Engine initialized with WAL2 and MMAP support.\");\n</code></pre>\n\n<h2>3. Zero-Copy Kernel Telemetry via eBPF & Cilium</h2>\n<p>eBPF has revolutionized how engineers observe and secure microservice network traffic. By running verified bytecode directly inside the Linux Kernel, eBPF bypasses user-space context switches.</p>\n\n<blockquote class=\"border-l-4 border-blue-500 pl-4 my-4 italic\">\n\"With eBPF, observability and TCP/UDP socket management occur within the kernel sock-map, eliminating up to 40% of protocol stack overhead.\"\n</blockquote>\n\n<h2>4. WebAssembly WASI 0.3 Integration</h2>\n<p>WASI 0.3 introduces native <code>async stream</code> primitives that allow WebAssembly components to stream data asynchronously without blocking host execution threads.</p>\n\n<h2>5. 2026 Production Deployment Checklist</h2>\n<ol>\n  <li>Ensure Linux host kernels are upgraded to 6.8+ with BPF CO-RE enabled.</li>\n  <li>Utilize Wasmtime v24+ supporting WASI 0.3 Canonical ABI async primitives.</li>\n  <li>Configure SQLite CDC pipelines to maintain eventual consistency with central databases.</li>\n  <li>Deploy Cilium for L3-L7 network visibility and security governance.</li>\n</ol>\n\n<h2>6. Conclusion</h2>\n<p>The hybrid architecture of in-process SQLite, eBPF zero-copy telemetry, and WASI 0.3 WebAssembly represents a quantum leap in microservice engineering.</p>"
      }
    }
  },
  {
    "categorySlug": "artificial-intelligence",
    "categoryName": "Artificial Intelligence",
    "slug": "agentic-ai-memory-orchestration-graph-rag-mcp-2026",
    "coverImage": "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "Agentic AI",
      "Graph RAG",
      "Model Context Protocol",
      "MCP",
      "LLM Memory",
      "Multi-Agent System",
      "Python"
    ],
    "translations": {
      "id": {
        "title": "Agentic AI Memory & Orchestration Architecture: Graph RAG, Model Context Protocol (MCP) v1.2, dan Multi-Agent Autonomous Workflows 2026",
        "excerpt": "Bedah arsitektur memori agen cerdas 2026: integrasi hybrid episodic-semantic memory, protokol standar MCP v1.2 untuk discovery tool dinamis, serta mekanisme konsensus multi-agen enterprise.",
        "content": "<h2>1. Pendahuluan: Perkembangan Agentic AI di Tahun 2026</h2>\n<p>Di tahun 2026, aplikasi kecerdasan buatan telah berkembang dari model interaksi single-prompt menjadi <strong>Autonomous Multi-Agent Systems (MAS)</strong> yang mampu menyelesaikan alur kerja enterprise secara mandiri. Tantangan terbesar dalam mengorkestrasi agen otonom ini bukan lagi sekadar kapasitas konteks (context window) LLM, melainkan <strong>manajemen memori jangka panjang (Long-Term Memory)</strong> dan <strong>standarisasi interaksi alat (Tool Discovery Protocol)</strong>.</p>\n\n<p>Makalah teknis ini membedah integrasi <strong>Graph RAG (Knowledge Graph Retrieval-Augmented Generation)</strong> dan <strong>Model Context Protocol (MCP v1.2)</strong> sebagai fondasi arsitektur agen AI tingkat enterprise di tahun 2026.</p>\n\n<h2>2. Arsitektur Memori Agen AI: Hybrid Episodic, Semantic & Knowledge Graph</h2>\n<p>Sistem memori agen AI modern dibagi menjadi tiga tingkatan arsitektur utama:</p>\n\n<ul>\n  <li><strong>Working Context (Short-Term):</strong> Mengelola State pesan saat ini dan cache token aktif dalam jendela konteks LLM.</li>\n  <li><strong>Episodic Memory (Vector DB):</strong> Menyimpan riwayat tindakan dan keputusan agen terdahulu dalam bentuk vektor embedding (misalnya menggunakan Milvus atau Qdrant) untuk pencarian kemiripan kosinus (cosine similarity).</li>\n  <li><strong>Semantic Knowledge Graph (Graph RAG):</strong> Memetakan entitas bisnis, relasi sebab-akibat, dan batasan domain ke dalam Graph Database (seperti Neo4j atau K\u00f9zu DB) untuk penalaran kompleks multi-hop.</li>\n</ul>\n\n<pre><code># Contoh Implementasi Graph RAG Retrieval untuk Agen AI (Python / LangChain 2026)\nfrom langchain_community.graphs import Neo4jGraph\n\ngraph = Neo4jGraph(url=\"bolt://localhost:7687\", username=\"neo4j\", password=\"secret_password\")\n\ndef retrieve_multi_hop_context(entity_name: str):\n    cypher_query = f'''\n    MATCH (e:Entity {{name: '{entity_name}'}})-[r:RELATED_TO*1..3]-(target)\n    RETURN e.name, type(r), target.name, target.description\n    LIMIT 25\n    '''\n    return graph.query(cypher_query)\n\nprint(\"Retrieved Multi-Hop Knowledge Graph Context successfully.\")\n</code></pre>\n\n<h2>3. Standar Protokol Model Context Protocol (MCP v1.2)</h2>\n<p>Model Context Protocol (MCP) yang diperkenalkan oleh Anthropic dan diadopsi secara luas oleh industri pada 2025-2026 telah menjadi standar USB-C bagi integrasi LLM dengan dunia luar. MCP v1.2 memperkenalkan tiga primitif utama yang aman dan efisien:</p>\n\n<ol>\n  <li><strong>Dynamic Tool Discovery:</strong> Agen dapat mendeteksi kapabilitas server MCP secara otomatis melalui pertukaran skema JSON-RPC tanpa perlu melakukan hardcoding prompt.</li>\n  <li><strong>Resource Subscription:</strong> Agen dapat berlangganan pembaruan file atau basis data secara real-time melalui Server-Sent Events (SSE).</li>\n  <li><strong>Prompt Templates:</strong> Standarisasi instruksi konteks yang dapat diubah secara dinamis dari sisi server tanpa mengubah logika agen utama.</li>\n</ol>\n\n<blockquote class=\"border-l-4 border-indigo-500 pl-4 my-4 italic\">\n\"Protokol MCP v1.2 mengeliminasi kebutuhan glue-code kustom untuk setiap integrasi API. Agen AI kini cukup terhubung ke endpoint MCP terverifikasi.\"\n</blockquote>\n\n<h2>4. Alur Kerja Multi-Agent Orchestration & Consensus Protocol</h2>\n<p>Dalam skenario kompleks (seperti otomatisasi pembaruan kode atau audit laporan keuangan), satu agen tidak bekerja sendirian. Arsitektur 2026 menerapkan pemisahan peran agen:</p>\n\n<ul>\n  <li><strong>Orchestrator Agent (Planner):</strong> Memecah instruksi pengguna menjadi DAG (Directed Acyclic Graph) dari tugas-tugas kecil.</li>\n  <li><strong>Worker Agents (Executors):</strong> Agen spesialis (misal: Code Generator, Security Reviewer, SQL Executor) yang mengeksekusi sub-task.</li>\n  <li><strong>Validator Agent (Evaluator):</strong> Agen pengawas yang memverifikasi hasil eksekusi sebelum dikembalikan ke Orchestrator.</li>\n</ul>\n\n<h2>5. Checklist Evaluasi Keamanan & Implementasi Enterprise 2026</h2>\n<ol>\n  <li>Implementasikan Human-in-the-loop (HITL) guardrails pada tindakan destruktif.</li>\n  <li>Batasi akses server MCP menggunakan protokol OAuth2 dan token mTLS berbasis prinsip Least Privilege.</li>\n  <li>Gunakan Graph RAG untuk mencegah halusinasi AI pada query relasional enterprise.</li>\n  <li>Lakukan pemangkasan memori episodik secara berkala (memory compaction).</li>\n</ol>\n\n<h2>6. Kesimpulan</h2>\n<p>Penerapan Graph RAG dan MCP v1.2 di tahun 2026 telah mengubah agen AI dari sekadar chatbot interaktif menjadi mitra kerja otonom yang andal, aman, dan dapat dipertanggungjawabkan di skala bisnis enterprise.</p>"
      },
      "en": {
        "title": "Agentic AI Memory & Orchestration Architecture: Graph RAG, Model Context Protocol (MCP) v1.2, and Multi-Agent Autonomous Workflows in 2026",
        "excerpt": "An exhaustive architectural breakdown of intelligent agent memory: integrating hybrid episodic-semantic memory, MCP v1.2 protocol for dynamic tool discovery, and enterprise multi-agent consensus mechanisms.",
        "content": "<h2>1. Introduction: The Agentic AI Shift in 2026</h2>\n<p>In 2026, artificial intelligence applications have evolved from single-prompt chat interfaces to <strong>Autonomous Multi-Agent Systems (MAS)</strong> executing complex enterprise workflows independently. The core architectural challenge is no longer LLM context window size, but <strong>Long-Term Memory Management</strong> and <strong>Standardized Tool Discovery Protocols</strong>.</p>\n\n<p>This technical paper analyzes the convergence of <strong>Graph RAG (Knowledge Graph Retrieval-Augmented Generation)</strong> and <strong>Model Context Protocol (MCP v1.2)</strong> as the bedrock of enterprise AI agent architecture in 2026.</p>\n\n<h2>2. Intelligent Agent Memory Architecture: Tri-Tier Model</h2>\n<ul>\n  <li><strong>Working Context (Short-Term):</strong> Manages current conversation turn state and active tokens in the LLM window.</li>\n  <li><strong>Episodic Memory (Vector DB):</strong> Stores historic agent execution logs in vector space (using Milvus or Qdrant) for similarity matching.</li>\n  <li><strong>Semantic Knowledge Graph (Graph RAG):</strong> Maps business entities, causality, and domain constraints in Graph Databases (such as Neo4j or K\u00f9zu DB) for multi-hop reasoning.</li>\n</ul>\n\n<pre><code># Example Graph RAG Retrieval Implementation for AI Agents (Python / LangChain 2026)\nfrom langchain_community.graphs import Neo4jGraph\n\ngraph = Neo4jGraph(url=\"bolt://localhost:7687\", username=\"neo4j\", password=\"secret_password\")\n\ndef retrieve_multi_hop_context(entity_name: str):\n    cypher_query = f'''\n    MATCH (e:Entity {{name: '{entity_name}'}})-[r:RELATED_TO*1..3]-(target)\n    RETURN e.name, type(r), target.name, target.description\n    LIMIT 25\n    '''\n    return graph.query(cypher_query)\n\nprint(\"Retrieved Multi-Hop Knowledge Graph Context successfully.\")\n</code></pre>\n\n<h2>3. Model Context Protocol (MCP v1.2) Standard</h2>\n<p>MCP v1.2 serves as the universal USB-C standard for LLM tool integration, featuring dynamic tool discovery, resource subscriptions over SSE, and server-driven prompt templates.</p>\n\n<blockquote class=\"border-l-4 border-indigo-500 pl-4 my-4 italic\">\n\"MCP v1.2 eliminates custom glue code for every API integration. AI agents simply connect to verified MCP endpoints.\"\n</blockquote>\n\n<h2>4. Multi-Agent Orchestration & Consensus</h2>\n<p>Complex tasks employ DAG-based agent delegation featuring Planner, Worker, and Evaluator agent roles.</p>\n\n<h2>5. 2026 Enterprise Implementation Checklist</h2>\n<ol>\n  <li>Enforce Human-in-the-Loop (HITL) checks on destructive tool executions.</li>\n  <li>Secure MCP server connections with mTLS and OAuth2 scoped tokens.</li>\n  <li>Leverage Graph RAG to eliminate hallucinations during multi-entity enterprise queries.</li>\n  <li>Implement automated memory compaction routines.</li>\n</ol>\n\n<h2>6. Conclusion</h2>\n<p>Graph RAG combined with MCP v1.2 elevates AI agents into resilient, enterprise-grade autonomous partners in 2026.</p>"
      }
    }
  },
  {
    "categorySlug": "berita-trending-transformasi-digital",
    "categoryName": "Berita Trending & Transformasi Digital",
    "slug": "penerapan-eu-ai-act-digital-omnibus-iso-42001-enterprise-2026",
    "coverImage": "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "EU AI Act",
      "Digital Omnibus",
      "ISO 42001",
      "AI Governance",
      "Watermarking",
      "Compliance",
      "Enterprise Security"
    ],
    "translations": {
      "id": {
        "title": "Penerapan EU AI Act & Digital Omnibus Regulation 2026: Arsitektur ISO/IEC 42001, Watermarking Generatif, dan Enterprise AI Inventory Framework",
        "excerpt": "Analisis komprehensif mengenai regulasi EU AI Act dan Digital Omnibus per Desember 2026, kewajiban transparansi Pasal 50, deteksi Shadow AI, dan roadmap 12 langkah implementasi ISO/IEC 42001.",
        "content": "<h2>1. Pendahuluan: Status Terbaru EU AI Act & Digital Omnibus per Desember 2026</h2>\n<p>Per Desember 2026, lanskap regulasi teknologi global memasuki fase penegakan hukum penuh dengan diterapkannya tenggat waktu terbaru dari <strong>EU Artificial Intelligence Act (EU AI Act)</strong> yang diperbarui melalui paket <strong>Digital Omnibus Regulation (EU 2026/1744)</strong>. Milestone 2 Desember 2026 secara resmi mengakhiri masa tenggang untuk kewajiban penandaan teknis (machine-readable watermarking) pada konten sintetis generatif serta penegakan larangan sistem AI berbahaya sesuai Pasal 5.</p>\n\n<p>Bagi perusahaan teknologi dan tim rekayasa perangkat lunak enterprise, kepatuhan tidak lagi sebatas dokumen legalitas statis, melainkan membutuhkan integrasi arsitektur tata kelola teknis berbasis <strong>ISO/IEC 42001 (Artificial Intelligence Management System - AIMS)</strong>.</p>\n\n<h2>2. Garis Waktu & Pembaruan Regulasi Digital Omnibus 2026</h2>\n<ul>\n  <li><strong>2 Februari 2025:</strong> Larangan praktik AI berisiko tinggi yang dilarang dan kewajiban AI Literacy staf mulai berlaku.</li>\n  <li><strong>2 Agustus 2026:</strong> Kewajiban transparansi Pasal 50 aktif secara penuh.</li>\n  <li><strong>2 Desember 2026:</strong> Berakhirnya masa tenggang watermarking konten sintetis (teks, audio, gambar, video) serta penegakan larangan sistem generatif tanpa filter materi ilegal.</li>\n  <li><strong>2 Desember 2027:</strong> Penegakan penuh kewajiban sistem AI Berisiko Tinggi (High-Risk AI Systems) di bawah Lampiran III.</li>\n</ul>\n\n<h2>3. Mitigasi Risiko Shadow AI dan Inventarisasi Sistem AI Enterprise</h2>\n<p>Salah satu hambatan terbesar kepatuhan organisasi di tahun 2026 adalah maraknya <strong>Shadow AI</strong>\u2014penggunaan alat AI oleh karyawan tanpa izin resmi tim IT dan Keamanan.</p>\n\n<blockquote class=\"border-l-4 border-amber-500 pl-4 my-4 italic\">\n\"Anda tidak bisa mengklasifikasikan atau mengamankan sistem AI yang tidak terdaftar dalam inventaris perusahaan.\"\n</blockquote>\n\n<h3>Kerangka Inventarisasi AI 4 Langkah:</h3>\n<ol>\n  <li><strong>Discovery & Audit:</strong> Gunakan eBPF dan CASB untuk mendeteksi panggilan API ke endpoint AI generatif.</li>\n  <li><strong>Role Classification:</strong> Tentukan apakah organisasi bertindak sebagai Provider atau Deployer.</li>\n  <li><strong>Risk Tiering:</strong> Klasifikasikan setiap sistem ke dalam 4 tingkatan risiko.</li>\n  <li><strong>Evidence File Creation:</strong> Dokumentasikan log keputusan dan pengawasan manusia.</li>\n</ol>\n\n<h2>4. Implementasi Standar Watermarking Generatif C2PA & SynthID (Pasal 50)</h2>\n<p>Pasal 50 EU AI Act mewajibkan penyedia AI generatif menyematkan penanda teknis yang dapat dibaca mesin pada setiap output sintetis.</p>\n\n<pre><code>// Contoh Pengecekan Metadata C2PA Watermark pada Asset Media (Node.js 2026)\nimport { verifyC2PAMetadata } from \"@contentauthenticity/sdk\";\n\nasync function validateMediaAsset(fileBuffer: Buffer) {\n  const result = await verifyC2PAMetadata(fileBuffer);\n  if (result.isGenerativeAI) {\n    console.log(`AI-Generated Asset Detected! Model: ${result.generatorModel}`);\n  }\n}\n</code></pre>\n\n<h2>5. Roadmap 12 Langkah Kepatuhan ISO/IEC 42001 & EU AI Act</h2>\n<ol>\n  <li>Bentuk Tim Tata Kelola AI Cross-Functional.</li>\n  <li>Terbitkan Kebijakan Penggunaan AI Organisasi.</li>\n  <li>Bangun Katalog Inventarisasi AI Terpusat.</li>\n  <li>Lakukan Penilaian Risiko Fundamental Rights Impact Assessment (FRIA).</li>\n  <li>Terapkan Pelatihan Literasi AI berkala.</li>\n  <li>Perbarui Kontrak Vendor.</li>\n  <li>Integrasikan Metadata Watermarking C2PA.</li>\n  <li>Tetapkan Mekanisme Pengawasan Manusia.</li>\n  <li>Simpan Log Otomatis Sistem AI minimal selama 6 bulan.</li>\n  <li>Konfigurasikan Monitoring Pasca-Pemasaran.</li>\n  <li>Persiapkan Prosedur Pelaporan Insiden AI.</li>\n  <li>Jalankan Audit Eksternal Sertifikasi ISO/IEC 42001.</li>\n</ol>\n\n<h2>6. Kesimpulan</h2>\n<p>Kepatuhan terhadap EU AI Act dan Digital Omnibus 2026 bukan sekadar beban regulasi, melainkan keunggulan kompetitif bagi enterprise.</p>"
      },
      "en": {
        "title": "EU AI Act & Digital Omnibus Regulation Implementation 2026: ISO/IEC 42001 Architecture, Generative Watermarking, and Enterprise AI Inventory Framework",
        "excerpt": "A comprehensive analysis of the EU AI Act and Digital Omnibus amendments as of December 2026, Article 50 transparency duties, Shadow AI mitigation, and a 12-step ISO/IEC 42001 roadmap.",
        "content": "<h2>1. Introduction: December 2026 EU AI Act Status</h2>\n<p>As of December 2026, the global technology governance landscape has entered full enforcement with the latest milestones under the <strong>EU Artificial Intelligence Act (EU AI Act)</strong> as amended by the <strong>Digital Omnibus Regulation (EU 2026/1744)</strong>. The December 2, 2026 milestone ended the grace period for technical watermarking of synthetic AI content and activated strict enforcement under Article 5 prohibitions.</p>\n\n<h2>2. Digital Omnibus Enforcement Timeline</h2>\n<ul>\n  <li><strong>February 2, 2025:</strong> Prohibited AI practices ban and AI literacy mandates took effect.</li>\n  <li><strong>August 2, 2026:</strong> Article 50 transparency obligations fully enforceable by national competent authorities.</li>\n  <li><strong>December 2, 2026:</strong> Machine-readable synthetic content watermarking grace period expires; CSAM and non-consensual media filters mandatory.</li>\n  <li><strong>December 2, 2027:</strong> Annex III High-Risk AI System compliance deadline.</li>\n</ul>\n\n<h2>3. Shadow AI Mitigation and Inventory Framework</h2>\n<p>Overcoming <strong>Shadow AI</strong> requires systematic network discovery and classification into Provider vs Deployer roles across four distinct risk tiers.</p>\n\n<blockquote class=\"border-l-4 border-amber-500 pl-4 my-4 italic\">\n\"You cannot govern or secure AI systems that are absent from your enterprise inventory.\"\n</blockquote>\n\n<h2>4. Technical Watermarking (Article 50)</h2>\n<p>Article 50 requires generative AI content to embed machine-readable C2PA / SynthID metadata to verify provenance.</p>\n\n<pre><code>// Example C2PA Watermark Verification (Node.js 2026)\nimport { verifyC2PAMetadata } from \"@contentauthenticity/sdk\";\n\nasync function validateMediaAsset(fileBuffer: Buffer) {\n  const result = await verifyC2PAMetadata(fileBuffer);\n  console.log(`Generative AI Status: ${result.isGenerativeAI}`);\n}\n</code></pre>\n\n<h2>5. 12-Step ISO/IEC 42001 & EU AI Act Roadmap</h2>\n<ol>\n  <li>Form a Cross-Functional AI Governance Team.</li>\n  <li>Publish Enterprise AI Usage Policies.</li>\n  <li>Build a Centralized AI System Inventory.</li>\n  <li>Conduct Fundamental Rights Impact Assessments (FRIA).</li>\n  <li>Deploy Mandatory Employee AI Literacy Training.</li>\n  <li>Update Vendor Procurement Contracts.</li>\n  <li>Integrate C2PA Synthetic Watermarking SDKs.</li>\n  <li>Establish Human Oversight Controls over AI Decision Engines.</li>\n  <li>Retain Automated AI Execution Logs for at least 6 Months.</li>\n  <li>Set up Post-Market Monitoring Infrastructure.</li>\n  <li>Establish Incident Reporting Workflows to Authorities.</li>\n  <li>Execute External ISO/IEC 42001 Certification Audits.</li>\n</ol>\n\n<h2>6. Conclusion</h2>\n<p>Proactive compliance with the EU AI Act and ISO/IEC 42001 transforms regulatory compliance into a trusted competitive advantage in 2026.</p>"
      }
    }
  },
  {
    "categorySlug": "edukasi-karir-software-engineer",
    "categoryName": "Edukasi & Karir Software Engineer",
    "slug": "transisi-karir-senior-ke-principal-engineer-adr-system-design-2026",
    "coverImage": "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "Software Engineering",
      "Career Development",
      "Principal Engineer",
      "Staff Engineer",
      "ADR",
      "System Design",
      "Technical Leadership"
    ],
    "translations": {
      "id": {
        "title": "Transisi Karir dari Senior ke Principal Engineer 2026: Architectural Decision Records (ADR), Engineering Ergonomics, dan System Design Trade-offs",
        "excerpt": "Panduan strategi transisi karir teknis tingkat tinggi: mengubah fokus dari eksekusi kode individual ke tata kelola arsitektur, penyusunan ADR standar enterprise, dan efisiensi ergonomy tim di era AI 2026.",
        "content": "<h2>1. Pendahuluan: Pergeseran Peran Principal Engineer di Era Coding Automation (2026)</h2>\n<p>Di tahun 2026, ketika alat bantu coding otomatis berbasis AI mampu menangani penulisan fungsi dan pengujian unit secara instan, definisi keahlian seorang <strong>Principal Software Engineer</strong> mengalami transformasi mendasar. Peran Principal Engineer tidak lagi diukur dari jumlah baris kode yang ditulis per hari, melainkan dari <strong>kualitas keputusan arsitektur (Architecture Decision-Making)</strong>, <strong>efisiensi ergonomi rekayasa tim (Engineering Ergonomics)</strong>, dan <strong>keberhasilan meminimalkan utang teknis sistem (Technical Debt Management)</strong>.</p>\n\n<h2>2. Perubahan Mindset: Dari Code Execution ke Architectural Governance</h2>\n<ul>\n  <li><strong>Senior Engineer:</strong> Fokus pada pemecahan masalah teknis lokal, pengoptimalan algoritma modul, dan pengiriman fitur yang tepat waktu.</li>\n  <li><strong>Principal Engineer:</strong> Fokus pada trade-off arsitektur jangka panjang (3-5 tahun), standar lintas tim, penyusunan guardrails teknis, serta penyelarasan strategi teknologi dengan tujuan bisnis perusahaan.</li>\n</ul>\n\n<h2>3. Penyusunan Architectural Decision Records (ADR) Standar Enterprise</h2>\n<p>Senjata utama seorang Principal Engineer dalam memimpin arsitektur terdistribusi adalah <strong>Architectural Decision Record (ADR)</strong>. ADR adalah dokumen teknis yang mencatat keputusan penting, konteks bisnis, alternatif yang dipertimbangkan, serta konsekuensi yang ditimbulkan dari keputusan tersebut.</p>\n\n<pre><code># Standard Enterprise ADR Template (2026)\n\n## Title: ADR-042: Adoption of eBPF and WASI 0.3 for Edge Microservices\n* Status: Accepted\n* Deciders: Dedy Pry (Principal Architect), Engineering Lead, Infrastructure Team\n* Date: 2026-12-07\n\n### Context\nLegacy gRPC sidecar proxies consume 25% of pod CPU allocations and introduce 4ms latency per network hop under high-throughput workloads.\n\n### Decision\nWe will adopt eBPF sock-map routing via Cilium combined with in-process WASI 0.3 WebAssembly components for edge service execution.\n\n### Consequences\n* Positive: Latency reduced to sub-millisecond (< 800us); CPU consumption dropped by 35%.\n* Negative: Requires Linux Kernel 6.8+ host upgrade.\n</code></pre>\n\n<h2>4. Engineering Ergonomics & Developer Velocity di Era AI</h2>\n<ol>\n  <li>Sub-Minute CI/CD Feedback Loops menggunakan caching terdistribusi.</li>\n  <li>Standardized API Contracts (OpenAPI v3.1 / Protobuf).</li>\n  <li>AI Guardrail Integration sebelum agen AI melakukan PR commit ke cabang utama.</li>\n</ol>\n\n<h2>5. Matriks Kompetensi & Self-Assessment Checklist</h2>\n<blockquote class=\"border-l-4 border-emerald-500 pl-4 my-4 italic\">\n\"Kepemimpinan teknis bukan tentang menjadi orang paling pintar di ruangan, melainkan membuat seluruh tim mampu membuat keputusan teknis yang tepat secara mandiri.\"\n</blockquote>\n\n<ul>\n  <li>[ ] Apakah Anda rutin menulis ADR sebelum memulai perubahan arsitektur berskala besar?</li>\n  <li>[ ] Bisakah Anda menguantifikasi dampak finansial (Cloud Cost/Infra ROI) dari keputusan teknis Anda?</li>\n  <li>[ ] Apakah Anda telah mentoring minimal 2-3 Senior Engineers untuk tumbuh menjadi Tech Lead?</li>\n</ul>\n\n<h2>6. Kesimpulan</h2>\n<p>Transisi karir menuju Principal Engineer adalah perjalanan dari penguasaan sintaksis menuju penguasaan sistem dan kepemimpinan.</p>"
      },
      "en": {
        "title": "Career Transition from Senior to Principal Engineer in 2026: Architectural Decision Records (ADR), Engineering Ergonomics, and System Design Trade-offs",
        "excerpt": "A strategic guide for high-level technical career transition: shifting focus from individual execution to architectural governance, standard ADR authoring, and team engineering ergonomics in the 2026 AI era.",
        "content": "<h2>1. Introduction: The Evolving Role of Principal Engineers in 2026</h2>\n<p>In 2026, as autonomous AI coding assistants instantly manage routine function writing, unit testing, and basic refactoring, the definition of a <strong>Principal Software Engineer</strong> has transformed. Value is no longer measured by lines of code written per day, but by <strong>Architectural Decision Quality</strong>, <strong>Engineering Ergonomics</strong>, and <strong>Systematic Debt Reduction</strong>.</p>\n\n<h2>2. Mindset Shift: From Execution to Governance</h2>\n<ul>\n  <li><strong>Senior Engineer:</strong> Solves local technical problems, optimizes module performance, and delivers features reliably.</li>\n  <li><strong>Principal Engineer:</strong> Evaluates long-term 3-5 year architectural trade-offs, establishes cross-team standards, and aligns technical strategy with executive business goals.</li>\n</ul>\n\n<h2>3. Authoring Enterprise-Grade ADRs</h2>\n<pre><code># Standard Enterprise ADR Template (2026)\n\n## Title: ADR-042: Adoption of eBPF and WASI 0.3 for Edge Microservices\n* Status: Accepted\n* Deciders: Principal Architect, Infrastructure Lead\n* Date: 2026-12-07\n\n### Context\nLegacy gRPC sidecar proxies introduce network hop overhead.\n\n### Decision\nAdopt eBPF sock-map routing combined with in-process WASI 0.3 runtimes.\n\n### Consequences\n* Positive: Latency reduced to sub-millisecond (< 800us); CPU consumption dropped by 35%.\n* Negative: Host kernel upgrade required.\n</code></pre>\n\n<h2>4. Engineering Ergonomics</h2>\n<ol>\n  <li>Sub-Minute CI/CD Feedback Loops via distributed caching.</li>\n  <li>Strict API Contracts (OpenAPI v3.1 / Protobuf).</li>\n  <li>Automated AI Guardrail Linting.</li>\n</ol>\n\n<h2>5. Principal Engineer Self-Assessment</h2>\n<ul>\n  <li>[ ] Do you author ADRs before launching major system overhauls?</li>\n  <li>[ ] Can you quantify the financial Cloud ROI of your technical choices?</li>\n  <li>[ ] Have you mentored Senior Engineers into Tech Leads?</li>\n</ul>\n\n<h2>6. Conclusion</h2>\n<p>Ascending to a Principal Engineer role requires mastering system design trade-offs, clear technical governance, and empowering engineering teams.</p>"
      }
    }
  },
  {
    "categorySlug": "etika-wawasan-islam",
    "categoryName": "Etika & Wawasan Islam",
    "slug": "prinsip-amanah-sidq-maqasid-shariah-tata-kelola-ai-2026",
    "coverImage": "https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "Etika Teknologi",
      "AI Governance",
      "Islamic Ethics",
      "Maqasid Shariah",
      "Amanah",
      "Sidq",
      "Digital Responsibility"
    ],
    "translations": {
      "id": {
        "title": "Mengintegrasikan Prinsip Amanah, Sidq, dan Maqasid al-Shariah dalam Tata Kelola Algoritma & Privasi Data Generatif AI 2026",
        "excerpt": "Kajian etika mendalam mengenai penerapan nilai-nilai luhur Islam\u2014Amanah (tata kelola data), Sidq (kejujuran algoritma & anti-halusinasi), dan Hifzh al-'Aql\u2014dalam merancang sistem kecerdasan buatan enterprise di 2026.",
        "content": "<h2>1. Pendahuluan: Etika Teknologi di Tengah Gelombang AI 2026</h2>\n<p>Dalam lanskap transformasi digital tahun 2026, ketika algoritma kecerdasan buatan dan model generatif mengambil keputusan penting yang mempengaruhi kehidupan manusia, persoalan etika tidak lagi sekadar wacana teoretis. Algoritma tanpa kompas etika berisiko melestarikan bias, melanggar privasi, dan menyebarkan ketidakbenaran secara masif.</p>\n\n<p>Khitah etika Islam memberikan kerangka kerja universal yang sangat relevan untuk menjawab tantangan tata kelola teknologi modern melalui tiga pilar utama: <strong>Amanah (Stewardship & Responsibility)</strong>, <strong>Sidq (Truthfulness & Integrity)</strong>, dan <strong>Maqasid al-Shariah (Tujuan Perlindungan Kemaslahatan Manusia)</strong>.</p>\n\n<h2>2. Prinsip Amanah dalam Tata Kelola Data & Privasi Pengguna</h2>\n<p>Dalam ajaran Islam, data personal dan informasi pengguna yang dipercayakan kepada suatu sistem digital adalah bentuk Amanah. Pelanggaran terhadap privasi data merupakan bentuk pengkhianatan terhadap amanah (Khianat).</p>\n\n<h3>Manifestasi Teknis Prinsip Amanah:</h3>\n<ul>\n  <li><strong>Data Minimization:</strong> Hanya mengumpulkan data yang benar-benar diperlukan untuk fungsi utama aplikasi.</li>\n  <li><strong>Consent & Transparency:</strong> Memberikan transparansi mutlak kepada pengguna mengenai bagaimana data mereka diproses dan disimpan.</li>\n  <li><strong>Cryptographic Protection:</strong> Mengamankan data dalam transit dan rest menggunakan enkripsi pasca-kuantum (PQC FIPS 203/204).</li>\n</ul>\n\n<h2>3. Prinsip Sidq (Kejujuran) vs Halusinasi Algoritma & Disinformasi Synthetik</h2>\n<p>Nilai Sidq (kejujuran dan kebenaran) berkedudukan sangat vital dalam rekayasa kecerdasan buatan. Model LLM yang menghasilkan informasi palsu dengan percaya diri (halusinasi) bertentangan secara langsung dengan prinsip kejujuran.</p>\n\n<blockquote class=\"border-l-4 border-teal-500 pl-4 my-4 italic\">\n\"Hendaklah kalian berlaku jujur, karena kejujuran menuntun kepada kebaikan, dan kebaikan menuntun ke surga.\" (HR. Muslim). Dalam konteks AI 2026, kejujuran diterjemahkan sebagai transparansi algoritmik.\n</blockquote>\n\n<h3>Penerapan Teknis Prinsip Sidq:</h3>\n<ol>\n  <li><strong>Watermarking & Content Provenance:</strong> Memasang digital signature C2PA pada media generatif.</li>\n  <li><strong>Anti-Hallucination Guardrails:</strong> Menggunakan teknik RAG terverifikasi dan factual grounding index.</li>\n  <li><strong>Explainable AI (XAI):</strong> Menyediakan penjelasan logis mengapa suatu algoritma membuat keputusan tertentu.</li>\n</ol>\n\n<h2>4. Menjaga Integritas Akal (Hifzh al-'Aql) dari Ketergantungan Algoritma Adiktif</h2>\n<p>Salah satu pilar utama Maqasid al-Shariah adalah <strong>Hifzh al-'Aql (Perlindungan terhadap Akal Pikiran)</strong>. Di era digital 2026, perlindungan akal mencakup menjaga kesehatan mental manusia dari algoritma rekomendasi adiktif.</p>\n\n<h2>5. Checklist Tata Kelola Etika AI Berbasis Maqasid al-Shariah 2026</h2>\n<ol>\n  <li>Pastikan seluruh data pelatihan AI diperoleh secara sah tanpa merampas hak cipta atau privasi orang lain (Amanah).</li>\n  <li>Terapkan pengujian bias (fairness testing) untuk memastikan algoritma tidak mendiskriminasi (Al-'Adl).</li>\n  <li>Wajibkan pengungkapan transparansi saat pengguna berinteraksi dengan agen AI (Sidq).</li>\n  <li>Sediakan mekanisme bagi pengguna untuk menghapus data pribadi mereka secara permanen.</li>\n  <li>Lakukan audit dampak sosial secara berkala untuk memastikan sistem membawa kemaslahatan publik (Maslahah Mursalah).</li>\n</ol>\n\n<h2>6. Kesimpulan</h2>\n<p>Integrasi nilai-nilai etika Islam dalam rekayasa perangkat lunak dan kecerdasan buatan enterprise 2026 menghasilkan teknologi yang tidak hanya canggih secara teknis, tetapi juga santun, adil, dan membawa keberkahan nyata bagi peradaban manusia.</p>"
      },
      "en": {
        "title": "Integrating Principles of Amanah, Sidq, and Maqasid al-Shariah into Algorithmic Governance and Generative AI Data Privacy in 2026",
        "excerpt": "An in-depth ethical exploration of applying core Islamic values\u2014Amanah (data stewardship), Sidq (algorithmic truthfulness & anti-hallucination), and Hifzh al-'Aql\u2014to enterprise AI engineering in 2026.",
        "content": "<h2>1. Introduction: Technology Ethics in the 2026 AI Era</h2>\n<p>In 2026, as AI algorithms make pivotal decisions impacting human lives, ethics is a mandatory engineering discipline. Algorithms operating without an ethical compass risk perpetuating bias, violating privacy, and disseminating synthetic disinformation.</p>\n\n<p>Islamic ethical framework offers universal guidance based on three core pillars: <strong>Amanah (Stewardship & Responsibility)</strong>, <strong>Sidq (Truthfulness & Integrity)</strong>, and <strong>Maqasid al-Shariah (Protection of Public Human Welfare)</strong>.</p>\n\n<h2>2. The Principle of Amanah in Data Stewardship</h2>\n<ul>\n  <li><strong>Data Minimization:</strong> Collect only essential user data.</li>\n  <li><strong>Consent & Transparency:</strong> Full disclosure of processing mechanisms.</li>\n  <li><strong>Cryptographic Security:</strong> Post-quantum encryption (PQC FIPS 203) protection.</li>\n</ul>\n\n<h2>3. Principle of Sidq (Truthfulness) vs Synthetic Hallucination</h2>\n<p><em>Sidq</em> requires absolute algorithmic integrity, anti-hallucination grounding, and machine-readable synthetic content watermarking (C2PA).</p>\n\n<h2>4. Safeguarding Intellect (Hifzh al-'Aql)</h2>\n<p><em>Hifzh al-'Aql</em> obligates engineers to protect human cognitive health against dark patterns and addictive recommendation loops.</p>\n\n<h2>5. 2026 Islamic Ethics & AI Governance Checklist</h2>\n<ol>\n  <li>Verify lawful data sourcing respecting intellectual property and privacy (Amanah).</li>\n  <li>Execute algorithmic fairness testing to prevent discrimination (Al-'Adl).</li>\n  <li>Enforce mandatory disclosure whenever users interact with AI agents (Sidq).</li>\n  <li>Provide complete data deletion controls.</li>\n  <li>Audit systems for public benefit alignment (Maslahah Mursalah).</li>\n</ol>\n\n<h2>6. Conclusion</h2>\n<p>Integrating Amanah, Sidq, and Maqasid al-Shariah into AI governance yields technologies that are technically superior, fair, and beneficial to humanity.</p>"
      }
    }
  }
]

  for (const article of articlesData) {
    const categoryId = categoryMap.get(article.categorySlug)
    if (!categoryId) {
      throw new Error(`Category ID not found for slug: ${article.categorySlug}`)
    }

    const readingTime = computeReadingMinutes(article.translations.id.content)

    // Check if blog already exists by slug
    const existingBlog = await db.query.blogs.findFirst({
      where: eq(blogs.slug, article.slug),
    })

    if (existingBlog) {
      console.log(`Blog slug '${article.slug}' already exists. Updating...`)
      await db
        .update(blogs)
        .set({
          categoryId,
          status: "PUBLISHED",
          publishedAt: new Date(),
          coverImage: article.coverImage,
          readingTime,
          tags: article.tags,
          translations: article.translations,
          updatedAt: new Date(),
        })
        .where(eq(blogs.slug, article.slug))
      console.log(`Updated: ${article.slug}`)
    } else {
      console.log(`Inserting new blog slug: '${article.slug}'...`)
      const [inserted] = await db
        .insert(blogs)
        .values({
          slug: article.slug,
          categoryId,
          status: "PUBLISHED",
          publishedAt: new Date(),
          coverImage: article.coverImage,
          readingTime,
          tags: article.tags,
          authorId,
          translations: article.translations,
        })
        .returning()
      console.log(`Inserted ID: ${inserted.id} - ${article.slug}`)
    }
  }

  console.log("All 5 daily articles published successfully to PostgreSQL database!")
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Error publishing blogs:", err)
    process.exit(1)
  })
