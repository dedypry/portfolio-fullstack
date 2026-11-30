import { db } from "./index"
import { blogCategories, blogs, users } from "./schema"
import { eq } from "drizzle-orm"

async function main() {
  console.log("Starting 2026-11-30 daily blog publication script...")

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
    "slug": "arsitektur-event-driven-microservices-bun-kafka-2026",
    "coverImage": "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "Microservices",
      "Bun",
      "Kafka",
      "Event Sourcing",
      "System Architecture",
      "TypeScript"
    ],
    "translations": {
      "id": {
        "title": "Arsitektur Event-Driven Microservices 2026: Menggabungkan Bun Native Streams, Apache Kafka, dan Pattern Event Sourcing Skala Enterprise",
        "excerpt": "Panduan arsitektur sistem backend terdistribusi tahun 2026. Pelajari bagaimana mengombinasikan Bun 1.3 native streams, Apache Kafka cluster, dan CQRS/Event Sourcing untuk membangun mikroservis yang tangguh dan berlatensi ultra-rendah.",
        "content": "<h2>1. Pendahuluan: Mengapa Event-Driven Architecture (EDA) Menjadi Standar Sistem 2026</h2>\n<p>Dalam lanskap pengembang aplikasi enterprise tahun 2026, arsitektur berbasis mikroservis monopoli HTTP/REST tradisional telah mengalami pergeseran paradigma yang signifikan. Tingginya latensi akibat rantai pemanggilan antarservis (service-to-service call chains) dan potensi kegagalan berantai (cascading failure) mendorong para arsitek perangkat lunak untuk mengadopsi <strong>Event-Driven Architecture (EDA)</strong> secara masif.</p>\n<p>Dengan mengombinasikan runtime ultra-cepat <strong>Bun 1.3</strong> yang memanfaatkan fitur stream native JavaScriptCore (JSC) dan pengolahan data terdistribusi via <strong>Apache Kafka</strong>, pengembang dapat membangun infrastruktur backend berkinerja tinggi yang mampu menangani ratusan ribu event per detik dengan latensi sub-milidetik.</p>\n\n<h2>2. Konsep Fundamental Event Sourcing & CQRS</h2>\n<p>Untuk mencapai konsistensi data yang tinggi tanpa mengorbankan kecepatan throughput, kombinasi dua pola desain berikut digunakan secara terpadu:</p>\n<ul>\n  <li><strong>Event Sourcing:</strong> Mengubah state aplikasi dari penyimpanan kondisi akhir (current state) menjadi serangkaian kejadian historis yang tak terubahkan (append-only immutable log of events). Setiap perubahan state\u2014seperti pembuatan pesanan, pembayaran, atau pembaruan stok\u2014diabadikan sebagai event log.</li>\n  <li><strong>CQRS (Command Query Responsibility Segregation):</strong> Memisahkan jalur penulisan data (Command Model) dengan jalur pembacaan data (Query Model). Jalur Command berfokus pada validasi bisnis dan appending event ke Kafka, sedangkan jalur Query dioptimalkan menggunakan database NoSQL/Cache untuk pencarian cepat.</li>\n</ul>\n\n<blockquote>\n<p><em>\"Dalam sistem terdistribusi modern, data transient adalah ilusi. Hanya riwayat event yang tidak dapat diubah (immutable event history) yang menjadi sumber kebenaran tunggal (single source of truth).\"</em></p>\n</blockquote>\n\n<h2>3. Arsitektur Internals Bun 1.3 Native Streams & Zero-Copy Deserialization</h2>\n<p>Bun 1.3 menghadirkan abstraksi <code>Bun.ArrayBufferSink</code> dan API Web Streams yang terintegrasi secara mendalam dengan memori C++/Zig. Hal ini memungkinkan pemrosesan payload Kafka JSON atau Protocol Buffers tanpa overhead alokasi memori berlebih yang biasanya memicu Garbage Collection (GC) pause di Node.js standard.</p>\n\n<h3>3.1. Implementasi Producer Kafka Menggunakan Bun 1.3</h3>\n<p>Berikut adalah implementasi producer Kafka terstruktur dengan validasi skema berbasis TypeScript:</p>\n\n<pre><code>import { Kafka, Producer } from \"kafkajs\";\n\nconst kafka = new Kafka({\n  clientId: \"order-service-bun-2026\",\n  brokers: [\"kafka-broker-1:9092\", \"kafka-broker-2:9092\"],\n});\n\nconst producer: Producer = kafka.producer();\n\nexport interface OrderCreatedPayload {\n  eventId: string;\n  orderId: string;\n  customerId: string;\n  amount: number;\n  currency: string;\n  timestamp: number;\n}\n\nexport async function publishOrderCreatedEvent(event: OrderCreatedPayload): Promise<void> {\n  await producer.connect();\n  const payloadBuffer = Buffer.from(JSON.stringify(event));\n\n  await producer.send({\n    topic: \"enterprise.orders.v1\",\n    messages: [\n      {\n        key: event.customerId, // Ensuring ordering per customer partition\n        value: payloadBuffer,\n        headers: {\n          \"event-type\": \"OrderCreated\",\n          \"correlation-id\": event.eventId,\n        },\n      },\n    ],\n  });\n\n  console.log(`[Kafka Producer] Published Event ID: ${event.eventId} for Order: ${event.orderId}`);\n}\n</code></pre>\n\n<h2>4. Penanganan Failure & Pattern Transactional Outbox</h2>\n<p>Salah satu risiko terbesar dalam EDA adalah kegagalan pengiriman event setelah transaksi database lokal berhasil (dual-write problem). Untuk mengatasi hal ini, pattern <strong>Transactional Outbox</strong> diterapkan dengan memanifestasikan tabel outbox di PostgreSQL yang berada dalam satu transaksi ACID yang sama dengan entitas bisnis.</p>\n\n<h3>4.1. Alur Kerja Outbox Relay</h3>\n<ol>\n  <li><strong>Langkah 1:</strong> Servis menerima request Command (misal: <code>CreateOrderCommand</code>).</li>\n  <li><strong>Langkah 2:</strong> Dalam satu transaksi DB PostgreSQL, insert data ke tabel <code>orders</code> dan insert record event ke tabel <code>outbox_events</code>.</li>\n  <li><strong>Langkah 3:</strong> Background process relay (Bun Worker) membaca tabel <code>outbox_events</code> secara berkala menggunakan polling atau Change Data Capture (Debezium/Postgres Logical Replication).</li>\n  <li><strong>Langkah 4:</strong> Relay mempublikasikan event ke Kafka cluster dan menandai event sebagai <code>PROCESSED</code> setelah mendapat komitmen ACK dari Kafka.</li>\n</ol>\n\n<h2>5. Checklist Implementasi Enterprise & Kesimpulan</h2>\n<ul>\n  <li>Gunakan partisi Kafka berbasis Hash Key (misal: Customer ID) untuk menjamin urutan pesan (strict ordering).</li>\n  <li>Implementasikan Idempotent Consumer pada setiap servis penyerap event untuk menghindari efek samping pengolahan pesan ganda (at-least-once delivery).</li>\n  <li>Gunakan Schema Registry (Avro/Protobuf) untuk menjaga tata kelola skema event antartim backend.</li>\n</ul>"
      },
      "en": {
        "title": "2026 Event-Driven Microservices Architecture: Combining Bun Native Streams, Apache Kafka, and Enterprise Event Sourcing",
        "excerpt": "A comprehensive backend systems architecture guide for 2026. Learn how to combine Bun 1.3 native streams, Apache Kafka clusters, and CQRS/Event Sourcing to construct resilient, ultra-low-latency microservices.",
        "content": "<h2>1. Introduction: Why Event-Driven Architecture (EDA) is the 2026 Enterprise Standard</h2>\n<p>In the 2026 enterprise software ecosystem, traditional synchronous HTTP/REST microservice architectures have faced significant scaling challenges. High latency caused by long service-to-service call chains and the risk of cascading outages have compelled software architects to broadly embrace <strong>Event-Driven Architecture (EDA)</strong>.</p>\n<p>By pairing <strong>Bun 1.3</strong>\u2014which leverages JavaScriptCore (JSC) native streaming capabilities\u2014with high-throughput distributed messaging engines like <strong>Apache Kafka</strong>, engineering teams can build resilient backend infrastructure handling hundreds of thousands of events per second with sub-millisecond latencies.</p>\n\n<h2>2. Core Concepts: Event Sourcing & CQRS</h2>\n<p>To achieve ironclad data consistency without sacrificing throughput, two architectural patterns work hand-in-hand:</p>\n<ul>\n  <li><strong>Event Sourcing:</strong> Instead of storing only the latest application state, all state changes are preserved as an append-only, immutable sequence of domain events. Every creation, update, or cancellation is forever recorded in the event log.</li>\n  <li><strong>CQRS (Command Query Responsibility Segregation):</strong> Explicitly decouples state mutation (Command Path) from state retrieval (Query Path). The Command side validates business invariants and appends to Kafka, while the Query side builds optimized read projections in high-speed datastores.</li>\n</ul>\n\n<blockquote>\n<p><em>\"In modern distributed systems, transient state is an illusion. Only an immutable history of events serves as the undeniable single source of truth.\"</em></p>\n</blockquote>\n\n<h2>3. Bun 1.3 Internals: Native Streams & Memory Efficiency</h2>\n<p>Bun 1.3 introduces <code>Bun.ArrayBufferSink</code> and native Web Streams deeply linked with C++/Zig memory layers. This allows parsing binary Kafka payloads (JSON or Protobuf) with zero unnecessary object allocations, eliminating garbage collection pauses common in legacy runtimes.</p>\n\n<h3>3.1. Kafka Producer Implementation Using Bun 1.3</h3>\n<p>Below is a production-grade TypeScript Kafka producer implementation featuring explicit type contracts:</p>\n\n<pre><code>import { Kafka, Producer } from \"kafkajs\";\n\nconst kafka = new Kafka({\n  clientId: \"order-service-bun-2026\",\n  brokers: [\"kafka-broker-1:9092\", \"kafka-broker-2:9092\"],\n});\n\nconst producer: Producer = kafka.producer();\n\nexport interface OrderCreatedPayload {\n  eventId: string;\n  orderId: string;\n  customerId: string;\n  amount: number;\n  currency: string;\n  timestamp: number;\n}\n\nexport async function publishOrderCreatedEvent(event: OrderCreatedPayload): Promise<void> {\n  await producer.connect();\n  const payloadBuffer = Buffer.from(JSON.stringify(event));\n\n  await producer.send({\n    topic: \"enterprise.orders.v1\",\n    messages: [\n      {\n        key: event.customerId, // Ensuring ordering per customer partition\n        value: payloadBuffer,\n        headers: {\n          \"event-type\": \"OrderCreated\",\n          \"correlation-id\": event.eventId,\n        },\n      },\n    ],\n  });\n\n  console.log(`[Kafka Producer] Published Event ID: ${event.eventId} for Order: ${event.orderId}`);\n}\n</code></pre>\n\n<h2>4. Resilience Engineering & The Transactional Outbox Pattern</h2>\n<p>A classic failure mode in EDA is the dual-write problem\u2014where a local database write succeeds but publishing to the message broker fails. The <strong>Transactional Outbox Pattern</strong> resolves this by writing the domain event directly to an outbox table within the exact same ACID database transaction.</p>\n\n<h3>4.1. Outbox Relay Workflow</h3>\n<ol>\n  <li><strong>Step 1:</strong> The service receives a Command request (e.g., <code>CreateOrderCommand</code>).</li>\n  <li><strong>Step 2:</strong> Inside a single PostgreSQL transaction, write to the <code>orders</code> table and insert an event record into <code>outbox_events</code>.</li>\n  <li><strong>Step 3:</strong> A background process relay (Bun Worker) reads pending outbox entries via polling or Change Data Capture (Debezium/Postgres Logical Replication).</li>\n  <li><strong>Step 4:</strong> The relay publishes events to Kafka and marks the DB records as <code>PROCESSED</code> upon receiving Kafka ACKs.</li>\n</ol>\n\n<h2>5. Enterprise Production Checklist</h2>\n<ul>\n  <li>Enforce strict message ordering by partitioning Kafka topics with deterministic partition keys (e.g., Customer UUID).</li>\n  <li>Implement Idempotent Consumers across all subscribing services to handle duplicate deliveries gracefully.</li>\n  <li>Maintain a Schema Registry (Avro or Protobuf) for strong schema governance across distributed teams.</li>\n</ul>"
      }
    }
  },
  {
    "categorySlug": "artificial-intelligence",
    "categoryName": "Artificial Intelligence",
    "slug": "evolusi-agentic-coding-cli-agents-context-engineering-2026",
    "coverImage": "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "Agentic AI",
      "CLI Agents",
      "Claude Code",
      "Context Engineering",
      "Autonomous Testing",
      "LLM Architecture"
    ],
    "translations": {
      "id": {
        "title": "Evolusi Agentic Coding 2026: CLI Agents, Autonomous Test Harness, dan Pergeseran dari Prompt Engineering ke Context Engineering",
        "excerpt": "Analisis mendalam tren agentic coding tahun 2026. Bagaimana agen AI berbasis Command Line (CLI Agents), harness pengujian otonom, dan rekayasa konteks (context engineering) mendefinisikan ulang efisiensi pengembangan perangkat lunak.",
        "content": "<h2>1. Pergeseran Utama: Dari IDE Sidebar Suggestion ke Terminal-Based CLI Delegation</h2>\n<p>Di tahun 2026, era di mana AI hanya bertindak sebagai \"autocomplete cerdas\" di sidebar IDE telah digantikan oleh gelombang <strong>CLI-Based Agentic Coding</strong> (seperti Claude Code, OpenCode, dan Continue CLI). Mengapa terminal menjadi tempat pilihan utama agen AI otonom?</p>\n<p>Jawabannya terletak pada efisiensi eksekusi dan tingkat otonomi. Asisten IDE tradisional memerlukan interaksi manusia di setiap baris kode, sementara CLI agent dapat menjalankan perintah shell, membaca log kesalahan, menjalankan pengujian unit (unit test), dan melakukan iterasi perbaikan kode secara mandiri selama berjam-jam dalam satu sesi terdelegasi.</p>\n\n<h2>2. Efisiensi Token Math: CLI vs Model Context Protocol (MCP)</h2>\n<p>Salah satu wawasan paling krusial di tahun 2026 adalah efisiensi token. Penggunaan MCP (Model Context Protocol) untuk tugas-tugas terminal berulang sering kali memuat schema besar yang memakan 32,000 hingga 82,000 token per eksekusi. Sebaliknya, eksekusi perintah CLI langsung hanya membutuhkan rata-rata 200 token per perintah.</p>\n\n<blockquote>\n<p><em>\"Prompt engineering adalah seni memberi petunjuk pada AI; Context Engineering adalah seni mengonstruksi lingkungan deterministik di mana AI tidak mungkin gagal.\"</em></p>\n</blockquote>\n\n<h2>3. Tiga Pilar Context Engineering 2026</h2>\n<p>Untuk memaksimalkan kinerja CLI Agent tanpa memicu hallucinations, tim rekayasa terkemuka menerapkan 3 pilar Context Engineering berikut:</p>\n\n<ul>\n  <li><strong>Path-Scoped Rulefiles (seperti <code>CLAUDE.md</code> / <code>AGENT.md</code>):</strong> Dokumen ringkas yang mendefinisikan arsitektur sistem, aturan linter, pola konvensi penamaan, dan perintah build utama.</li>\n  <li><strong>Deterministic Verification Harness:</strong> Sistem verifikasi otomatis yang mengevaluasi output agen menggunakan unit test, static analysis tool, dan security scanner sebelum kode di-commit.</li>\n  <li><strong>Hierarchical Sub-Agent Delegation:</strong> Agen utama bertindak sebagai orchestrator yang membagi pekerjaan kompleks menjadi beberapa sub-agent dengan konteks khusus (misal: Agent 1 khusus menulis unit test, Agent 2 khusus refactoring backend).</li>\n</ul>\n\n<h3>3.1. Contoh Konfigurasi Context File (<code>CLAUDE.md</code>)</h3>\n<pre><code># Architectural & Engineering Rules for CLI Agent\n\n## Workspace Rules\n- Runtime: Bun 1.3\n- Primary Framework: Next.js 15 App Router & ElysiaJS Backend\n- Code Style: Strict TypeScript, zero 'any' usage, explicit return types.\n\n## Verification Workflow\n1. Always run `bun test` after modifying any business logic file.\n2. Ensure `bun run lint:check` passes with zero errors before reporting completion.\n3. If tests fail, analyze stdout logs, self-correct, and re-run up to 3 retry loops.\n</code></pre>\n\n<h2>4. Dampak Terhadap Produktivitas & Metrics 2026</h2>\n<p>Berdasarkan laporan industri 2026, pengembang yang menguasai orkestrasi CLI Agents mencatat peningkatan output fitur hingga 30% hingga 50%, sementara waktu yang dibutuhkan untuk menyelesaikan siklus refactoring sistem berskala besar berkurang dari beberapa minggu menjadi beberapa jam saja.</p>\n\n<h2>5. Kesimpulan & Rekomendasi Alur Kerja</h2>\n<ol>\n  <li>Pindahkan alur kerja AI Anda dari autocomplete pasif ke eksekusi agen terdelegasi via CLI.</li>\n  <li>Investasikan waktu untuk menyusun <code>CLAUDE.md</code> atau file aturan lingkungan yang berkualitas tinggi.</li>\n  <li>Bangun test suite yang komprehensif agar agen dapat menguji kodenya secara mandiri.</li>\n</ol>"
      },
      "en": {
        "title": "The Evolution of Agentic Coding in 2026: CLI Agents, Autonomous Test Harness, and the Shift to Context Engineering",
        "excerpt": "A deep dive into 2026 agentic coding trends. Discover how Command-Line AI Agents (CLI Agents), autonomous test harnesses, and context engineering are redefining software development efficiency.",
        "content": "<h2>1. The Core Paradigm Shift: From IDE Sidebars to Terminal-Based CLI Delegation</h2>\n<p>In 2026, the era where AI served merely as a passive inline \"smart autocomplete\" within IDE sidebars has been superseded by <strong>CLI-Based Agentic Coding</strong> (pioneered by tools such as Claude Code, OpenCode, and Continue CLI). Why has the terminal become the ultimate habitat for autonomous AI agents?</p>\n<p>The answer lies in execution authority and token bandwidth. While traditional IDE assistants require human confirmation for every code modification, CLI agents run shell commands, inspect log outputs, execute unit tests, and perform iterative bug fixes autonomously over extended multi-file coding sessions.</p>\n\n<h2>2. Token Economics: CLI Tooling vs Model Context Protocol (MCP)</h2>\n<p>A major insight in 2026 revolves around token math. Routing repetitive terminal actions through heavyweight MCP setups can inject 32,000 to 82,000 tokens of schema overhead per execution turn. Direct CLI execution reduces this payload to an average of ~200 tokens per action, dramatically lowering operational cost and latency.</p>\n\n<blockquote>\n<p><em>\"Prompt engineering is the art of telling AI what to write; Context Engineering is the discipline of structuring environments where AI cannot fail.\"</em></p>\n</blockquote>\n\n<h2>3. The Three Pillars of 2026 Context Engineering</h2>\n<p>To maximize agent velocity while eliminating hallucinations, engineering organizations deploy three foundational context engineering mechanisms:</p>\n\n<ul>\n  <li><strong>Path-Scoped Rulefiles (e.g., <code>CLAUDE.md</code> / <code>AGENT.md</code>):</strong> Concise rule specifications codifying architecture conventions, lint rules, and build commands.</li>\n  <li><strong>Deterministic Verification Harness:</strong> Automated evaluation layers that check agent outputs via unit tests, static code analysis, and security scanners prior to git commits.</li>\n  <li><strong>Hierarchical Sub-Agent Orchestration:</strong> A lead orchestrator agent delegates sub-tasks to dedicated worker agents with isolated context windows (e.g., one agent writes test suites while another implements the endpoint).</li>\n</ul>\n\n<h3>3.1. Sample Context Engineering Ruleset (<code>CLAUDE.md</code>)</h3>\n<pre><code># Architectural & Engineering Rules for CLI Agent\n\n## Workspace Rules\n- Runtime: Bun 1.3\n- Primary Framework: Next.js 15 App Router & ElysiaJS Backend\n- Code Style: Strict TypeScript, zero 'any' usage, explicit return types.\n\n## Verification Workflow\n1. Always run `bun test` after modifying any business logic file.\n2. Ensure `bun run lint:check` passes with zero errors before reporting completion.\n3. If tests fail, analyze stdout logs, self-correct, and re-run up to 3 retry loops.\n</code></pre>\n\n<h2>4. Industry Productivity Impact & Metrics</h2>\n<p>According to 2026 enterprise benchmarks, engineering teams mastering CLI agent orchestration report 30% to 50% increases in shipped feature volume, while refactoring timelines for large legacy codebases dropped from weeks to hours.</p>\n\n<h2>5. Conclusion & Actionable Blueprint</h2>\n<ol>\n  <li>Shift your AI workflows from passive inline suggestions to autonomous CLI delegation.</li>\n  <li>Curate high-signal <code>CLAUDE.md</code> rules files to establish strict boundaries.</li>\n  <li>Invest in robust unit testing so agents can self-verify their work deterministically.</li>\n</ol>"
      }
    }
  },
  {
    "categorySlug": "berita-trending-transformasi-digital",
    "categoryName": "Berita Trending & Transformasi Digital",
    "slug": "laporan-riset-sdlc-ai-native-bain-anthropic-2026",
    "coverImage": "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "Digital Transformation",
      "SDLC",
      "Enterprise AI",
      "Bain Report",
      "Tech Trends 2026",
      "AI Governance"
    ],
    "translations": {
      "id": {
        "title": "Laporan Riset Teknologi Bain & Anthropic 2026: Mengapa SDLC AI-Native Membutuhkan Guardrails-as-Code & Re-architecting Organisasi",
        "excerpt": "Bedah riset lanskap teknologi 2026 dari Bain & Company dan Anthropic. Mengapa akselerasi pembuatan kode oleh AI menggeser kemacetan (bottleneck) ke proses review manusia, dan bagaimana perusahaan terkemuka membangun infrastruktur SDLC berbasis AI.",
        "content": "<h2>1. Fenomena \"Shifting Bottleneck\" dalam Pengembangan Perangkat Lunak 2026</h2>\n<p>Laporan Riset Teknologi Bain & Company 2026 bersama dengan Laporan Tren Agentic Coding Anthropic 2026 mengungkapkan wawasan penting: meskipun AI telah mempercepat pembuatan kode sebesar 21% hingga 40%, <strong>waktu yang dibutuhkan manusia untuk melakukan review kode justru melonjak hingga 91%</strong>.</p>\n<p>Fenomena ini dikenal sebagai <em>Shifting Bottleneck Paradox</em>. Ketika kecepatan sintesis kode meningkat secara eksponensial tanpa disertai perombakan alur kerja sekitarnya, hambatan utama dalam Software Development Life Cycle (SDLC) bergeser dari \"penulisan kode\" menjadi \"verifikasi, pengujian, dan tata kelola keamanan\".</p>\n\n<h2>2. Tiga Pilar Arsitektur SDLC AI-Native 2026</h2>\n<p>Organisasi yang berhasil memperoleh efisiensi nyata dari AI (bukan sekadar peningkatan marjinal) membangun tiga pilar infrastruktur berikut:</p>\n\n<ul>\n  <li><strong>Machine-Readable Engineering Knowledge:</strong> Pengetahuan arsitektur dan sistem yang tadinya hanya ada di kepala senior engineer dikodifikasikan ke dalam dokumen terstruktur yang dapat dibaca dan dipahami oleh AI agent secara konsisten.</li>\n  <li><strong>Automated Confidence & Guardrails-as-Code:</strong> Mengganti review manual serba-ada dengan layer kualitas deterministik. Sistem menilai skor risiko (blast radius) dari setiap Pull Request secara otomatis dan hanya meneruskan risiko tinggi ke manusia.</li>\n  <li><strong>SDLC as a Product:</strong> Memperlakukan alur kerja pengembangan perangkat lunak sebagai produk internal yang terus diukur, diperbaiki, dan dioptimalkan secara berkala.</li>\n</ul>\n\n<blockquote>\n<p><em>\"Keunggulan kompetitif di era AI bukan ditentukan oleh seberapa cepat model Anda menghasilkan kode, melainkan seberapa cepat sistem Anda dapat memverifikasi keamanan dan kebenaran kode tersebut secara otomatis.\"</em></p>\n</blockquote>\n\n<h2>3. Studi Kasus Industri: Stripe, TELUS, dan Spotify</h2>\n<p>Beberapa perusahaan teknologi terkemuka telah membuktikan efektivitas pendekatan ini di tahun 2026:</p>\n\n<ol>\n  <li><strong>Stripe:</strong> Membangun armada agen internal (\"minions\") yang menyelesaikan 1,300 AI-authored Pull Requests per minggu untuk tugas-tugas terstruktur seperti penulisan unit test dan migrasi API.</li>\n  <li><strong>TELUS:</strong> Mengadopsi agen CLI terintegrasi yang berhasil mempercepat pengiriman kode engineering hingga 30% dan menghemat lebih dari 500,000 jam kerja secara kumulatif.</li>\n  <li><strong>Spotify:</strong> Mengembangkan platform internal \"Honk\" yang memungkinkan pengembang mempublikasikan fitur berbasis instruksi bahasa alami via Slack, di mana AI mengelola deployment remote secara real-time.</li>\n</ol>\n\n<h2>4. Rekomendasi Strategis Bagi CTO & Tech Leaders</h2>\n<ul>\n  <li>Otomatiskan verifikasi rutin menggunakan test suite dan security scanner agar review manusia berfokus pada arsitektur & logika bisnis sensitif.</li>\n  <li>Terapkan tata kelola risiko bertingkat (risk-tiered model) untuk menyaring perubahan kode berdasarkan dampaknya terhadap sistem produksi.</li>\n  <li>Strukturkan basis pengetahuan teknik (engineering knowledge base) ke dalam format yang ramah agen.</li>\n</ul>"
      },
      "en": {
        "title": "2026 Bain & Anthropic Technology Research Report: Why AI-Native SDLC Requires Guardrails-as-Code & Organizational Re-architecting",
        "excerpt": "A deep dive into the 2026 technology reports from Bain & Company and Anthropic. Why AI code generation shifts bottlenecks to human review, and how leading enterprises re-architect their SDLC around AI.",
        "content": "<h2>1. The \"Shifting Bottleneck\" Paradox in 2026 Software Delivery</h2>\n<p>The 2026 Technology Report by Bain & Company alongside Anthropic's Agentic Coding Trends Report highlights a critical systemic shift: while AI tools have accelerated raw code generation velocity by 21% to 40%, <strong>human code review time has surged by roughly 91%</strong>.</p>\n<p>This phenomenon, known as the <em>Shifting Bottleneck Paradox</em>, demonstrates that accelerating coding without updating the surrounding process simply redistributes friction. The core constraint in the Software Development Life Cycle (SDLC) moves from \"writing code\" to \"verifying code, quality assurance, and security compliance.\"</p>\n\n<h2>2. The Three Pillars of an AI-Native SDLC Architecture</h2>\n<p>Organizations capturing massive productivity gains rebuild their delivery pipelines upon three foundational pillars:</p>\n\n<ul>\n  <li><strong>Machine-Readable Engineering Knowledge:</strong> Institutional knowledge previously trapped in senior engineers' heads is codified into machine-readable specs that agents consume reliably.</li>\n  <li><strong>Automated Confidence & Guardrails-as-Code:</strong> Replacing manual inspection with deterministic quality layers. Automated systems evaluate the blast radius of PRs and route only edge cases to human reviewers.</li>\n  <li><strong>SDLC as a Product:</strong> Treating the engineering delivery pipeline as a core internal product subject to continuous measurement, refinement, and investment.</li>\n</ul>\n\n<blockquote>\n<p><em>\"Competitive advantage in the AI era comes less from generating more code and more from generating confidence in that code automatically.\"</em></p>\n</blockquote>\n\n<h2>3. Real-World Case Studies: Stripe, TELUS, and Spotify</h2>\n<p>Leading tech organizations demonstrate the power of this architectural redesign in 2026:</p>\n\n<ol>\n  <li><strong>Stripe:</strong> Deployed specialized \"minion\" agents submitting over 1,300 AI-authored PRs weekly for unit tests, lint fixes, and API migrations.</li>\n  <li><strong>TELUS:</strong> Shipped engineering code 30% faster while accumulating over 500,000 saved developer hours through integrated CLI agent deployment.</li>\n  <li><strong>Spotify:</strong> Built internal platform \"Honk,\" allowing developers to trigger feature deployments from plain English Slack instructions via automated agents.</li>\n</ol>\n\n<h2>4. Strategic Imperatives for Engineering Leaders</h2>\n<ul>\n  <li>Automate routine verification through robust CI test harnesses so human judgment focuses on architectural intent.</li>\n  <li>Deploy risk-tiered governance models to route PRs based on system blast radius.</li>\n  <li>Structure engineering specifications into clear, machine-readable rulesets for agents.</li>\n</ul>"
      }
    }
  },
  {
    "categorySlug": "edukasi-karir-software-engineer",
    "categoryName": "Edukasi & Karir Software Engineer",
    "slug": "panduan-karir-software-engineer-orchestration-architect-2026",
    "coverImage": "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "Software Engineering",
      "Career Development",
      "Agentic Coding",
      "Orchestration Architect",
      "System Design",
      "Leadership"
    ],
    "translations": {
      "id": {
        "title": "Panduan Transisi Karir Software Engineer 2026: Menjadi Orchestration Architect dan Kuasai Autonomous System Governance",
        "excerpt": "Panduan navigasi karir software engineer di era agentic AI 2026. Bagaimana mengubah peran dari pembuat sintaks kode menjadi Orchestration Architect yang mengendalikan armada agen AI dan tata kelola arsitektur.",
        "content": "<h2>1. Evolusi Peran Software Engineer: Dari Synthesizer Kode ke Orchestration Architect</h2>\n<p>Di tahun 2026, lanskap karir rekayasa perangkat lunak telah mengalami transformasi paling mendalam dalam dua dekade terakhir. Menulis baris kode secara manual bukan lagi tolok ukur utama produktivitas seorang engineer. Sebaliknya, pengembang terbaik bertindak sebagai <strong>Orchestration Architect</strong>\u2014perancang sistem yang mengarahkan, mengevaluasi, dan mengendalikan armada agen AI untuk merealisasikan arsitektur kompleks.</p>\n\n<h2>2. Enam Kompetensi Inti Orchestration Architect 2026</h2>\n<p>Untuk tetap relevan dan bernilai tinggi di industri perangkat lunak modern, seorang pengembang harus menguasai 6 kompetensi inti berikut:</p>\n\n<ul>\n  <li><strong>Domain-Driven Context Modeling:</strong> Kemampuan memetakan aturan bisnis dan batasan domain menjadi spesifikasi terstruktur yang dapat dipahami agen secara presisi.</li>\n  <li><strong>Deterministic Verification Harness Engineering:</strong> Keterampilan membangun infrastruktur pengujian otomatis (unit, integration, E2E) yang mampu memverifikasi hasil kerja agen tanpa intervensi manusia.</li>\n  <li><strong>Security & Blast-Radius Auditing:</strong> Kemampuan menganalisis celah keamanan, kerentanan dependensi, dan dampak perubahan kode terhadap sistem produksi.</li>\n  <li><strong>Token & Compute Budget Management:</strong> Efisiensi dalam mengelola alokasi token dan konsumsi daya komputasi agar penggunaan agen AI tetap ekonomis dan terukur.</li>\n  <li><strong>System Resilience & Fault Tolerance Design:</strong> Perancangan arsitektur yang tahan terhadap kegagalan komponen, baik dari infrastruktur cloud maupun agen otonom.</li>\n  <li><strong>Ethical & Compliance Governance:</strong> Pengetahuan mendalam mengenai privasi data, lisensi open-source, dan regulasi AI.</li>\n</ul>\n\n<blockquote>\n<p><em>\"Di era agentic coding, nilai seorang software engineer tidak diukur dari berapa baris kode yang ia ketik per hari, melainkan dari seberapa kokoh arsitektur dan sistem pengujian yang ia bangun untuk memandu agen AI.\"</em></p>\n</blockquote>\n\n<h2>3. Peta Jalan 5 Tahap Pengembangan Karir</h2>\n<ol>\n  <li><strong>Tahap 1 (Mastering the Terminal & CLI Agents):</strong> Kuasai penggunaan CLI Agent seperti Claude Code atau OpenCode untuk menyelesaikan tugas refactoring harian.</li>\n  <li><strong>Tahap 2 (Context File Authoring):</strong> Pelajari cara menyusun <code>CLAUDE.md</code> dan file aturan lingkungan yang ringkas dan bebas ambiguitas.</li>\n  <li><strong>Tahap 3 (Building Automated Quality Gates):</strong> Integrasikan static analyzer, linter, dan test runner ke dalam CI/CD pipeline yang terhubung langsung dengan feedback loop agen.</li>\n  <li><strong>Tahap 4 (Multi-Agent System Orchestration):</strong> Rancang alur kerja di mana beberapa sub-agent terspesialisasi bekerja secara paralel.</li>\n  <li><strong>Tahap 5 (Enterprise Governance & Architecture):</strong> Pimpin strategi adopsi AI di tingkat organisasi dengan standar keamanan dan efisiensi biaya.</li>\n</ol>\n\n<h2>4. Kesimpulan</h2>\n<p>Masa depan software engineering sangat cerah bagi mereka yang siap bertransformasi. Dengan mengalihkan fokus dari pengetikan sintaks ke rancangan arsitektur dan tata kelola agen, Anda akan menjadi aset yang sangat berharga bagi organisasi mana pun di era 2026 dan seterusnya.</p>"
      },
      "en": {
        "title": "2026 Software Engineer Career Transition Guide: Becoming an Orchestration Architect and Mastering Autonomous System Governance",
        "excerpt": "A strategic career navigation guide for software engineers in the 2026 agentic AI era. How to transition from manual code writing to an Orchestration Architect directing fleets of AI agents and system governance.",
        "content": "<h2>1. The Evolution of Software Engineering: From Code Synthesizer to Orchestration Architect</h2>\n<p>In 2026, the software engineering career landscape has undergone its most profound shift in decades. Manually typing out syntax is no longer the primary measure of an engineer's value. Instead, top developers act as <strong>Orchestration Architects</strong>\u2014system designers who direct, evaluate, and govern fleets of autonomous AI agents to build complex software systems.</p>\n\n<h2>2. Six Core Competencies of an Orchestration Architect</h2>\n<p>To thrive and maintain high market leverage in 2026, engineers must cultivate six essential competencies:</p>\n\n<ul>\n  <li><strong>Domain-Driven Context Modeling:</strong> Mapping complex business domain rules into precise, machine-readable specifications for agents.</li>\n  <li><strong>Deterministic Verification Harness Engineering:</strong> Building automated test frameworks (unit, integration, E2E) that validate agent code without manual oversight.</li>\n  <li><strong>Security & Blast-Radius Auditing:</strong> Auditing security vulnerabilities, dependency chains, and system impact of agent-generated changes.</li>\n  <li><strong>Token & Compute Budget Economics:</strong> Optimizing context window management and token consumption to maintain cost efficiency.</li>\n  <li><strong>System Resilience & Fault Tolerance Design:</strong> Architecting resilient systems capable of handling unexpected edge cases gracefully.</li>\n  <li><strong>Ethical & Compliance Governance:</strong> Ensuring data privacy, open-source license integrity, and regulatory compliance across AI-assisted pipelines.</li>\n</ul>\n\n<blockquote>\n<p><em>\"In the era of agentic coding, an engineer's value is measured not by lines of code written per day, but by the strength of the architectural harness built to guide AI execution.\"</em></p>\n</blockquote>\n\n<h2>3. A 5-Phase Career Progression Blueprint</h2>\n<ol>\n  <li><strong>Phase 1 (Mastering CLI Agents):</strong> Adopt CLI agents like Claude Code or OpenCode for daily development and refactoring tasks.</li>\n  <li><strong>Phase 2 (Context File Authoring):</strong> Master crafting unambiguous, high-signal <code>CLAUDE.md</code> files.</li>\n  <li><strong>Phase 3 (Building Automated Quality Gates):</strong> Connect static analysis and test runners directly into continuous feedback loops for agents.</li>\n  <li><strong>Phase 4 (Multi-Agent System Orchestration):</strong> Architect multi-agent workflows executing specialized sub-tasks in parallel.</li>\n  <li><strong>Phase 5 (Enterprise Governance & Architecture):</strong> Spearhead organization-wide AI integration strategy, balancing speed with governance.</li>\n</ol>\n\n<h2>4. Conclusion</h2>\n<p>The future of software engineering belongs to architects who embrace delegation. By elevating your focus from writing syntax to directing systems and verification layers, you position yourself at the forefront of the technology industry.</p>"
      }
    }
  },
  {
    "categorySlug": "etika-wawasan-islam",
    "categoryName": "Etika & Wawasan Islam",
    "slug": "etika-amanah-data-privasi-digital-islam-integritas-ai",
    "coverImage": "https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "Etika Islam",
      "Amanah Data",
      "AI Ethics",
      "Privasi Digital",
      "Maqasid Syariah",
      "Akuntabilitas Technology"
    ],
    "translations": {
      "id": {
        "title": "Etika Amanah Data dan Privasi Digital dalam Islam: Menjaga Integritas Algoritma AI dan Akuntabilitas Sistem Otonom",
        "excerpt": "Kajian etika digital dan filosofi Islam dalam era teknologi 2026. Bagaimana prinsip Amanah, Sidq (kejujuran), dan perlindungan hak individu (Maqasid Syariah) menjadi fondasi dalam pengelolaan data pengguna dan pengembangan kecerdasan buatan.",
        "content": "<h2>1. Pendahuluan: Tanggung Jawab Moral dalam Era Otomasi Digital 2026</h2>\n<p>Perkembangan pesat teknologi informasi, basis data terdistribusi, dan kecerdasan buatan (AI) pada tahun 2026 memberikan kemudahan luar biasa bagi kehidupan manusia. Namun, di balik efisiensi tersebut, terdapat tanggung jawab moral dan etis yang sangat besar dalam mengelola data pribadi pengguna dan memastikan sistem AI bekerja secara adil dan jujur.</p>\n<p>Dalam pandangan Islam, teknologi adalah alat (wasilah) yang penggunaannya harus selaras dengan nilai-nilai etika luhur. Prinsip-prinsip syariah seperti <strong>Amanah</strong>, <strong>Sidq (kejujuran)</strong>, dan <strong>Maqasid Syariah</strong> memberikan kerangka kerja yang sangat relevan untuk membangun sistem digital yang bertanggung jawab.</p>\n\n<h2>2. Konsep Amanah Data dan Perlindungan Privasi (Hifdh al-Mal & Hifdh al-'Ird)</h2>\n<p>Setiap informasi pribadi yang dipercayakan oleh pengguna kepada sebuah sistem aplikasi\u2014mulai dari data identitas, rekam transaksi, hingga perilaku digital\u2014merupakan sebuah <strong>Amanah</strong> yang wajib dijaga integritasnya.</p>\n\n<ul>\n  <li><strong>Melindungi Kehormatan & Privasi (Hifdh al-'Ird):</strong> Menjaga privasi pengguna dari kebocoran data, penyalahgunaan tanpa izin (unauthorized profiling), atau penjualan data kepada pihak ketiga tanpa persetujuan eksplisit.</li>\n  <li><strong>Mencegah Kejahatan Data (Hifdh al-Mal):</strong> Melindungi data finansial dan aset digital pengguna dari ancaman pencurian, scam, dan eksploitasi berbahaya.</li>\n</ul>\n\n<blockquote>\n<p><em>\"Sesungguhnya Allah menyuruh kamu menyampaikan amanat kepada yang berhak meyakinya, dan (menyuruh kamu) apabila menetapkan hukum di antara manusia supaya kamu menetapkannya dengan adil.\" (QS. An-Nisa: 58)</em></p>\n</blockquote>\n\n<h2>3. Integritas Algoritma AI & Prinsip Sidq (Kejujuran Data)</h2>\n<p>Dalam pengembangan model kecerdasan buatan dan agen otonom, prinsip <strong>Sidq (kejujuran)</strong> menuntut para engineer untuk menghindari praktik-praktik manipulatif berikut:</p>\n\n<ol>\n  <li><strong>Menghindari Halusinasi & Informasi Palsu:</strong> Memastikan output AI berbasis pada fakta yang terverifikasi (grounded citations) dan tidak menghasilkan kabar bohong atau manipulasi opini public.</li>\n  <li><strong>Transparansi Batasan Sistem:</strong> Tidak memanipulasi benchmark atau memberikan janji palsu mengenai kemampuan sistem kepada pengguna.</li>\n  <li><strong>Eliminasi Bias Algoritma:</strong> Memastikan dataset yang digunakan untuk pelatihan AI bebas dari diskriminasi yang merugikan kelompok tertentu.</li>\n</ol>\n\n<h2>4. Panduan Praktis bagi Software Engineer dan Pemimpin Teknologi Muslim</h2>\n<ul>\n  <li>Terapkan prinsip <em>Privacy-by-Design</em> dan enkripsi end-to-end pada setiap infrastruktur penyimpanan data.</li>\n  <li>Lakukan audit etika dan keamanan secara berkala terhadap algoritma AI dan sistem keputusan otonom.</li>\n  <li>Jadikan kejujuran dan kebermanfaatan bagi masyarakat (maslahah) sebagai indikator utama keberhasilan proyek teknologi.</li>\n</ul>\n\n<h2>5. Kesimpulan</h2>\n<p>Dengan memadukan kecanggihan teknologi modern dan nilai-nilai etika Islam yang universal, para praktisi teknologi dapat menciptakan inovasi yang tidak hanya canggih secara teknis, tetapi juga membawa berkah dan ketenangan bagi seluruh umat manusia.</p>"
      },
      "en": {
        "title": "Ethics of Data Trust and Digital Privacy in Islam: Preserving AI Algorithm Integrity and Autonomous System Accountability",
        "excerpt": "An exploration of digital ethics and Islamic philosophy in the 2026 tech era. How the principles of Amanah (trust), Sidq (truthfulness), and Maqasid Syariah form the bedrock for user data stewardship and AI alignment.",
        "content": "<h2>1. Introduction: Moral Responsibility in the 2026 Automation Age</h2>\n<p>The rapid evolution of distributed databases, cloud architecture, and autonomous AI systems in 2026 brings unprecedented capabilities to human society. Yet behind this computational efficiency lies a profound moral responsibility to safeguard personal user data and ensure algorithmic fairness.</p>\n<p>In Islamic philosophy, technology serves as an instrument (wasilah) whose deployment must align with universal ethical principles. Core values such as <strong>Amanah (sacred trust)</strong>, <strong>Sidq (truthfulness)</strong>, and <strong>Maqasid Syariah (the objectives of Islamic law)</strong> offer an enduring framework for responsible digital engineering.</p>\n\n<h2>2. Data Trust & Privacy Safeguards (Hifdh al-Mal & Hifdh al-'Ird)</h2>\n<p>Every piece of personal information entrusted by users to a digital platform\u2014from personal credentials to transaction records\u2014is a sacred <strong>Amanah</strong> requiring absolute integrity.</p>\n\n<ul>\n  <li><strong>Safeguarding Dignity & Privacy (Hifdh al-'Ird):</strong> Protecting user data against unauthorized breaches, non-consensual profiling, or unapproved third-party monetization.</li>\n  <li><strong>Protecting Assets & Security (Hifdh al-Mal):</strong> Securing digital financial records and credentials against theft, fraudulent exploits, and malicious actors.</li>\n</ul>\n\n<blockquote>\n<p><em>\"Indeed, Allah commands you to render trusts to whom they are due and when you judge between people to judge with justice.\" (Surah An-Nisa: 58)</em></p>\n</blockquote>\n\n<h2>3. Algorithmic Integrity & The Principle of Sidq (Truthfulness)</h2>\n<p>When developing artificial intelligence models and autonomous software agents, the principle of <strong>Sidq (truthfulness)</strong> mandates that engineers actively prevent manipulative practices:</p>\n\n<ol>\n  <li><strong>Preventing Hallucinations & Falsehoods:</strong> Ensuring AI outputs are grounded in verifiable facts rather than generating misinformation.</li>\n  <li><strong>Transparency of System Limitations:</strong> Providing clear disclosures regarding AI system capabilities without misleading benchmarks.</li>\n  <li><strong>Eliminating Algorithmic Bias:</strong> Curating training datasets that treat all individuals with fairness and dignity.</li>\n</ol>\n\n<h2>4. Actionable Checklist for Tech Leaders & Software Engineers</h2>\n<ul>\n  <li>Embed Privacy-by-Design principles and robust encryption across all storage architecture.</li>\n  <li>Conduct routine ethical and security audits on autonomous AI decision systems.</li>\n  <li>Prioritize public benefit (maslahah) and trust as key performance indicators for technological products.</li>\n</ul>\n\n<h2>5. Conclusion</h2>\n<p>By harmonizing cutting-edge technical innovation with timeless Islamic ethics, tech professionals can build digital solutions that excel in performance while upholding honor, truth, and societal trust.</p>"
      }
    }
  }
]

  let insertedCount = 0

  for (const item of articlesData) {
    const categoryId = categoryMap.get(item.categorySlug)
    if (!categoryId) {
      console.warn(`Category slug not found: ${item.categorySlug}`)
      continue
    }

    const readingTime = computeReadingMinutes(item.translations.id.content)

    // Check if blog already exists
    const existingBlog = await db.query.blogs.findFirst({
      where: eq(blogs.slug, item.slug),
    })

    if (existingBlog) {
      console.log(`Blog with slug '${item.slug}' already exists. Updating...`)
      await db
        .update(blogs)
        .set({
          categoryId,
          status: "PUBLISHED",
          publishedAt: new Date(),
          coverImage: item.coverImage,
          readingTime,
          tags: item.tags,
          translations: item.translations,
          updatedAt: new Date(),
        })
        .where(eq(blogs.id, existingBlog.id))
      console.log(`Updated: ${item.translations.id.title}`)
      insertedCount++
    } else {
      console.log(`Creating blog with slug '${item.slug}'...`)
      await db.insert(blogs).values({
        slug: item.slug,
        categoryId,
        status: "PUBLISHED",
        publishedAt: new Date(),
        coverImage: item.coverImage,
        readingTime,
        tags: item.tags,
        authorId,
        translations: item.translations as any,
      })
      console.log(`Created: ${item.translations.id.title}`)
      insertedCount++
    }
  }

  console.log(`Completed publication of ${insertedCount} blogs for 2026-11-30.`)
  process.exit(0)
}

main().catch((err) => {
  console.error("Error in main publication script:", err)
  process.exit(1)
})
