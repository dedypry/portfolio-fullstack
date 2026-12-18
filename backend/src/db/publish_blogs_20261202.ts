import { db } from "./index"
import { blogCategories, blogs, users } from "./schema"
import { eq } from "drizzle-orm"

async function main() {
  console.log("Starting 2026-12-02 daily blog publication script...")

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
    "slug": "arsitektur-distributed-microservices-bun-postgres19-2026",
    "coverImage": "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "Microservices",
      "Bun 1.3",
      "PostgreSQL 19",
      "Distributed Systems",
      "Event-Driven",
      "TypeScript",
      "High Concurrency"
    ],
    "translations": {
      "id": {
        "title": "Arsitektur Distributed High-Concurrency Microservices 2026: Menggabungkan Bun 1.3 Native Web Streams, PostgreSQL 19 Logical Replication, dan Distributed Locks",
        "excerpt": "Panduan mendalam arsitektur mikroservis berkinerja tinggi tahun 2026. Pelajari bagaimana memanfaatkan Bun 1.3 zero-copy native streams, fitur PostgreSQL 19 logical replication, dan distributed locking untuk transaksi skala enterprise.",
        "content": `<h2>1. Pendahuluan: Lanskap Mikroservis High-Concurrency Tahun 2026</h2>
<p>Dalam lanskap rekayasa sistem terdistribusi akhir tahun 2026, arsitektur mikroservis menghadapi tantangan baru yang belum pernah terjadi sebelumnya. Volume transaksi digital, integrasi agen AI otonom yang melakukan polling frekuensi tinggi, dan pemrosesan event stream berlatensi sub-milidetik menuntut infrastruktur backend yang efisien secara dramatis. Arsitektur REST synchronous tradisional berbasis runtime legacy sering kali terkendala oleh overhead pengalokasian memori, <i>cascading failure</i>, dan kerumitan pengisian state database.</p>
<p>Kehadiran <strong>Bun 1.3</strong> dengan dukungan <em>Native Web Streams API</em> berbasis C++/Zig dan rilis <strong>PostgreSQL 19</strong> yang memperkenalkan pembaruan pada <i>Logical Replication Engine</i> serta <i>Parallel Query Execution</i> memberikan fondasi kokoh bagi para arsitek perangkat lunak. Artikel ini membedah secara menyeluruh bagaimana membangun mikroservis berkinerja tinggi dengan pola pemrosesan event terdistribusi, penguncian terdistribusi (distributed lock), serta pembagian state yang aman dan konsisten.</p>

<h2>2. Bun 1.3 Native Streams: Optimasi I/O Tanpa Overhead Memory Buffering</h2>
<p>Salah satu hambatan utama dalam aplikasi backend Node.js atau Python tradisional adalah proses duplikasi buffer saat memindahkan payload besar dari network socket ke alokasi memori aplikasi (Garbage Collector). Bun 1.3 menyelesaikan hambatan ini dengan menghadirkan zero-copy pipeline pada Web Streams native.</p>
<p>Berikut adalah perbandingan keunggulan arsitektural Bun 1.3 Native Web Streams dibandingkan metode konvensional:</p>
<ul>
  <li><strong>Zero-Copy Memory Transport:</strong> Data binary yang diterima dari TCP socket Kafka atau HTTP/3 stream disalurkan langsung ke memory buffer C++ tanpa perlu dikonversi menjadi objek JavaScript Intermediate pada V8 heap.</li>
  <li><strong>Backpressure Handling Otomatis:</strong> Integrasi langsung dengan mekanisme OS-level socket buffer memastikan upstream producer akan memperlambat pengiriman secara otomatis saat consumer mengalami lonjakan beban komputasi.</li>
  <li><strong>Konsumsi CPU Lebih Rendah:</strong> Pengurangan footprint Garbage Collector hingga 65% pada pengujian beban berturut-turut dengan 100.000 concurrent websocket connections.</li>
</ul>

<h3>Implementasi High-Throughput Stream Handler di Bun 1.3</h3>
<p>Berikut adalah contoh implementasi mikroservis ingestion menggunakan Bun 1.3 native streams dengan TypeScript yang memproses stream data terstruktur:</p>

<pre><code>import { serve } from "bun";

export interface TransactionPayload {
  transactionId: string;
  accountId: string;
  amount: number;
  timestamp: number;
}

serve({
  port: 4000,
  async fetch(req) {
    if (req.method === "POST" && req.url.endsWith("/ingest")) {
      const reader = req.body?.getReader();
      if (!reader) return new Response("Invalid stream", { status: 400 });

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\\n");
        buffer = lines.pop() || ""; // Simpan sisa string incomplete

        for (const line of lines) {
          if (!line.trim()) continue;
          const payload: TransactionPayload = JSON.parse(line);
          // Process transaction asynchronously
          await processTransactionStream(payload);
        }
      }

      return new Response(JSON.stringify({ status: "SUCCESS", processed: true }), {
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response("Not Found", { status: 404 });
  },
});

async function processTransactionStream(payload: TransactionPayload) {
  // Logic pemrosesan event ke queue / DB
  console.log(\`[Bun Stream Engine] Processing TX: \${payload.transactionId} for account: \${payload.accountId}\`);
}
</code></pre>

<h2>3. Fitur Utama PostgreSQL 19 untuk Sistem Terdistribusi Enterprise</h2>
<p>PostgreSQL 19 membawa lompatan evolusioner untuk ekosistem mikroservis modern, terutama dalam hal skalabilitas horizontal dan replikasi data real-time:</p>

<h3>1. High-Performance Multi-Primary Logical Replication</h3>
<p>PostgreSQL 19 menyempurnakan resolusi konflik otomatis (CRDT-based conflict resolution) pada <i>logical replication</i>. Hal ini memungkinkan beberapa node database PostgreSQL di wilayah geografis berbeda (multi-region cloud setup) menerima operasi <code>WRITE</code> secara bersamaan tanpa mengorbankan konsistensi akhir (eventual consistency).</p>

<h3>2. Active-Active Logical Slot Failover</h3>
<p>Pada versi terdahulu, saat failover dari primary node ke standby node terjadi, logical replication slots sering kali kehilangan urutan LSN (Log Sequence Number). PostgreSQL 19 mempertahankan slot state secara ter-sinkronisasi pada standby node, membuat failover mikroservis consumer berjalan seamless tanpa kendala duplikasi event.</p>

<h2>4. Pola Distributed Locking & Transaksi Idempotent</h2>
<p>Dalam mikroservis terdistribusi, menjaga konsistensi transaksi (seperti pemotongan saldo atau booking barang) saat ribuan instance berjalan bersamaan membutuhkan mekanisme <strong>Distributed Lock</strong> yang tangguh dan <strong>Idempotency Matrix</strong>.</p>

<blockquote style="border-left: 4px solid #3b82f6; padding-left: 1rem; color: #4b5563; margin: 1.5rem 0;">
  "Dalam arsitektur terdistribusi modern, memercayai clock waktu server adalah kekeliruan fatal. Konsistensi state harus dipastikan menggunakan distributed locks berbasis lease time dan transactional fencing tokens."
</blockquote>

<h3>Mekanisme Fencing Token dengan Redis & PostgreSQL</h3>
<ol>
  <li><strong>Acquire Lock:</strong> Mikroservis meminta lock ke Redis cluster menggunakan key spesifik (misal: <code>lock:account:ACC-10029</code>) dengan TTL 5 detik dan menerima Fencing Token bertahap (incrementing integer).</li>
  <li><strong>Transactional Verification:</strong> Saat melakukan update ke PostgreSQL 19, query mengikutsertakan check fencing token: <code>UPDATE accounts SET balance = balance - 100 WHERE id = 'ACC-10029' AND fencing_token < $currentToken</code>.</li>
  <li><strong>Release Lock:</strong> Setelah transaksi dikomit, lock dilepas secara atomic menggunakan Lua script di Redis.</li>
</ol>

<pre><code>import { Redis } from "ioredis";

const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379");

export async function acquireDistributedLock(
  lockKey: string,
  ttlMs: number = 5000
): Promise<{ acquired: boolean; fencingToken?: number; release?: () => Promise<void> }> {
  const identifier = crypto.randomUUID();
  const acquired = await redis.set(lockKey, identifier, "PX", ttlMs, "NX");

  if (acquired !== "OK") {
    return { acquired: false };
  }

  // Generate monotonically increasing fencing token
  const fencingToken = await redis.incr(\`fencing:\${lockKey}\`);

  const release = async () => {
    const script = \`
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    \`;
    await redis.eval(script, 1, lockKey, identifier);
  };

  return { acquired: true, fencingToken, release };
}
</code></pre>

<h2>5. Ringkasan & Checklist Implementasi Mikroservis 2026</h2>
<p>Untuk memastikan mikroservis Anda siap melayani lalu lintas high-concurrency di era modern ini, ikuti checklist validasi arsitektur berikut:</p>

<ul>
  <li>✅ **Web Streams Native:** Manfaatkan Bun 1.3 Native Web Streams untuk semua endpoint I/O intensive dan event ingest.</li>
  <li>✅ **PostgreSQL 19 Logical Replication:** Konfigurasikan logical replication slot sync di standby database untuk failover tanpa batas.</li>
  <li>✅ **Distributed Lock & Fencing Tokens:** Selalu gunakan Fencing Tokens pada transaksi kritikal untuk mencegah race condition dari stale lock execution.</li>
  <li>✅ **Idempotency Key Verification:** Pastikan setiap endpoint HTTP/POST yang memutasi state memiliki tabel pelacakan Idempotency Key berretensi otomatis.</li>
  <li>✅ **Observability & OpenTelemetry:** Pasangkan trace ID di setiap hop mikroservis untuk mengukur p99 latency secara transparan.</li>
</ul>`
      },
      "en": {
        "title": "2026 Distributed High-Concurrency Microservices Architecture: Combining Bun 1.3 Native Web Streams, PostgreSQL 19 Logical Replication, and Distributed Locks",
        "excerpt": "An in-depth 2026 architectural guide for high-performance microservices. Learn how to leverage Bun 1.3 zero-copy native streams, PostgreSQL 19 logical replication features, and distributed locking for enterprise-scale transactions.",
        "content": `<h2>1. Introduction: The 2026 High-Concurrency Microservices Landscape</h2>
<p>In the late 2026 distributed systems engineering landscape, microservices architectures face unprecedented challenges. Surging digital transaction volumes, high-frequency polling from autonomous AI agents, and sub-millisecond event streaming demand dramatically more efficient backend infrastructure. Traditional synchronous REST architectures built on legacy runtimes frequently hit scaling bottlenecks caused by memory allocation overhead, cascading failures, and complex database state hydration.</p>
<p>The arrival of <strong>Bun 1.3</strong> featuring native C++/Zig Web Streams API support alongside the release of <strong>PostgreSQL 19</strong>—which introduces major upgrades to its <i>Logical Replication Engine</i> and <i>Parallel Query Execution</i>—provides a robust foundation for software architects. This article delivers a comprehensive deep dive into constructing high-throughput microservices using event-driven streaming, distributed locking, and safe, consistent database replication.</p>

<h2>2. Bun 1.3 Native Streams: Zero-Copy I/O Optimization</h2>
<p>A primary bottleneck in traditional Node.js or Python backend applications is repetitive buffer allocation when moving large payloads from network sockets into application memory (Garbage Collector). Bun 1.3 eliminates this friction through a zero-copy pipeline in its native Web Streams implementation.</p>
<p>Here are the key architectural advantages of Bun 1.3 Native Web Streams compared to conventional stream handling:</p>
<ul>
  <li><strong>Zero-Copy Memory Transport:</strong> Incoming binary bytes from Kafka TCP sockets or HTTP/3 streams bypass V8 heap JavaScript object wrappers, piping directly into native C++ memory buffers.</li>
  <li><strong>Automated Backpressure Handling:</strong> Native integration with OS-level socket buffers guarantees upstream producers automatically throttle transmission when downstream consumers experience compute spikes.</li>
  <li><strong>Reduced CPU Footprint:</strong> Up to 65% reduction in Garbage Collection cycles under sustained benchmark tests with 100,000 concurrent WebSocket connections.</li>
</ul>

<h3>High-Throughput Stream Handler Implementation in Bun 1.3</h3>
<p>Below is a production-ready ingestion microservice built with Bun 1.3 native streams and TypeScript:</p>

<pre><code>import { serve } from "bun";

export interface TransactionPayload {
  transactionId: string;
  accountId: string;
  amount: number;
  timestamp: number;
}

serve({
  port: 4000,
  async fetch(req) {
    if (req.method === "POST" && req.url.endsWith("/ingest")) {
      const reader = req.body?.getReader();
      if (!reader) return new Response("Invalid stream", { status: 400 });

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\\n");
        buffer = lines.pop() || ""; // Store incomplete chunk

        for (const line of lines) {
          if (!line.trim()) continue;
          const payload: TransactionPayload = JSON.parse(line);
          await processTransactionStream(payload);
        }
      }

      return new Response(JSON.stringify({ status: "SUCCESS", processed: true }), {
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response("Not Found", { status: 404 });
  },
});

async function processTransactionStream(payload: TransactionPayload) {
  console.log(\`[Bun Stream Engine] Processing TX: \${payload.transactionId} for account: \${payload.accountId}\`);
}
</code></pre>

<h2>3. Key PostgreSQL 19 Features for Enterprise Distributed Systems</h2>
<p>PostgreSQL 19 introduces evolutionary enhancements tailored for modern microservice architectures, particularly surrounding horizontal scalability and real-time data replication:</p>

<h3>1. High-Performance Multi-Primary Logical Replication</h3>
<p>PostgreSQL 19 refines automated CRDT-based conflict resolution within its logical replication engine. This enables database nodes deployed across multiple cloud regions (multi-region cloud setup) to accept concurrent <code>WRITE</code> operations without sacrificing eventual consistency.</p>

<h3>2. Active-Active Logical Slot Failover</h3>
<p>In legacy versions, failover from a primary node to a standby replica often caused replication slots to drop Log Sequence Number (LSN) ordering. PostgreSQL 19 preserves replication slot states synchronously across standby nodes, making consumer failovers completely seamless.</p>

<h2>4. Distributed Locking & Idempotent Transactions</h2>
<p>Maintaining transaction consistency (such as account debits or inventory reservations) across thousands of running microservice pods requires robust <strong>Distributed Locks</strong> and an <strong>Idempotency Matrix</strong>.</p>

<blockquote style="border-left: 4px solid #3b82f6; padding-left: 1rem; color: #4b5563; margin: 1.5rem 0;">
  "In modern distributed architectures, trusting system clocks across servers is a fatal assumption. State consistency must be enforced using distributed locks backed by lease times and fencing tokens."
</blockquote>

<h3>Fencing Token Pattern with Redis & PostgreSQL</h3>
<ol>
  <li><strong>Acquire Lock:</strong> The microservice requests a lock from Redis (e.g. <code>lock:account:ACC-10029</code>) with a 5-second TTL and receives a monotonically increasing Fencing Token.</li>
  <li><strong>Transactional Verification:</strong> When updating PostgreSQL 19, the query evaluates the fencing token: <code>UPDATE accounts SET balance = balance - 100 WHERE id = 'ACC-10029' AND fencing_token < $currentToken</code>.</li>
  <li><strong>Release Lock:</strong> Once committed, the lock is released atomically via Lua script execution in Redis.</li>
</ol>

<pre><code>import { Redis } from "ioredis";

const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379");

export async function acquireDistributedLock(
  lockKey: string,
  ttlMs: number = 5000
): Promise<{ acquired: boolean; fencingToken?: number; release?: () => Promise<void> }> {
  const identifier = crypto.randomUUID();
  const acquired = await redis.set(lockKey, identifier, "PX", ttlMs, "NX");

  if (acquired !== "OK") {
    return { acquired: false };
  }

  const fencingToken = await redis.incr(\`fencing:\${lockKey}\`);

  const release = async () => {
    const script = \`
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    \`;
    await redis.eval(script, 1, lockKey, identifier);
  };

  return { acquired: true, fencingToken, release };
}
</code></pre>

<h2>5. Summary & 2026 Microservices Checklist</h2>
<p>Ensure your microservices are prepared for high-concurrency production workloads by verifying against this architectural checklist:</p>

<ul>
  <li>✅ **Native Web Streams:** Deploy Bun 1.3 Native Web Streams for I/O intensive API endpoints and streaming ingestion.</li>
  <li>✅ **PostgreSQL 19 Logical Replication:** Enable synchronous logical replication slot failover on standby database nodes.</li>
  <li>✅ **Fencing Tokens:** Enforce fencing token checks on all critical financial and inventory state updates.</li>
  <li>✅ **Idempotency Keys:** Store and validate idempotency keys on state-mutating HTTP POST requests.</li>
  <li>✅ **Distributed Tracing:** Inject OpenTelemetry trace contexts across all RPC boundaries to monitor p99 latency.</li>
</ul>`
      }
    }
  },
  {
    "categorySlug": "artificial-intelligence",
    "categoryName": "Artificial Intelligence",
    "slug": "evolusi-agentic-engineering-multi-agent-mcp-context-2026",
    "coverImage": "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "Agentic AI",
      "Model Context Protocol",
      "Orchestration",
      "LLM Security",
      "Multi-Agent",
      "TypeScript",
      "Enterprise AI"
    ],
    "translations": {
      "id": {
        "title": "Evolusi Agentic Engineering 2026: Multi-Agent Orchestration, Dynamic Model Routing (Carbon & Hydrogen), dan Infrastructure-as-Context (MCP & Semantic Schemas)",
        "excerpt": "Analisis arsitektur sistem agen AI otonom 2026. Bagaimana penggabungan orchestrator multi-agent, dynamic model routing (Carbon & Hydrogen), dan semantic context schema (MCP) merevolusi pengembangan perangkat lunak enterprise.",
        "content": `<h2>1. Pendahuluan: Paradigm Shift dari Autocomplete ke Multi-Agent Swarms</h2>
<p>Pengembangan perangkat lunak berbasis Kecerdasan Buatan (AI) telah mengalami transformasi mendalam sepanjang tahun 2026. Kita telah beranjak dari era pembantu kode sederhana (single-turn autocomplete / inline chat) menuju <strong>Agentic Software Engineering</strong>. Di era ini, agen AI otonom bekerja bukan lagi per baris kode, melainkan menerima tugas tingkat sistem (task-level directives) yang mencakup repositori multi-file, migrasi infrastruktur, dan refactoring arsitektur terdistribusi.</p>
<p>Perusahaan teknologi terdepan mengadopsi pola <i>Agentic Orchestration</i> di mana tugas kompleks tidak lagi ditangani oleh satu model LLM tunggal, melainkan didelegasikan ke kawanan agen spesialis (multi-agent swarms) yang berkomunikasi secara stateless melalui protokol terstandarisasi seperti <strong>Model Context Protocol (MCP)</strong>.</p>

<h2>2. Arsitektur Dynamic Model Routing: Mengombinasikan Carbon dan Hydrogen</h2>
<p>Salah satu terobosan arsitektural terpenting tahun 2026 adalah penghentian penggunaan static model router. Dalam sistem terdahulu, kelas tugas ditentukan di awal prompt (misal: prompt sulit menggunakan model besar, prompt mudah memakai model kecil). Kekurangan fatal metode ini adalah kompleksitas tugas agen sering kali berubah di tengah jalan ketika menemukan dependency yang tidak terduga.</p>

<p>Arsitektur <strong>Orchestrator Dynamic Routing</strong> memecah eksekusi agen menjadi dua lapisan komputasi utama:</p>

<ul>
  <li><strong>Reasoning & Architecture Layer (e.g. Carbon Class):</strong> Model penalaran tingkat tinggi yang bertugas memetakan arsitektur codebase, membuat rencana eksekusi, memverifikasi kontrak API, dan menangani resolusi konflik tingkat lanjut.</li>
  <li><strong>Fast Execution & Editing Layer (e.g. Hydrogen Class):</strong> Model eksekusi ultra-cepat berlatensi rendah yang menjalankan instruksi mikro secara paralel (seperti penulisan fungsi, update package, dan pembaruan unit test).</li>
</ul>

<blockquote style="border-left: 4px solid #10b981; padding-left: 1rem; color: #4b5563; margin: 1.5rem 0;">
  "Dengan menyerahkan rencana arsitektur kepada Carbon dan eksekusi paralel kepada Hydrogen, sistem orchestrator berhasil menyelesaikan tugas migrasi 19% lebih cepat dengan efisiensi kuota hingga 24% lebih hemat pada Terminal-Bench 4.0."
</blockquote>

<h2>3. Model Context Protocol (MCP) & Context Sebagai Schema Baru</h2>
<p>Sistem agen AI sering kali gagal bukan karena data terformat buruk, melainkan karena data memiliki <strong>makna terselubung (semantic mismatch)</strong> yang berbeda di setiap sistem backend. Contoh klasik: kata <code>customer</code> di database Billing berarti akun berbayar, sedangkan di CRM berarti siapapun yang pernah membuka tiket support.</p>
<p>Melalui rilis spesifikasi MCP stateless transport terbaru, *Context is the new Schema*. Makna data kini dijadikan lapisan infrastruktur perangkat lunak yang dapat dibaca dan di-query langsung oleh agen sebelum mengeksekusi instruksi.</p>

<h3>Implementasi MCP Context Server di TypeScript</h3>
<p>Berikut adalah contoh server MCP yang menyajikan definisi konteks domain enterprise secara mesin-readable bagi agen AI:</p>

<pre><code>import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";

const server = new Server(
  { name: "enterprise-domain-context-server", version: "2026.12.0" },
  { capabilities: { tools: {} } }
);

const DOMAIN_DEFINITIONS: Record<string, { definition: string; owner: string; constraints: string[] }> = {
  customer: {
    definition: "Entitas pengguna berbayar yang memiliki langganan aktif di Billing Service.",
    owner: "Finance & Engineering Ops",
    constraints: ["Wajib memiliki status ACCOUNT_ACTIVE", "Memiliki UUID di DB Billing"],
  },
  revenue: {
    definition: "Pendapatan bersih setelah dikurangi diskon dan pajak yang sudah di-reconcile oleh Midtrans/Stripe.",
    owner: "Finance Team",
    constraints: ["Hanya mencakup transaksi berstatus SETTLED"],
  },
};

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "get_domain_context",
      description: "Mendapatkan definisi resmi dan batasan domain entitas enterprise.",
      inputSchema: {
        type: "object",
        properties: { term: { type: "string" } },
        required: ["term"],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "get_domain_context") {
    const term = String(request.params.arguments?.term).toLowerCase();
    const info = DOMAIN_DEFINITIONS[term];
    if (!info) {
      return { content: [{ type: "text", text: \`Konteks istilah '\${term}' tidak ditemukan.\` }] };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(info, null, 2) }],
    };
  }
  throw new Error("Tool tidak ditemukan");
});

async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

run().catch(console.error);
</code></pre>

<h2>4. Keamanan & Sandbox Otonom: Kerangka Isolasi AgentCore</h2>
<p>Memberikan akses eksekusi terminal dan modifikasi database kepada agen AI otonom mewajibkan penerapannya dalam <strong>External Sandbox</strong> terisolasi. Keamanan agen tidak boleh mengandalkan prompt instruction semata, melainkan harus diisolasi di tingkat infrastruktur.</p>

<ol>
  <li><strong>Isolated Execution Sandbox:</strong> Setiap agen berjalan di dalam kontainer Ephemeral/MicroVM dengan filesystem read-only pada direktori sistem utama.</li>
  <li><strong>Scoped Scoped Temporary Credentials:</strong> Penggunaan credential berdurasi pendek (STS AssumeRole dengan session policy khusus) yang membatasi aksi agen hanya pada resource yang dibutuhkan.</li>
  <li><strong>Cedar Policy Gateways:</strong> Semua panggilang tool/API agen diverifikasi secara real-time oleh Policy Engine independen sebelum dieksekusi.</li>
</ol>

<h2>5. Ringkasan & Langkah Strategis Penerapan Agentic AI</h2>
<ul>
  <li>✅ **Terapkan Model Context Protocol:** Jangan biarkan agen menebak struktur dan arti data, sediakan server MCP khusus context domain.</li>
  <li>✅ **Pemisahan Peran Agent Swarm:** Gunakan reasoning model untuk perencanaan dan execution model cepat untuk pengkodean paralel.</li>
  <li>✅ **Isolasi Sandbox Mutlak:** Amankan eksekusi agen dengan kontainer terisolasi dan hak akses kredensial berbatas waktu.</li>
  <li>✅ **Uji Otomatis & Deterministik:** Bangun unit test yang berjalan cepat agar agen dapat melakukan self-correction secara mandiri.</li>
</ul>`
      },
      "en": {
        "title": "2026 Evolution of Agentic Engineering: Multi-Agent Orchestration, Dynamic Model Routing (Carbon & Hydrogen), and Infrastructure-as-Context (MCP & Semantic Schemas)",
        "excerpt": "An architectural analysis of autonomous AI agent systems in 2026. How combining multi-agent orchestrators, dynamic model routing (Carbon & Hydrogen), and semantic context schemas (MCP) revolutionizes enterprise software engineering.",
        "content": `<h2>1. Introduction: From Autocomplete to Multi-Agent Swarms</h2>
<p>Software engineering driven by Artificial Intelligence has undergone a profound transformation throughout 2026. We have transitioned from single-file inline autocomplete assistants to <strong>Agentic Software Engineering</strong>. Modern autonomous AI agents no longer execute line-by-line typing; instead, they receive system-level directives spanning multi-repository codebases, cloud infrastructure migrations, and distributed system refactoring.</p>
<p>Leading enterprise teams adopt <i>Agentic Orchestration</i> patterns where complex initiatives are no longer assigned to a single large LLM, but delegated across specialized multi-agent swarms communicating statelessly via standardized protocols like the <strong>Model Context Protocol (MCP)</strong>.</p>

<h2>2. Dynamic Model Routing: Pairing Carbon and Hydrogen Classes</h2>
<p>A milestone architectural breakthrough in late 2026 is the sunsetting of static model routers. Legacy implementations classified task difficulty at turn one (e.g. routing complex prompts to large reasoning models and simple prompts to small models). The flaw in this approach was that task complexity evolves mid-flight as unexpected codebase dependencies emerge.</p>

<p>The <strong>Orchestrator Dynamic Routing</strong> architecture decouples agent execution into two distinct compute tiers:</p>

<ul>
  <li><strong>Reasoning & Architecture Layer (Carbon Class):</strong> High-reasoning models tasked with mapping codebase architecture, generating execution blueprints, verifying API contracts, and resolving subtle edge cases.</li>
  <li><strong>Fast Execution & Editing Layer (Hydrogen Class):</strong> Ultra-fast, low-latency models executing parallel micro-tasks (such as code generation, dependency updates, and unit test rewrites).</li>
</ul>

<blockquote style="border-left: 4px solid #10b981; padding-left: 1rem; color: #4b5563; margin: 1.5rem 0;">
  "By delegating architectural planning to Carbon and parallel execution to Hydrogen, orchestrators achieve task completion 19% faster while reducing token quota usage by 24% on Terminal-Bench 4.0."
</blockquote>

<h2>3. Model Context Protocol (MCP) & Context as the New Schema</h2>
<p>AI agent workflows rarely fail because data is malformed; they fail because data carries <strong>semantic mismatches</strong> across systems. For example, <code>customer</code> in a billing database signifies an active paid account, whereas in a CRM it represents anyone who ever opened a support ticket.</p>
<p>With the release of the updated stateless MCP transport specification, *Context is the new Schema*. Business meanings are now codified as machine-readable software infrastructure queried by agents before executing actions.</p>

<h3>TypeScript MCP Context Server Implementation</h3>
<p>Below is a production-ready MCP server providing domain context definitions for AI agents:</p>

<pre><code>import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";

const server = new Server(
  { name: "enterprise-domain-context-server", version: "2026.12.0" },
  { capabilities: { tools: {} } }
);

const DOMAIN_DEFINITIONS: Record<string, { definition: string; owner: string; constraints: string[] }> = {
  customer: {
    definition: "Active paying user entity registered within the Billing Service.",
    owner: "Finance & Engineering Ops",
    constraints: ["Must hold status ACCOUNT_ACTIVE", "Must have valid UUID in Billing DB"],
  },
  revenue: {
    definition: "Net recognized revenue after discounts and taxes, reconciled via payment gateways.",
    owner: "Finance Team",
    constraints: ["Applies only to SETTLED transactions"],
  },
};

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "get_domain_context",
      description: "Retrieve machine-readable domain definitions and business rules.",
      inputSchema: {
        type: "object",
        properties: { term: { type: "string" } },
        required: ["term"],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "get_domain_context") {
    const term = String(request.params.arguments?.term).toLowerCase();
    const info = DOMAIN_DEFINITIONS[term];
    if (!info) {
      return { content: [{ type: "text", text: \`Context for term '\${term}' not found.\` }] };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(info, null, 2) }],
    };
  }
  throw new Error("Tool not found");
});

async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

run().catch(console.error);
</code></pre>

<h2>4. Security & Autonomous Sandboxing: The AgentCore Framework</h2>
<p>Granting terminal execution and database access to autonomous agents necessitates execution inside isolated <strong>External Sandboxes</strong>. Agent security must never rely solely on prompt boundaries; it must be enforced at the infrastructure level.</p>

<ol>
  <li><strong>Isolated Execution Sandbox:</strong> Each agent operates inside an Ephemeral Container/MicroVM with read-only root filesystems.</li>
  <li><strong>Scoped Short-Lived Credentials:</strong> Scoped STS AssumeRole session policies restricting agent actions to explicit targets.</li>
  <li><strong>Cedar Policy Gateways:</strong> Every agent tool execution is verified in real-time by an independent policy engine.</li>
</ol>

<h2>5. Strategic Takeaways for AI Engineering</h2>
<ul>
  <li>✅ **Implement MCP Context Servers:** Provide clear semantic definitions to prevent silent agent errors.</li>
  <li>✅ **Decouple Reasoning & Execution:** Combine high-reasoning models for planning with lightweight execution models for coding.</li>
  <li>✅ **Enforce Infrastructure Sandboxing:** Isolate execution environments and enforce short-lived security tokens.</li>
  <li>✅ **Optimize Feedback Loops:** Maintain fast, deterministic test suites for agent self-correction.</li>
</ul>`
      }
    }
  },
  {
    "categorySlug": "berita-trending-transformasi-digital",
    "categoryName": "Berita Trending & Transformasi Digital",
    "slug": "laporan-tren-transformasi-software-engineering-desember-2026",
    "coverImage": "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "Digital Transformation",
      "Software Factories",
      "Serverless Postgres",
      "AWS Amplify Gen3",
      "Federated Code Forge",
      "AT Protocol",
      "2026 Tech Trends"
    ],
    "translations": {
      "id": {
        "title": "Laporan Tren Transformasi Software Engineering Desember 2026: Pergeseran dari Monolithic Toolchain ke Agentic Software Factories, Serverless Postgres, dan Federated Code Management",
        "excerpt": "Laporan tren industri teknologi Desember 2026. Mengurai pergeseran paradigma dari developer berbasis ketikan manual ke agentic software factories, adopsi serverless Postgres (AWS Amplify Gen3), dan federated code management berbasis AT Protocol.",
        "content": `<h2>1. Pendahuluan: Peta Jalan Transformasi Perangkat Lunak Akhir 2026</h2>
<p>Desember 2026 menjadi titik balik sejarah dalam industri teknologi global. Laporan tahunan dari O'Reilly Radar dan AWS re:Invent 2026 mengonfirmasi bahwa alur kerja rekayasa perangkat lunak telah berpindah secara masif dari *manual code writing* menjadi pengelolaan <strong>Agentic Software Factories</strong>. Organisasi enterprise yang terdepan bukan lagi mereka yang memiliki baris kode terbanyak, melainkan tim yang paling berhasil membangun arsitektur dan sistem kontrol otomatis bagi kawanan agen AI.</p>
<p>Artikel ini menyajikan laporan tren komprehensif mengenai tiga pilar transformasi digital utama yang mendominasi lanskap industri perangkat lunak pada kuartal akhir 2026: Agentic Software Factories, Serverless Postgres Backend, dan Federated Code Management.</p>

<h2>2. Pilar 1: Pergeseran dari Developer Typist ke Architect & System Verifier</h2>
<p>Selama beberapa dekade, produktivitas software engineer diukur dari kecepatan mengetik sintaks, membuat pull request, dan membenahi bug secara manual. Pada Desember 2026, peran engineer bertransformasi penuh menjadi <strong>System Architect & Verifier</strong>.</p>

<h3>Perbandingan Paradigma Rekayasa Perangkat Lunak</h3>
<ul>
  <li><strong>Paradigma Konvensional (2020–2024):</strong> Engineer bertindak sebagai juru ketik (typist). Fokus pada penulisan logika fungsi baris demi baris, pembuatan PR manual, dan debugging interaktif di lokal environment.</li>
  <li><strong>Paradigma Agentic Factory (2026):</strong> Engineer bertindak sebagai arsitek dan penguji sistem. Fokus pada perumusan spesifikasi problem (intent), penetapan batasan keamanan (security boundaries), penulisan test suite deterministik, dan peninjauan hasil kerja agen.</li>
</ul>

<blockquote style="border-left: 4px solid #8b5cf6; padding-left: 1rem; color: #4b5563; margin: 1.5rem 0;">
  "Eksekusi kode kini berbiaya mendekati nol, namun arah arsitektur dan kejelasan intent adalah segalanya. Engineer terbaik tahun 2026 adalah mereka yang mampu merumuskan kriteria penerimaan (acceptance criteria) yang tidak bermakna ganda bagi agen AI."
</blockquote>

<h2>3. Pilar 2: Backend Cloud Modern – Serverless Postgres & Local Emulators</h2>
<p>Sektor infrastruktur cloud menyaksikan adopsi besar-besaran platform seperti <strong>AWS Amplify Gen 3</strong> dan arsitektur database serverless (seperti PostgreSQL terkelola dengan instant wake-up). Agen AI dapat membuat backend lengkap beserta autentikasi dan database terisolasi hanya dalam hitungan detik melalui instruksi CLI <code>aws amplifygen3 deploy</code>.</p>

<h3>Fitur Utama Cloud Infrastructure Agent-Native:</h3>
<ol>
  <li><strong>Local Stack Parity:</strong> Emulator lokal yang berjalan tanpa koneksi cloud awal, memungkinkan agen dan engineer menguji perubahan backend secara lokal (Postgres, Auth, & Storage) sebelum rilis.</li>
  <li><strong>Separasi Environment Otomatis:</strong> Setiap pull request yang diproduksi oleh agen AI mendapatkan database serverless terpisah secara otomatis untuk pengujian terisolasi (ephemeral environment).</li>
  <li><strong>Instant Rollback Engine:</strong> Jika terjadi masalah performa pasca-deploy, sistem dapat di-rollback ke versi sebelumnya dalam satu langkah otomatis tanpa downtime.</li>
</ol>

<h2>4. Pilar 3: Federated Code Management & Masa Depan Git</h2>
<p>Seiring dengan ribuan agen AI yang melakukan commit dan push secara bersamaan ke satu repositori, infrastruktur Git terpusat tradisional mulai mengalami kendala *concurrency bottleneck*. Tren akhir 2026 menunjukkan kemunculan <strong>Federated Code Forges</strong> (seperti platform Tangled berbasis AT Protocol) dan arsitektur repositori yang dipadukan langsung dengan hasil evaluasi AI (seperti platform Trails).</p>

<ul>
  <li><strong>AT Protocol for Code:</strong> Manajemen kode terdesentralisasi yang memungkinkan beberapa tim dan agen berkontribusi lintas forge tanpa terkunci pada satu penyedia Git tunggal.</li>
  <li><strong>Automated Agent PR Reviewers:</strong> Penggunaan sistem seperti Claude Ship yang meninjau, menjalankan test suite, dan menyetujui pull request secara mandiri untuk menghapus backlog tinjauan PR di enterprise.</li>
</ul>

<h2>5. Ringkasan Laporan & Rekomendasi Eksekutif</h2>
<p>Bagi jajaran pimpinan teknologi (CTO, VP of Engineering, & Tech Lead), berikut adalah 4 langkah strategis untuk merespons transformasi digital 2026:</p>

<ul>
  <li>✅ **Investasi pada Verifiabilitas Codebase:** Percepat waktu jalannya unit test & e2e test hingga di bawah 2 menit agar loop umpan balik agen berjalan efisien.</li>
  <li>✅ **Adopsi Infrastructure-as-Code Agent-Friendly:** Gunakan platform backend yang mendukung deployment berbasis CLI terstruktur dan emulator lokal.</li>
  <li>✅ **Standarisasi Governance & Scoped Security:** Batasi akses eksekusi agen menggunakan kebijakan kredensial berjangka pendek dan sandbox eksternal.</li>
  <li>✅ **Transisi Metrik Kinerja Tim:** Ukur kesuksesan tim rekayasa dari kecepatan penyelesaian fitur dan stabilitas sistem, bukan baris kode yang ditulis.</li>
</ul>`
      },
      "en": {
        "title": "December 2026 Software Engineering Transformation Report: The Shift from Monolithic Toolchains to Agentic Software Factories, Serverless Postgres, and Federated Code Management",
        "excerpt": "December 2026 tech industry trend report. Unpacking the paradigm shift from manual developer typists to agentic software factories, serverless Postgres adoption (AWS Amplify Gen3), and AT Protocol federated code management.",
        "content": `<h2>1. Introduction: The Late 2026 Software Engineering Roadmap</h2>
<p>December 2026 marks a historical milestone in the global technology industry. Annual insights from O'Reilly Radar and AWS re:Invent 2026 confirm that software development workflows have fundamentally transitioned from manual code writing to managing <strong>Agentic Software Factories</strong>. Leading enterprise organizations are no longer defined by how many lines of code they write, but by how effectively they architect automated feedback loops for AI agent swarms.</p>
<p>This report delivers a comprehensive analysis of the three core digital transformation pillars dominating the technology landscape in late 2026: Agentic Software Factories, Serverless Postgres Backends, and Federated Code Management.</p>

<h2>2. Pillar 1: Transition from Code Typist to System Architect & Verifier</h2>
<p>For decades, developer productivity was measured by syntax typing speed, manual pull requests, and step-by-step local debugging. In December 2026, the engineer's role has completely shifted toward becoming a <strong>System Architect & Verifier</strong>.</p>

<h3>Software Engineering Paradigm Comparison</h3>
<ul>
  <li><strong>Conventional Paradigm (2020–2024):</strong> Engineers acted as manual code typists. Focus was centered on writing logic line-by-line, creating manual PRs, and step-debugging on local machines.</li>
  <li><strong>Agentic Factory Paradigm (2026):</strong> Engineers act as system architects and outcome verifiers. Focus centers on problem specification (intent), security boundary enforcement, deterministic test suites, and agent output verification.</li>
</ul>

<blockquote style="border-left: 4px solid #8b5cf6; padding-left: 1rem; color: #4b5563; margin: 1.5rem 0;">
  "Code generation is now near-zero cost, but architectural direction and intent clarity are everything. The best engineers in 2026 are those capable of crafting unambiguous acceptance criteria for AI agent teams."
</blockquote>

<h2>3. Pillar 2: Modern Cloud Backends – Serverless Postgres & Local Emulators</h2>
<p>Cloud infrastructure is witnessing widespread adoption of agent-native platforms like <strong>AWS Amplify Gen 3</strong> alongside instant wake-up serverless databases. AI agents can provision entire full-stack backends complete with authentication and isolated databases in seconds using simple CLI commands like <code>aws amplifygen3 deploy</code>.</p>

<h3>Key Features of Agent-Native Cloud Infrastructure:</h3>
<ol>
  <li><strong>Local Stack Parity:</strong> Emulators running locally enable engineers and AI agents to test full backend modifications (Postgres, Auth, & Storage) before cloud deployment.</li>
  <li><strong>Automated Ephemeral Environments:</strong> Every pull request created by an agent receives a dedicated serverless database instance for isolated regression testing.</li>
  <li><strong>Instant Rollback Engine:</strong> One-step rollbacks allow instant recovery if production metrics degrade post-deployment.</li>
</ol>

<h2>4. Pillar 3: Federated Code Management & The Evolution of Git</h2>
<p>As thousands of AI agents push commits concurrently to single repositories, traditional centralized Git platforms hit scaling bottlenecks. Trends in late 2026 highlight the rise of <strong>Federated Code Forges</strong> (such as Tangled built on the AT Protocol) and prompt-integrated review platforms (such as Trails).</p>

<ul>
  <li><strong>AT Protocol for Code:</strong> Decentralized code management enabling cross-forge collaboration without vendor lock-in.</li>
  <li><strong>Automated Agent PR Reviewers:</strong> Systems like Claude Ship automatically review, execute test suites, and merge pull requests to eliminate enterprise review backlogs.</li>
</ul>

<h2>5. Summary & Executive Recommendations</h2>
<p>Technology leaders (CTOs, VPs of Engineering, & Tech Leads) should execute four strategic actions in response to the 2026 shift:</p>

<ul>
  <li>✅ **Invest in Codebase Verifiability:** Optimize unit and e2e test execution under 2 minutes to provide ultra-fast agent feedback.</li>
  <li>✅ **Adopt Agent-Friendly Cloud Tooling:** Standardize on backends offering CLI-driven management and local emulation.</li>
  <li>✅ **Enforce Scoped Security & Governance:** Restrict agent execution using short-lived credentials and sandboxes.</li>
  <li>✅ **Re-align Performance Metrics:** Measure engineering success through feature velocity and system stability rather than line counts.</li>
</ul>`
      }
    }
  },
  {
    "categorySlug": "edukasi-karir-software-engineer",
    "categoryName": "Edukasi & Karir Software Engineer",
    "slug": "panduan-karir-software-engineer-context-engineer-verifier-2026",
    "coverImage": "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "Career Growth",
      "Software Engineering",
      "Frontier Engineering",
      "AI Collaboration",
      "Context Engineering",
      "Tech Leadership"
    ],
    "translations": {
      "id": {
        "title": "Panduan Karir Software Engineer 2026: Bertransisi dari Code Writer menjadi 'Context Engineer' & 'System Verifier' di Era Agentic Coding",
        "excerpt": "Strategi pengembangan karir engineer di era agentic AI 2026. Pelajari 10 Prinsip Frontier Engineering, cara membangun codebase yang verifiable, menulis context steering files, dan memimpin tim kolaborasi manusia-AI.",
        "content": `<h2>1. Pendahuluan: Realitas Baru Karir Rekayasa Perangkat Lunak 2026</h2>
<p>Dunia kerja bagi software engineer telah berubah secara permanen pada tahun 2026. Kemampuan menulis fungsi sintaks secara cepat tidak lagi menjadi pembeda utama antara engineer junior dan senior. Dengan hadirnya agen AI yang dapat menghasilkan ribuan baris kode dalam beberapa hitungan detik, nilai seorang software engineer kini ditentukan oleh kapasitasnya dalam <strong>merancang sistem, mengelola konteks domain (Context Engineering), dan memverifikasi kebenaran hasil (System Verification)</strong>.</p>
<p>Panduan karir ini dirancang khusus untuk membantu Anda menavigasi transisi karir dari sekadar *Code Writer* menjadi <strong>Context Engineer & System Verifier</strong> yang bernilai tinggi di industri enterprise modern.</p>

<h2>2. 10 Prinsip Utama Frontier Engineering 2026</h2>
<p>Berdasarkan konsensus para pemimpin teknik global di AWS re:Invent dan AI Engineering Summit 2026, berikut adalah 10 prinsip inti yang mendefinisikan mindset engineer modern:</p>

<ol>
  <li><strong>Anda adalah Arsitek, Bukan Juru Ketik:</strong> Tetapkan intent, kebutuhan bisnis, dan kriteria penerimaan secara rinci; biarkan agen menangani detail sintaks.</li>
  <li><strong>Maksimalkan Otonomi Agen:</strong> Berikan tugas besar yang terstruktur daripada memicu micromanagement prompt langkah demi langkah.</li>
  <li><strong>Rancang Codebase untuk Agen:</strong> Pelihara arsitektur yang bersih, dokumentasi API yang jelas, dan file pengarah (steering files) yang machine-readable.</li>
  <li><strong>Bangun Loop Umpan Balik Cepat:</strong> Sediakan linter, unit test, dan emulator lokal agar agen dapat mendeteksi kesalahan secara mandiri.</li>
  <li><strong>Arah dan Intent adalah Segala-galanya:</strong> Pusatkan perhatian manusia pada desain sistem, kontrak API, dan trade-off bisnis.</li>
  <li><strong>Perlakukan Kode Sebagai Objek Terdistribusi & Disposabel:</strong> Jangan ragu membuang dan meregenerasi modul kode yang kurang optimal daripada melakukan refactoring manual yang memakan waktu.</li>
  <li><strong>Pegang Output AI pada Standar Kualitas Manusia:</strong> Manfaatkan fuzz testing dan verifikasi otomatis untuk memastikan kode bebas dari kerentanan.</li>
  <li><strong>Percayai Batasan Infrastruktur, Bukan Prompt:</strong> Amankan agen dengan kredensial berjangka pendek dan sandbox terisolasi.</li>
  <li><strong>Gunakan Agen untuk Seluruh Siklus SDLC:</strong> Libatkan agen dalam triage PR, pembuatan dokumentasi, hingga incident response.</li>
  <li><strong>Evaluasi dan Optimasi Harness Agen Secara Berkelanjutan:</strong> Bagikan skill dan pengarahan yang telah teruji kepada seluruh anggota tim.</li>
</ol>

<h2>3. Menulis Steering Files & Repository Context untuk Agen</h2>
<p>Seorang *Context Engineer* ulung tahu bagaimana menyusun repositori agar agen AI dapat langsung bekerja dengan akurasi tinggi. Salah satu teknik standar tahun 2026 adalah pembuatan file pengarah (misal: <code>AGENTS.md</code> atau <code>.agentcontext</code>) di akar repositori.</p>

<h3>Contoh Format Steering File (<code>AGENTS.md</code>)</h3>
<pre><code># Repository Context & Engineering Guidelines

## Architecture Overview
- Framework: Bun 1.3 + ElysiaJS backend, Solid.js frontend monorepo.
- Database: PostgreSQL 19 using Drizzle ORM.
- Authentication: Better Auth with Scoped JWTs.

## Strict Code Standards
1. Never import standard Node.js 'fs' module directly; use 'Bun.file()' for binary/text I/O.
2. All database mutations MUST be wrapped in a transaction block with idempotency key checks.
3. Absolutely NO raw console.log in production modules; use the global OpenTelemetry logger.

## Verification Protocol
Before submitting any pull request:
1. Run \`bun test\` to ensure all unit tests pass.
2. Run \`bun run lint\` to verify type safety and formatting.
3. Ensure no images or <img> tags are injected into HTML output bodies.
</code></pre>

<h2>4. Menguasai System Verification: Menulis Test Suite Deterministik</h2>
<p>Agen AI hanya dapat memperbaiki kesalahannya sendiri jika Anda memberinya umpan balik yang jelas. Jika test suite Anda rapuh (flaky) atau membutuhkan waktu 45 menit untuk berjalan, agen akan mengalami kebuntuan (stuck loop).</p>

<blockquote style="border-left: 4px solid #f59e0b; padding-left: 1rem; color: #4b5563; margin: 1.5rem 0;">
  "Kebersihan dan kualitas test suite adalah pengali produktivitas terbesar bagi agen AI. Test suite yang cepat dan deterministik mengubah agen dari sekadar pemicu halusinasi menjadi mesin pengembang yang presisi."
</blockquote>

<h3>Contoh Verifier Script Sederhana di Bun</h3>
<pre><code>import { expect, test, describe } from "bun:test";

describe("Verification Suite for Order Processing Engine", () => {
  test("Order calculation must compute net price after discount correctly", () => {
    const itemPrice = 100000;
    const discountPercent = 10;
    const taxPercent = 11;

    const discountedPrice = itemPrice - (itemPrice * discountPercent) / 100;
    const finalPrice = discountedPrice + (discountedPrice * taxPercent) / 100;

    expect(finalPrice).toBe(99790);
  });
});
</code></pre>

<h2>5. Matriks Karir & Action Plan untuk Engineer 2026</h2>
<p>Berikut adalah jalur perkembangan karir (Career Progression Matrix) di era Agentic Engineering:</p>

<ul>
  <li><strong>Junior Engineer -> Context Associate:</strong> Menguasai pembuatan unit test, penulisan dokumentasi API machine-readable, dan verifikasi output agen.</li>
  <li><strong>Mid-Level -> System Verifier:</strong> Merancang loop pengujian otomatis, mengelola server MCP lokal, dan mengonfigurasi sandbox keamanan agen.</li>
  <li><strong>Senior Lead -> Multiplier Architect:</strong> Memimpin arsitektur sistem terdistribusi, menyusun strategi context governance enterprise, dan mengarsitekturkan workflow kawanan agen (agent swarms).</li>
</ul>`
      },
      "en": {
        "title": "2026 Software Engineer Career Guide: Transitioning from Code Writer to 'Context Engineer' & 'System Verifier' in the Agentic Coding Era",
        "excerpt": "Career advancement strategies for engineers in the 2026 agentic AI era. Master the 10 Frontier Engineering Principles, build verifiable codebases, author context steering files, and lead human-AI engineering teams.",
        "content": `<h2>1. Introduction: The New Software Engineering Reality in 2026</h2>
<p>The professional landscape for software engineers has changed permanently in 2026. The ability to manually write syntax quickly is no longer the primary differentiator between junior and senior engineers. With AI agents capable of generating thousands of clean lines of code in seconds, a software engineer's market value is now defined by their ability to <strong>architect systems, engineer domain context (Context Engineering), and verify system correctness (System Verification)</strong>.</p>
<p>This career guide is tailored to help you transition from a traditional *Code Writer* into a high-value **Context Engineer & System Verifier** in modern enterprise technology teams.</p>

<h2>2. 10 Core Frontier Engineering Principles of 2026</h2>
<p>Formulated by global technology leaders at AWS re:Invent and the AI Engineering Summit 2026, these 10 principles define the modern engineering mindset:</p>

<ol>
  <li><strong>You Are the Architect, Not the Typist:</strong> Define clear business intent, system constraints, and acceptance criteria; let agents handle syntax implementation.</li>
  <li><strong>Maximize Agent Autonomy:</strong> Assign large, well-scoped system tasks rather than micromanaging step-by-step chat prompts.</li>
  <li><strong>Build Codebases for Agents:</strong> Maintain clean architecture, unambiguous API contracts, and machine-readable steering files.</li>
  <li><strong>Deliver Fast Feedback Loops:</strong> Provide automated linters, deterministic tests, and local emulators so agents self-correct independently.</li>
  <li><strong>Direction & Intent Are Everything:</strong> Focus human intellect on architecture design, API boundaries, and business trade-offs.</li>
  <li><strong>Treat Code as Disposable:</strong> Regenerate underperforming modules rather than spending hours on manual refactoring.</li>
  <li><strong>Hold AI Output to Human Standards:</strong> Enforce automated fuzzing, security scanning, and unit tests on agent diffs.</li>
  <li><strong>Trust System Boundaries, Not Prompts:</strong> Secure agent actions through scoped IAM roles, ephemeral sandbox containers, and policy gateways.</li>
  <li><strong>Use Agents Across the Entire SDLC:</strong> Deploy specialized agents for PR triage, documentation, incident response, and performance tuning.</li>
  <li><strong>Continuously Tune Your Agent Harness:</strong> Share proven prompts, skills, and steering files across the organization.</li>
</ol>

<h2>3. Writing Steering Files & Repository Context for Agents</h2>
<p>A master *Context Engineer* structures repositories so AI agents immediately understand system conventions. Creating a standardized steering file (e.g., <code>AGENTS.md</code>) in the root directory is standard practice in 2026.</p>

<h3>Sample Steering File Format (<code>AGENTS.md</code>)</h3>
<pre><code># Repository Context & Engineering Guidelines

## Architecture Overview
- Framework: Bun 1.3 + ElysiaJS backend, Solid.js frontend monorepo.
- Database: PostgreSQL 19 using Drizzle ORM.
- Authentication: Better Auth with Scoped JWTs.

## Strict Code Standards
1. Never import standard Node.js 'fs' module directly; use 'Bun.file()' for binary/text I/O.
2. All database mutations MUST be wrapped in a transaction block with idempotency key checks.
3. Absolutely NO raw console.log in production modules; use the global OpenTelemetry logger.

## Verification Protocol
Before submitting any pull request:
1. Run \`bun test\` to ensure all unit tests pass.
2. Run \`bun run lint\` to verify type safety and formatting.
3. Ensure no images or <img> tags are injected into HTML output bodies.
</code></pre>

<h2>4. Mastering System Verification: Writing Deterministic Test Suites</h2>
<p>AI agents can only self-correct effectively when provided with immediate, unambiguous test signals. Brittle or slow test suites cause agents to stall or loop indefinitely.</p>

<blockquote style="border-left: 4px solid #f59e0b; padding-left: 1rem; color: #4b5563; margin: 1.5rem 0;">
  "Test suite speed and cleanliness are the ultimate productivity multipliers for AI agents. Deterministic, sub-second test suites transform agents from hallucination-prone tools into precision software engines."
</blockquote>

<h3>Sample Bun Verification Test</h3>
<pre><code>import { expect, test, describe } from "bun:test";

describe("Verification Suite for Order Processing Engine", () => {
  test("Order calculation must compute net price after discount correctly", () => {
    const itemPrice = 100000;
    const discountPercent = 10;
    const taxPercent = 11;

    const discountedPrice = itemPrice - (itemPrice * discountPercent) / 100;
    const finalPrice = discountedPrice + (discountedPrice * taxPercent) / 100;

    expect(finalPrice).toBe(99790);
  });
});
</code></pre>

<h2>5. Career Matrix & Action Plan for 2026 Engineers</h2>
<p>Below is the modern career progression matrix for engineers in the Agentic era:</p>

<ul>
  <li><strong>Junior Engineer -> Context Associate:</strong> Master unit test creation, machine-readable documentation, and agent output verification.</li>
  <li><strong>Mid-Level -> System Verifier:</strong> Architect automated feedback pipelines, manage local MCP context servers, and enforce sandbox boundaries.</li>
  <li><strong>Senior Lead -> Multiplier Architect:</strong> Lead high-throughput system architecture, define enterprise context governance, and orchestrate multi-agent swarms.</li>
</ul>`
      }
    }
  },
  {
    "categorySlug": "etika-wawasan-islam",
    "categoryName": "Etika & Wawasan Islam",
    "slug": "etika-amanah-sidq-tabligh-agentic-ai-semantic-schema",
    "coverImage": "https://images.unsplash.com/photo-1542831371-29b0f74f9713?q=80&w=1200&auto=format&fit=crop",
    "tags": [
      "Islamic Ethics",
      "Amanah",
      "Sidq",
      "Tabligh",
      "AI Governance",
      "Data Integrity",
      "Context Engineering"
    ],
    "translations": {
      "id": {
        "title": "Prinsip Amanah, Sidq, dan Tabligh dalam Era Agentic AI: Menyusun Context Schema, Kejujuran Informasi Data, dan Etika Akuntabilitas Otonom",
        "excerpt": "Pemikiran etika Islam dalam tata kelola teknologi 2026. Membedah pentingnya 'Context is the new schema' melalui nilai Amanah (integritas data), Sidq (kejujuran makna data), dan Tabligh (transparansi otonomi sistem AI).",
        "content": `<h2>1. Pendahuluan: Etika Islam di Tengah Otomasi Perangkat Lunak Otonom</h2>
<p>Kehadiran sistem Kecerdasan Buatan otonom (Agentic AI) pada tahun 2026 telah memberikan kemudahan luar biasa dalam memproses informasi dan mengambil keputusan secara otomatis. Namun, kebebasan yang diberikan kepada sistem AI untuk bertindak tanpa campur tangan manusia langsung melahirkan tantangan etis yang sangat krusial: <i>Siapakah yang bertanggung jawab atas kebenaran makna data dan keputusan yang diambil oleh agen otonom tersebut?</i></p>
<p>Dalam khazanah etika Islam, kepemimpinan dan pengelolaan sistem merupakan bentuk <strong>Amanah</strong> yang wajib dipertanggungjawabkan. Nilai-nilai kenabian seperti <strong>Amanah (Integritas & Kepercayaan)</strong>, <strong>Sidq (Kejujuran Makna & Kebenaran Data)</strong>, dan <strong>Tabligh (Transparansi Akuntabilitas)</strong> menyajikan fondasi etis yang sangat relevan untuk membimbing para engineer dan praktisi AI dalam membangun teknologi yang jujur, amanah, dan membawa kemaslahatan bagi masyarakat.</p>

<h2>2. Integrasi Nilai Sidq (Kejujuran) pada Lapisan Context Schema</h2>
<p>Salah satu fenomena kegagalan agen AI modern adalah timbulnya ketidakbenaran akibat salah penafsiran makna data (semantic mismatch). Ketika sebuah sistem menyatukan data pelanggan dari dua divisi yang memiliki kriteria berbeda tanpa definisi yang jelas, agen AI dapat menghasilkan laporan keuangan atau analitik yang menyesatkan namun tampak sangat meyakinkan.</p>

<blockquote style="border-left: 4px solid #059669; padding-left: 1rem; color: #4b5563; margin: 1.5rem 0;">
  "Rasulullah SAW bersabda: 'Hendaklah kalian berlaku jujur (Sidq), karena kejujuran itu membimbing kepada kebaikan...' (HR. Muslim). Dalam konteks rekayasa data 2026, Sidq diterjemahkan sebagai kewajiban memastikan setiap bidang data dan konteks bisnis didefinisikan secara jujur, akurat, dan tidak bermakna ganda."
</blockquote>

<p>Menerapkan prinsip <strong>Sidq</strong> dalam pengembangan AI berarti:</p>
<ul>
  <li><strong>Kejujuran Makna Data (Semantic Accuracy):</strong> Memastikan makna setiap kolom data (seperti <i>active user</i> atau <i>revenue</i>) dituliskan secara eksplisit dalam skema mesin-readable agar agen AI tidak memanipulasi fakta.</li>
  <li><strong>Menolak AI Slop & Halusinasi:</strong> Tidak membiarkan kode atau dokumen sampah yang tidak diverifikasi kebenarannya diterbitkan ke publik demi sekadar mengejar kuantitas.</li>
</ul>

<h2>3. Amanah dalam Pengelolaan Data & Batasan Otonomi Agen</h2>
<p>Prinsip <strong>Amanah</strong> menuntut para software engineer untuk menjaga keandalan, keamanan, dan privasi data pengguna yang dipercayakan kepada mereka. Memberikan agen AI akses tanpa batas ke repositori atau database produksi tanpa isolasi yang ketat merupakan bentuk pengabaian terhadap amanah.</p>

<h3>Penerapan Amanah pada Arsitektur AI Enterprise:</h3>
<ol>
  <li><strong>Isolasi Sandbox Mutlak:</strong> Memastikan agen AI berjalan dalam ruang eksekusi terisolasi dengan hak akses kredensial minimum (Principle of Least Privilege).</li>
  <li><strong>Perlindungan Privasi Pengguna:</strong> Data sensitif pengguna (PII) wajib dienkripsi dan disamarkan (anonymized) sebelum diproses oleh model kecerdasan buatan.</li>
  <li><strong>Verifikasi Bertahap:</strong> Keputusan kritikal yang berdampak pada finansial atau hak pengguna tetap memerlukan persetujuan manusia (*Human-in-the-Loop*) sebagai bentuk pertanggungjawaban amanah.</li>
</ol>

<h2>4. Tabligh: Transparansi & Akuntabilitas Terbuka</h2>
<p>Prinsip <strong>Tabligh</strong> (menyampaikan kebenaran secara transparan) mengarahkan agar sistem AI dirancang secara *explainable* dan transparan. Pengguna dan auditor harus dapat melacak dengan jelas bagaimana suatu keputusan AI diambil, log execution apa yang dijalankan, serta batasan apa yang diterapkan pada sistem.</p>

<h3>Matriks Penerapan Etika Islam dalam Agentic AI</h3>
<p>Berikut adalah tabel pemetaan etika Islam ke dalam standar rekayasa perangkat lunak modern:</p>

<ul>
  <li><strong>Sifat Sidq (Kejujuran):</strong> Diterjemahkan sebagai *Semantic Schema Validation* & pencegahan halusinasi data pada model AI.</li>
  <li><strong>Sifat Amanah (Kepercayaan):</strong> Diterjemahkan sebagai *Least Privilege Credentials*, Sandbox Security, dan perlindungan privasi data.</li>
  <li><strong>Sifat Tabligh (Transparansi):</strong> Diterjemahkan sebagai *Explainable AI Logging*, audit trail OpenTelemetry, dan transparansi batas otonomi.</li>
  <li><strong>Sifat Fathanah (Kecerdasan & Hikmah):</strong> Diterjemahkan sebagai pemilihan arsitektur efisien yang hemat daya dan berorientasi pada maslahat umum.</li>
</ul>

<h2>5. Kesimpulan & Checklist Etika bagi Software Engineer</h2>
<p>Sebagai engineer dan pimpinan teknologi Muslim, berikut adalah checklist etika yang wajib diterapkan dalam setiap proyek perangkat lunak dan AI:</p>

<ul>
  <li>✅ **Verifikasi Kebenaran Konteks (Sidq):** Pastikan definisi data jujur dan terstandarisasi sebelum diberikan kepada agen AI.</li>
  <li>✅ **Jaga Keamanan & Privasi Data (Amanah):** Jangan pernah membuka kredensial penuh atau data mentah pengguna ke agen tanpa sandbox.</li>
  <li>✅ **Transparansi Log & Traceability (Tabligh):** Sediakan audit trail transparan di mana setiap keputusan agen dapat dilacak sumbernya.</li>
  <li>✅ **Utamakan Maslahat Berkelanjutan (Fathanah):** Bangun sistem yang efisien, hemat sumber daya komputasi, dan memberikan dampak positif nyata bagi kehidupan manusia.</li>
</ul>`
      },
      "en": {
        "title": "Principles of Amanah, Sidq, and Tabligh in the Agentic AI Era: Structuring Context Schemas, Data Truthfulness, and Autonomous Accountability Ethics",
        "excerpt": "Islamic ethical discourse in 2026 technology governance. Analyzing 'Context is the new schema' through the virtues of Amanah (data integrity), Sidq (truthfulness of semantic meaning), and Tabligh (transparency of AI autonomy).",
        "content": `<h2>1. Introduction: Islamic Ethics Amid Autonomous Software Automation</h2>
<p>The rise of autonomous Artificial Intelligence systems (Agentic AI) throughout 2026 has introduced unprecedented speed in processing information and taking automated actions. However, granting software agents the authority to act without direct human intervention creates a vital ethical challenge: <i>Who bears ultimate responsibility for the truthfulness of data meanings and the automated actions taken by autonomous agents?</i></p>
<p>In Islamic ethics, stewardship over systems and governance is viewed as an <strong>Amanah (Sacred Trust)</strong>. Prophetic virtues such as <strong>Amanah (Integrity & Trustworthiness)</strong>, <strong>Sidq (Truthfulness in Meaning & Data Integrity)</strong>, and <strong>Tabligh (Transparency & Accountability)</strong> offer an enduring framework to guide engineers in building honest, responsible, and beneficial AI technology.</p>

<h2>2. Integrating Sidq (Truthfulness) into Semantic Context Schemas</h2>
<p>A primary failure mode of AI agents involves subtle misinterpretations of data meanings (semantic mismatch). When an agent joins customer datasets from different departments without explicit semantic definitions, it can confidently output misleading financial reports that appear structurally valid.</p>

<blockquote style="border-left: 4px solid #059669; padding-left: 1rem; color: #4b5563; margin: 1.5rem 0;">
  "Prophet Muhammad (PBUH) stated: 'Adhere strictly to truthfulness (Sidq), for truthfulness leads to righteousness...' (Sahih Muslim). In 2026 data engineering, Sidq translates to the imperative of defining every data field and business context explicitly, truthfully, and without ambiguity."
</blockquote>

<p>Applying the principle of <strong>Sidq</strong> in AI engineering requires:</p>
<ul>
  <li><strong>Truthfulness of Semantic Meaning:</strong> Explicitly codifying business terms (such as <i>active user</i> or <i>net revenue</i>) inside machine-readable context schemas so agents never distort reality.</li>
  <li><strong>Rejecting AI Slop & Hallucinations:</strong> Refusing to publish unverified AI-generated content purely to inflate metrics.</li>
</ul>

<h2>3. Amanah in Data Governance & Agent Boundary Scoping</h2>
<p>The principle of <strong>Amanah</strong> demands software engineers safeguard user data privacy and system stability. Granting AI agents unrestricted access to production databases or root systems without strict sandboxing violates this trust.</p>

<h3>Applying Amanah to Enterprise AI Architecture:</h3>
<ol>
  <li><strong>Strict Infrastructure Sandboxing:</strong> Enforcing agent execution inside isolated environments with least-privilege credentials.</li>
  <li><strong>User Privacy Protection:</strong> Anonymizing and encrypting personally identifiable information (PII) before LLM processing.</li>
  <li><strong>Staged Verification:</strong> Requiring human sign-off (*Human-in-the-Loop*) for high-stakes financial or legal actions.</li>
</ol>

<h2>4. Tabligh: Transparency & Explainable Audit Trails</h2>
<p>The virtue of <strong>Tabligh</strong> (transparently delivering truth) guides developers to build *explainable* AI architectures. Stakeholders and auditors must be capable of tracing how decisions were generated, what execution logs were triggered, and what boundaries were enforced.</p>

<h3>Islamic Ethics Mapping for Agentic Engineering</h3>
<p>Below is a functional mapping of Islamic ethical virtues to modern software engineering standards:</p>

<ul>
  <li><strong>Sidq (Truthfulness):</strong> Implemented as *Semantic Schema Validation* & hallucination prevention.</li>
  <li><strong>Amanah (Trustworthiness):</strong> Implemented as *Least Privilege Credentials*, Sandbox Security, and Data Privacy Enclosures.</li>
  <li><strong>Tabligh (Transparency):</strong> Implemented as *Explainable AI Logging*, OpenTelemetry Audit Trails, and System Limits Transparency.</li>
  <li><strong>Fathanah (Wisdom & Excellence):</strong> Implemented as resource-efficient, low-carbon computing architectures designed for societal benefit.</li>
</ul>

<h2>5. Summary & Engineer's Ethical Checklist</h2>
<p>As Muslim engineers and technology leaders, implement this ethical checklist across all software initiatives:</p>

<ul>
  <li>✅ **Context Validation (Sidq):** Ensure data definitions are truthful and standardized before exposing them to AI agents.</li>
  <li>✅ **Data Security & Privacy (Amanah):** Never expose root credentials or unencrypted user data to un-sandboxed agents.</li>
  <li>✅ **Transparent Logging (Tabligh):** Maintain open OpenTelemetry audit trails for every autonomous agent execution.</li>
  <li>✅ **Sustainable Computing (Fathanah):** Build resource-efficient software architectures that deliver tangible human value.</li>
</ul>`
      }
    }
  }
]

  console.log(`Preparing to publish ${articlesData.length} articles...`)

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
