import { db } from "./index"
import { blogCategories, blogs, users } from "./schema"
import { eq } from "drizzle-orm"

async function main() {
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

  console.log("Categories initialized:", Array.from(categoryMap.entries()))

  // Helper function to calculate reading time
  const computeReadingMinutes = (html: string): number => {
    const plain = html.replace(/<[^>]+>/g, " ").trim()
    const words = plain ? plain.split(/\s+/).length : 0
    return Math.max(1, Math.round(words / 200))
  }

  // 3. Articles Data Definition
  const articlesData = [
    {
      categorySlug: "teknologi-coding",
      categoryName: "Teknologi & Coding",
      slug: "triopoly-javascript-runtime-2026-bun-node-deno",
      coverImage: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=1200&auto=format&fit=crop",
      tags: ["TypeScript", "Bun", "Node.js", "Deno", "System Architecture"],
      translations: {
        id: {
          title: "Triopoli JavaScript Runtime 2026: Strategi Memilih Antara Bun 1.3, Node.js 24, dan Deno 2",
          excerpt: "Analisis komparatif mendalam mengenai lanskap runtime JavaScript 2026. Bagaimana Bun 1.3, Node.js 24 LTS, dan Deno 2 mendefinisikan ulang arsitektur sistem backend, eksekusi native TypeScript, dan efisiensi cloud compute.",
          content: `<h2>Persaingan Ekosistem Backend JavaScript di Tahun 2026</h2>
<p>Selama lebih dari lima belas tahun, ekosistem JavaScript server-side didominasi penuh oleh <strong>Node.js</strong>. Namun pada tahun 2026, lanskap pengembang telah berubah secara fundamental menjadi triopoli kompetitif yang sehat antara <strong>Node.js 24 LTS</strong>, <strong>Deno 2</strong>, dan <strong>Bun 1.3</strong>. Ketiga platform ini mendorong batas performa sistem, developer experience (DX), dan efisiensi cloud compute ke tingkat yang belum pernah dicapai sebelumnya.</p>

<h2>Matriks Komparasi Utama & Arsitektur Internal</h2>
<p>Memahami perbedaan mendasar dari engine dan arsitektur internal adalah kunci dalam menentukan infrastruktur aplikasi enterprise modern:</p>
<ul>
  <li><strong>Bun 1.3 (Zig + JavaScriptCore):</strong> Menggunakan engine WebKit/Safari dengan model 4-tier JIT (LLInt, Baseline, DFG, dan FTL). Memiliki keunggulan ekstrem pada kecepatan cold-start (~11 ms), throughput HTTP/JSON hingga 2.3x lebih tinggi dari V8, serta manajer paket native yang menginstal dependensi 5x hingga 10x lebih cepat melalui SQLite lockfile dan Copy-on-Write hardlinks.</li>
  <li><strong>Deno 2 (Rust + V8):</strong> Berfokus pada zero-trust security sandbox, ekosistem terpadu (native linter, formatter, test runner), dan JSR (JavaScript Registry). Deno 2 memberikan kompatibilitas penuh terhadap modul npm tanpa mengorbankan keamanan berbasis izin granular.</li>
  <li><strong>Node.js 24 LTS (C++ + V8):</strong> Tetap menjadi standar emas untuk sistem skala enterprise yang membutuhkan ekosistem modul C++ native (N-API), dukungan vendor APM komersial secara penuh, dan stabilitas jangka panjang yang teruji.</li>
</ul>

<h2>Keuntungan Eksekusi Native TypeScript</h2>
<p>Salah satu pencapaian terbesar tahun 2026 adalah eliminasi friksi transpilasi TypeScript. Baik Bun maupun Deno mengeksekusi berkas <code>.ts</code> secara native tanpa perlu toolchain tambahan seperti <code>tsc</code> atau <code>ts-node</code>. Node.js 24 pun mendukung fitur type-stripping native yang meminimalkan overhead pembangun proyek.</p>

<pre><code>// Contoh HTTP Server Berkinerja Tinggi pada Bun 1.3
const server = Bun.serve({
  port: 3000,
  fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/api/health") {
      return Response.json({ status: "ok", timestamp: Date.now() });
    }
    return new Response("High-Performance Bun Runtime", { status: 200 });
  },
});

console.log(\`Server berjalan di port \${server.port}\`);</code></pre>

<h2>Panduan Keputusan Arsitektur</h2>
<ol>
  <li><strong>Pilih Bun 1.3:</strong> Jika fokus utama Anda adalah developer velocity, eksekusi mikroservis throughput tinggi, alat CLI berkecepatan tinggi, dan optimasi biaya serverless cold boot.</li>
  <li><strong>Pilih Deno 2:</strong> Jika aplikasi Anda menangani kode untrusted multi-tenant, membutuhkan standar keamanan fintech/healthcare, atau menginginkan zero-config toolchain.</li>
  <li><strong>Pilih Node.js 24 LTS:</strong> Jika Anda mengelola sistem enterprise legacy, mengandalkan addon native C++, atau memerlukan jaminan kompatibilitas library npm 100%.</li>
</ol>`
        },
        en: {
          title: "The 2026 JavaScript Runtime Triopoly: Choosing Between Bun 1.3, Node.js 24, and Deno 2",
          excerpt: "A deep-dive comparative analysis of the 2026 JavaScript runtime ecosystem. How Bun 1.3, Node.js 24 LTS, and Deno 2 redefine backend system architecture, native TypeScript execution, and cloud compute efficiency.",
          content: `<h2>The Backend JavaScript Landscape in 2026</h2>
<p>For over fifteen years, server-side JavaScript was strictly dominated by <strong>Node.js</strong>. By 2026, however, the developer landscape has fundamentally shifted into a healthy competitive triopoly between <strong>Node.js 24 LTS</strong>, <strong>Deno 2</strong>, and <strong>Bun 1.3</strong>. These three platforms actively push the boundaries of systems performance, developer experience (DX), and cloud compute efficiency.</p>

<h2>Architectural Matrix & Engine Deep Dive</h2>
<p>Understanding the core engine choices is paramount for architects designing modern enterprise applications:</p>
<ul>
  <li><strong>Bun 1.3 (Zig + JavaScriptCore):</strong> Powered by Safari's JavaScriptCore with a four-tier JIT compilation model (LLInt, Baseline, DFG, and FTL). It delivers ultra-fast cold boot times (~11 ms), 2.3x higher HTTP/JSON throughput than standard V8 setups, and a native package manager that resolves trees 5x to 10x faster via SQLite lockfiles and Copy-on-Write hardlinks.</li>
  <li><strong>Deno 2 (Rust + V8):</strong> Focuses on zero-trust security sandboxing, a unified toolchain (native linter, formatter, test runner), and JSR (The JavaScript Registry). Deno 2 brings seamless npm compatibility alongside granular permission-based security controls.</li>
  <li><strong>Node.js 24 LTS (C++ + V8):</strong> Remains the gold standard for large-scale enterprise applications requiring native C++ bindings (N-API), full commercial APM vendor integration, and battle-tested multi-decade stability.</li>
</ul>

<h2>The Native TypeScript Revolution</h2>
<p>A major milestone in 2026 is the complete elimination of transpilation friction. Both Bun and Deno parse and execute <code>.ts</code> files directly out of the box without requiring separate build steps or wrappers. Node.js 24 also ships native type-stripping features to streamline production deployments.</p>

<pre><code>// Example High-Throughput HTTP Server in Bun 1.3
const server = Bun.serve({
  port: 3000,
  fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/api/health") {
      return Response.json({ status: "ok", timestamp: Date.now() });
    }
    return new Response("High-Performance Bun Runtime", { status: 200 });
  },
});

console.log(\`Server listening on port \${server.port}\`);</code></pre>

<h2>Architectural Decision Matrix</h2>
<ol>
  <li><strong>Select Bun 1.3:</strong> When developer velocity, high-throughput microservices, fast CLI tools, and minimal cold-start cloud billings are your top priorities.</li>
  <li><strong>Select Deno 2:</strong> When compliance, multi-tenant untrusted execution, and zero-config TypeScript environments are paramount.</li>
  <li><strong>Select Node.js 24 LTS:</strong> When operating mission-critical legacy enterprise systems with extensive C++ native addons and long-term vendor guarantees.</li>
</ol>`
        }
      }
    },
    {
      categorySlug: "artificial-intelligence",
      categoryName: "Artificial Intelligence",
      slug: "arsitektur-agentic-ai-multi-agent-orchestration-mcp-2026",
      coverImage: "https://images.unsplash.com/photo-1677442136019-21780efad99a?q=80&w=1200&auto=format&fit=crop",
      tags: ["Artificial Intelligence", "Agentic AI", "LLM", "Multi-Agent", "MCP"],
      translations: {
        id: {
          title: "Arsitektur Agentic AI 2026: Dari Single-Prompt LLM Menuju Multi-Agent Orchestration & Model Context Protocol",
          excerpt: "Evolusi kecerdasan buatan dari asisten pasif menjadi sistem otonom berbasis agen. Pembahasan komprehensif mengenai pola orkestrasi multi-agen, memori terintegrasi, dan interoperabilitas protokol MCP.",
          content: `<h2>Pergeseran Paradigma Kecerdasan Buatan di Tahun 2026</h2>
<p>Perkembangan sistem Artificial Intelligence pada tahun 2026 tidak lagi berpusat pada sekadar instruksi single-prompt atau chat pasif. Industri telah memasuki era <strong>Agentic AI</strong>—sistem otonom yang mampu mempersepsikan konteks lingkungan, mendekonstruksi masalah kompleks menjadi langkah-langkah terstruktur, mengeksekusi alat bantu (tools), dan melakukan penyesuaian mandiri secara berkelanjutan.</p>

<h2>Komponen Utama Arsitektur Agen Otonom</h2>
<p>Berdasarkan riset dan implementasi sistem skala produksi di tahun 2026, arsitektur Agentic AI yang tangguh terdiri atas empat pilar utama:</p>
<ul>
  <li><strong>Core Decision Policy (Frontier LLM):</strong> Otak utama yang bertugas merencanakan (planning), mendekomposisi tugas, dan mengevaluasi hasil eksekusi (self-reflection).</li>
  <li><strong>Integrated Memory System:</strong> Kombinasi short-term context window dan long-term vector/graph store untuk menjaga konsistensi state dan keputusan antarsesi.</li>
  <li><strong>Model Context Protocol (MCP) & Tooling APIs:</strong> Standar komunikasi terbuka yang memungkinkan agen terhubung secara aman dengan basis data, terminal CLI, API internal, dan browser web.</li>
  <li><strong>Governance & Human-in-the-Loop (HITL):</strong> Batasan akses (least agency) dan checkpoint konfirmasi manusia untuk tindakan sensitif seperti transaksi finansial atau deploy produksi.</li>
</ul>

<h2>Pola Orkestrasi Multi-Agen (Multi-Agent Orchestration)</h2>
<p>Alih-alih membebankan seluruh alur kerja pada satu model tunggal, arsitektur modern membagi tugas kepada agen-agen terspesialisasi:</p>

<pre><code>// Contoh Logika Orkestrasi Multi-Agen (Pseudo-Code TypeScript)
interface AgentTask {
  id: string;
  role: "Researcher" | "Coder" | "Auditor";
  payload: Record<string, unknown>;
}

async function runWorkflow(input: string) {
  const planner = new PlanningAgent();
  const tasks = await planner.decompose(input);
  
  for (const task of tasks) {
    const executor = AgentFactory.get(task.role);
    const result = await executor.execute(task);
    await MemoryStore.commit(task.id, result);
  }
}</code></pre>

<h2>Tantangan Evaluasi dan Observabilitas</h2>
<ol>
  <li><strong>Long-Horizon Compound Failures:</strong> Kesalahan kecil pada langkah awal dapat terakumulasi menjadi kegagalan fatal di akhir alur kerja. Solusinya adalah evaluasi berkala per sub-tugas.</li>
  <li><strong>Latency & Cost Optimization:</strong> Menggabungkan model frontier berukuran besar untuk perencanaan awal dengan model yang lebih efisien untuk eksekusi rutin.</li>
</ol>`
        },
        en: {
          title: "Agentic AI Architecture in 2026: From Single-Prompt LLMs to Multi-Agent Orchestration & Model Context Protocol",
          excerpt: "The evolution of artificial intelligence from passive chat assistants to autonomous agentic systems. A comprehensive look at multi-agent orchestration patterns, integrated memory, and MCP protocol interoperability.",
          content: `<h2>The Paradigm Shift in Artificial Intelligence for 2026</h2>
<p>AI advancement in 2026 has moved far beyond simple single-prompt text generation and passive chat widgets. The industry has fully entered the era of <strong>Agentic AI</strong>—autonomous systems capable of perceiving environmental context, breaking complex objectives into structured sub-tasks, leveraging external tools, and executing self-correcting loops.</p>

<h2>Core Architectural Substrate of Autonomous Agents</h2>
<p>Based on production benchmarks and research in 2026, enterprise-grade Agentic AI relies on four foundational pillars:</p>
<ul>
  <li><strong>Core Decision Policy (Frontier LLMs):</strong> The reasoning engine responsible for multi-step planning, task decomposition, and self-reflection.</li>
  <li><strong>Integrated Memory Subsystem:</strong> A hybrid combination of expanded short-term context windows and long-term vector/graph stores ensuring durable cross-session context.</li>
  <li><strong>Model Context Protocol (MCP) & Tooling APIs:</strong> Standardized open protocols allowing agents to safely inspect repositories, query SQL databases, invoke REST APIs, and drive browser automation.</li>
  <li><strong>Governance & Human-in-the-Loop (HITL):</strong> Enforced least-agency permissions and mandatory approval checkpoints for high-risk operations such as financial transactions or production deployments.</li>
</ul>

<h2>Multi-Agent Orchestration Topologies</h2>
<p>Rather than overburdening a single monolithic model, modern architectures delegate tasks across specialized role-based agents:</p>

<pre><code>// Example Multi-Agent Orchestration Flow (TypeScript Pseudo-Code)
interface AgentTask {
  id: string;
  role: "Researcher" | "Coder" | "Auditor";
  payload: Record<string, unknown>;
}

async function runWorkflow(input: string) {
  const planner = new PlanningAgent();
  const tasks = await planner.decompose(input);
  
  for (const task of tasks) {
    const executor = AgentFactory.get(task.role);
    const result = await executor.execute(task);
    await MemoryStore.commit(task.id, result);
  }
}</code></pre>

<h2>Evaluation & Operational Challenges</h2>
<ol>
  <li><strong>Long-Horizon Compound Failures:</strong> Minor errors in early planning stages compound over extended steps. Continuous task evaluation is required to prevent failure cascades.</li>
  <li><strong>Model Routing & Cost Efficiency:</strong> Dynamically routing routine execution steps to smaller, faster models while reserving frontier LLMs for high-level planning.</li>
</ol>`
        }
      }
    },
    {
      categorySlug: "berita-trending-transformasi-digital",
      categoryName: "Berita Trending & Transformasi Digital",
      slug: "transformasi-digital-industri-2026-tantangan-integrasi-dan-grid-compute",
      coverImage: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1200&auto=format&fit=crop",
      tags: ["Digital Transformation", "Cloud Compute", "AI Infrastructure", "5G", "Enterprise Tech"],
      translations: {
        id: {
          title: "Laporan Transformasi Digital 2026: Investasi Masif AI & 5G di Tengah Hambatan Modernisasi Legacy System",
          excerpt: "Riset global terbaru menunjukkan perusahaan mengalokasikan 9.6% pendapatan untuk transformasi digital. Temukan strategi meminimalkan friksi integrasi sistem legacy dan keterbatasan infrastruktur energi data center.",
          content: `<h2>Potret Lanskap Transformasi Digital Global 2026</h2>
<p>Berdasarkan survei industri global tahun 2026 terhadap ribuan pemimpin teknologi enterprise, organisasi di seluruh dunia mengalokasikan rata-rata <strong>9.6% dari pendapatan tahunan</strong> untuk inisiatif transformasi digital. Sektor jasa keuangan, manufaktur, dan energi memimpin tingkat alokasi dana terbesar dengan target pengembalian investasi (ROI) melebihi 200% dalam periode jangka panjang.</p>

<h2>Teknologi Prioritas: Kecerdasan Buatan dan Jaringan 5G</h2>
<p>Pengeluaran terbesar difokuskan pada dua teknologi utama:</p>
<ul>
  <li><strong>Artificial Intelligence (19% alokasi anggaran):</strong> Integrasi agen kecerdasan buatan dalam alur kerja operasional, otomatisasi layanan pelanggan, dan pemeliharaan prediktif.</li>
  <li><strong>5G & Private Connectivity (16% alokasi anggaran):</strong> Jaringan seluler privat yang mendukung mobilitas perangkat industri, robotik di pabrik (dark factories), dan otomatisasi logistik.</li>
  <li><strong>Cybersecurity (Prioritas Keamanan):</strong> Keamanan siber menjadi pertahanan mendasar yang paling banyak diimplementasikan di semua sektor industri untuk menangkal ancaman zero-day berbasis AI.</li>
</ul>

<h2>Dua Hambatan Utama: Sistem Legacy dan Krisis Energi Data Center</h2>
<p>Meskipun komitmen investasi sangat tinggi, sebanyak 94% perusahaan melaporkan kendala eksekusi di lapangan:</p>
<ol>
  <li><strong>Kompleksitas Integrasi Sistem Legacy (39% perusahaan):</strong> Mengintegrasikan solusi AI modern dengan database dan infrastruktur arsitektur lama terbukti menjadi penyebab utama penundaan proyek.</li>
  <li><strong>Keterbatasan Pasokan Listrik Data Center:</strong> Lonjakan pemrosesan AI (inference) menciptakan beban ekstrem pada jaringan listrik global. Waktu tunggu pemasangan transformator daya kini mencapai lebih dari dua tahun di beberapa wilayah.</li>
</ol>

<h2>Rekomendasi Strategis bagi Pemimpin Teknologi</h2>
<p>Untuk memaksimalkan nilai transformasi digital, organisasi disarankan mengadopsi pendekatan modular melalui arsitektur microservices berbasis API standar, menerapkan data governance yang konsisten, serta mengoptimalkan efisiensi energi workloads AI.</p>`
        },
        en: {
          title: "2026 Digital Transformation Outlook: Massive AI & 5G Investment Amid Legacy System Integration Hurdles",
          excerpt: "Latest global research reveals enterprises committing 9.6% of revenues to digital transformation. Discover strategies to bypass legacy integration friction and data center power grid constraints.",
          content: `<h2>Global Digital Transformation Landscape in 2026</h2>
<p>According to comprehensive global enterprise research in 2026, organizations worldwide are committing an average of <strong>9.6% of annual revenues</strong> toward digital transformation initiatives. Financial services, manufacturing, and energy sectors lead investment tables, targeting returns on investment (ROI) exceeding 200% over the next decade.</p>

<h2>Technology Spending Priorities: AI and 5G Infrastructure</h2>
<p>Enterprise capital expenditure is concentrated across key technology domains:</p>
<ul>
  <li><strong>Artificial Intelligence (19% of spending):</strong> Embedding agentic workflows into operational processes, customer service automation, and predictive industrial analytics.</li>
  <li><strong>5G & Private Networks (16% of spending):</strong> Deploying low-latency private connectivity to power autonomous mobile robots, factory logistics, and smart grid automation.</li>
  <li><strong>Cybersecurity:</strong> Modern cyber defense remains the single most deployed technology area across all verticals to combat AI-accelerated zero-day exploits.</li>
</ul>

<h2>The Dual Barriers: Legacy Friction & Power Grid Bottlenecks</h2>
<p>Despite high commitment levels, 94% of enterprise leaders report significant implementation obstacles:</p>
<ol>
  <li><strong>Legacy System Integration Complexity (39% of enterprises):</strong> Bridging state-of-the-art AI systems with deeply entrenched legacy databases creates substantial operational friction.</li>
  <li><strong>Data Center Compute & Grid Capacity Constraints:</strong> The surge in AI inference workloads is straining regional power grids. Power transformer lead times now exceed two years in major data center hubs worldwide.</li>
</ol>

<h2>Strategic Recommendations for Technology Leaders</h2>
<p>To successfully capture transformation returns, tech leaders must prioritize API-driven modular architectures, establish clear cross-border data governance, and optimize AI workload inference efficiency per watt.</p>`
        }
      }
    },
    {
      categorySlug: "edukasi-karir-software-engineer",
      categoryName: "Edukasi & Karir Software Engineer",
      slug: "navigasi-karir-software-engineer-era-agentic-coding-2026",
      coverImage: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=1200&auto=format&fit=crop",
      tags: ["Software Engineering", "Career Development", "Agentic Coding", "System Design", "Engineering Leadership"],
      translations: {
        id: {
          title: "Evolusi Peran Software Engineer di Era Agentic Coding: Dari Synthesizer Kode Menjadi Context Architect",
          excerpt: "Saat AI CLI dan autonomous coding agents menangani generasi sintaksis rutin, bagaimana software engineer mengembangkan nilai strategis melalui arsitektur sistem, konteks domain, dan evaluasi kualitas.",
          content: `<h2>Perubahan Paradigma Pemrograman di Tahun 2026</h2>
<p>Kehadiran alat bantu pengodean berbasis agen seperti Claude Code, OpenAI Codex, dan CLI developer tools telah mengubah dinamika pekerjaan software engineer secara drastis. Penulisan sintaksis rutin, boilerplate, dan pembuatan fungsi dasar kini dapat diselesaikan oleh agen AI dalam hitungan detik.</p>

<h2>Pergeseran Peran: Dari Coders Menjadi Context Architects</h2>
<p>Agar tetap relevan dan memiliki nilai tawar tinggi di industri, engineer tidak lagi dinilai dari jumlah baris kode (Lines of Code) yang dihasilkan, melainkan dari kemampuan mereka dalam:</p>
<ul>
  <li><strong>Context Engineering & System Design:</strong> Merancang batas modul, menentukan kontrak API yang bersih, dan menyediakan konteks arsitektural yang presisi agar agen AI dapat bekerja secara akurat.</li>
  <li><strong>Quality Evaluation & Verification:</strong> Melakukan audit keamanan, mendeteksi edge cases yang terlewat oleh AI, dan memastikan keandalan sistem melalui strategi testing komprehensif.</li>
  <li><strong>Business Domain Alignment:</strong> Menguji apakah solusi teknis yang dibangun benar-benar menjawab permasalahan bisnis dan kebutuhan pengguna akhir.</li>
</ul>

<h2>Skillset Wajib Software Engineer Modern</h2>
<ol>
  <li><strong>Sistem Terdistribusi & Performa:</strong> Memahami cara kerja database, pengolahan memori, concurrency, dan pembaruan arsitektur runtime.</li>
  <li><strong>Keamanan & Pengujian Kode:</strong> Menguasai prinsip-prinsip DevSecOps, penanganan celah keamanan (vulnerabilities), dan refactoring kode secara aman.</li>
  <li><strong>Komunikasi & Kepemimpinan Teknis:</strong> Kemampuan menyampaikan keputusan arsitektur secara efektif kepada pemangku kepentingan lintas divisi.</li>
</ol>

<pre><code>// Mental Model Baru Software Engineer 2026:
// Old Flow: Problem -> Write Code -> Test -> Deploy
// New Flow: Problem -> Design Architecture & Context -> Prompt/Agent -> Verify & Audit -> Deploy</code></pre>`
        },
        en: {
          title: "Navigating a Software Engineering Career in the Agentic Coding Era: From Code Synthesizer to Context Architect",
          excerpt: "As AI CLI tools and autonomous coding agents take over routine syntax generation, how software engineers can build strategic leverage through system architecture, domain context, and rigorous code evaluation.",
          content: `<h2>The Changing Nature of Software Development in 2026</h2>
<p>The rapid adoption of agentic coding tools, specialized AI CLIs, and autonomous repositories agents has permanently reshaped software engineering. Routine syntax creation, boilerplate generation, and standard unit testing are now handled seamlessly by AI agents within seconds.</p>

<h2>The Career Shift: From Code Synthesizer to Context Architect</h2>
<p>To thrive in 2026, software engineers are no longer evaluated by raw volume of code produced. Instead, professional leverage comes from three core capabilities:</p>
<ul>
  <li><strong>Context Engineering & System Design:</strong> Architecting clean domain boundaries, designing robust API contracts, and feeding precise architectural context into AI agents.</li>
  <li><strong>Code Audit & Edge-Case Verification:</strong> Evaluating generated code for subtle security flaws, memory leaks, and edge-case failures that automated models miss.</li>
  <li><strong>Business Domain Mastery:</strong> Ensuring technical solutions directly solve underlying commercial and user needs effectively.</li>
</ul>

<h2>Essential Skills for the Modern Software Engineer</h2>
<ol>
  <li><strong>Distributed Systems & Performance:</strong> Deep understanding of concurrency models, database indexing, caching strategies, and runtime memory mechanics.</li>
  <li><strong>Security & Defensive Engineering:</strong> Mastery over DevSecOps practices, vulnerability mitigations, and safe automated refactoring.</li>
  <li><strong>Technical Leadership & Communication:</strong> Articulating complex technical trade-offs to business stakeholders clearly.</li>
</ol>

<pre><code>// The Modern Software Engineer Workflow in 2026:
// Legacy Model: Problem -> Write Code -> Test -> Deploy
// 2026 Model: Problem -> Architect System & Context -> Agentic Generation -> Audit & Validate -> Deploy</code></pre>`
        }
      }
    },
    {
      categorySlug: "etika-wawasan-islam",
      categoryName: "Etika & Wawasan Islam",
      slug: "etika-kejujuran-dan-amanah-dalam-pengembangan-sistem-digital",
      coverImage: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=1200&auto=format&fit=crop",
      tags: ["Etika Teknologi", "Amanah", "Khazanah Islam", "Data Privacy", "Professional Ethics"],
      translations: {
        id: {
          title: "Prinsip Amanah dan Kejujuran (Sidq) dalam Rekayasa Perangkat Lunak dan Pengelolaan Data Digital",
          excerpt: "Mengkaji nilai-nilai etika Islam dalam industri teknologi modern. Mengapa transparansi algoritma, perlindungan privasi data pengguna, dan integritas kode merupakan bentuk penegakan amanah profesional.",
          content: `<h2>Tanggung Jawab Etis di Era Digital</h2>
<p>Dalam era digital yang didorong oleh otomatisasi dan kecerdasan buatan, teknologi bukan sekadar alat netral tanpa nilai. Setiap baris kode yang ditulis, setiap arsitektur data yang dirancang, dan setiap keputusan sistem memiliki dampak nyata terhadap kehidupan manusia. Oleh karena itu, prinsip-prinsip etika dan moral menjadi fondasi yang sangat vital bagi para pengembang perangkat lunak.</p>

<h2>Nilai Amanah (Trustworthiness) dalam Pengelolaan Data</h2>
<p>Dalam ajaran Islam, <strong>Amanah</strong> adalah konsep sentral yang mencakup kewajiban menjaga dan menunaikan hak-hak yang dipercayakan kepada seseorang. Dalam konteks rekayasa sistem digital:</p>
<ul>
  <li><strong>Perlindungan Privasi Data:</strong> Mengelola data pribadi pengguna (User Data) dengan standar keamanan tinggi merupakan bentuk penegakan amanah. Menyalahgunakan data untuk keuntungan sepihak tanpa izin adalah pelanggaran kepercayaan.</li>
  <li><strong>Integritas Kode dan Bebas dari Malicious Intent:</strong> Memastikan perangkat lunak bebas dari celah sengaja (backdoor) atau algoritma manipulatif yang merugikan pengguna.</li>
</ul>

<h2>Kejujuran (Sidq) dalam Pengujian dan Transparansi Sistem</h2>
<p>Sifat <strong>Sidq</strong> (kejujuran dan integritas) menuntut transparansi dalam menyampaikan performa aplikasi dan hasil pengujian teknis. Menguji sistem secara jujur, melaporkan bug tanpa menyembunyikannya, dan tidak merekayasa metrik performa adalah cerminan dari profesionalisme beretika.</p>

<pre><code>"Sesungguhnya Allah menyuruh kamu menyampaikan amanat kepada yang berhak menerimanya, dan (menyuruh kamu) apabila menetapkan hukum di antara manusia supaya kamu menetapkan dengan adil." (QS. An-Nisa: 58)</code></pre>

<h2>Penerapan Praktis Etika Profesi Software Engineer</h2>
<ol>
  <li><strong>Desain Berbasis Privasi (Privacy by Design):</strong> Mengumpulkan hanya data yang benar-benar dibutuhkan (data minimization) dan mengamankannya dengan enkripsi yang kuat.</li>
  <li><strong>Transparansi Algoritma AI:</strong> Menjelaskan batas kemampuan dan potensi bias pada model kecerdasan buatan secara terbuka dan bertanggung jawab.</li>
  <li><strong>Niat Kerja Sebagai Ibadah:</strong> Menjadikan profesi sebagai bentuk kontribusi positif yang memberi manfaat luas bagi masyarakat.</li>
</ol>`
        },
        en: {
          title: "Principles of Amanah (Trustworthiness) and Integrity (Sidq) in Software Engineering and Data Management",
          excerpt: "Examining Islamic ethical values in the modern tech industry. Why algorithmic transparency, user data privacy, and code integrity represent the fulfillment of professional trust.",
          content: `<h2>Ethical Responsibility in the Digital Era</h2>
<p>In an increasingly automated, AI-driven world, software technology is not merely a neutral set of tools. Every line of code written, database schema architected, and system decision deployed carries real-world impact. Consequently, strong moral and ethical principles are vital foundations for software engineers and technology leaders.</p>

<h2>The Principle of Amanah (Trustworthiness) in Data Governance</h2>
<p>In Islamic ethics, <strong>Amanah</strong> represents the sacred duty to honor and safeguard responsibilities entrusted to an individual. Within software engineering, this manifests in several key practices:</p>
<ul>
  <li><strong>User Data Privacy & Security:</strong> Safeguarding personal user data through robust encryption and strict access controls is a direct fulfillment of professional trust. Exploiting user data without consent violates ethical boundaries.</li>
  <li><strong>Code Integrity & Absence of Malicious Intent:</strong> Ensuring applications are free from intentional backdoors, hidden telemetry abuse, or dark UX patterns designed to manipulate users.</li>
</ul>

<h2>Integrity (Sidq) in Testing and Algorithmic Transparency</h2>
<p>The virtue of <strong>Sidq</strong> (truthfulness and honesty) demands absolute transparency when reporting benchmark results, security vulnerabilities, and testing coverage. Honest engineers communicate system limitations openly rather than fabricating metrics.</p>

<pre><code>"Indeed, Allah commands you to render trusts to whom they are due and when you judge between people to judge with justice." (Surah An-Nisa 4:58)</code></pre>

<h2>Practical Guidelines for Ethical Engineering</h2>
<ol>
  <li><strong>Privacy by Design:</strong> Enforcing strict data minimization—collecting only what is necessary and keeping user records encrypted at rest and in transit.</li>
  <li><strong>AI Transparency & Responsible Deployment:</strong> Publicly documenting model limitations and mitigating algorithmic biases.</li>
  <li><strong>Engineering as a Noble Service:</strong> Approaching software engineering as a meaningful, beneficial endeavor that positively serves humanity.</li>
</ol>`
        }
      }
    }
  ]

  // 4. Upsert Articles into PostgreSQL
  const publishedArticles = []

  for (const article of articlesData) {
    const categoryId = categoryMap.get(article.categorySlug)
    if (!categoryId) {
      throw new Error(`Category ID for ${article.categorySlug} not found!`)
    }

    const readingTime = computeReadingMinutes(article.translations.en.content)

    // Check if blog with slug already exists
    const existingBlog = await db.query.blogs.findFirst({
      where: eq(blogs.slug, article.slug),
    })

    if (existingBlog) {
      const [updated] = await db
        .update(blogs)
        .set({
          categoryId,
          status: "PUBLISHED",
          publishedAt: existingBlog.publishedAt ?? new Date(),
          coverImage: article.coverImage,
          tags: article.tags,
          readingTime,
          translations: article.translations,
          authorId,
          updatedAt: new Date(),
        })
        .where(eq(blogs.id, existingBlog.id))
        .returning()

      publishedArticles.push({
        title: article.translations.id.title,
        category: article.categoryName,
        slug: updated.slug,
        link: `https://dedypry.site/blog/${updated.slug}`,
      })
    } else {
      const [inserted] = await db
        .insert(blogs)
        .values({
          slug: article.slug,
          categoryId,
          status: "PUBLISHED",
          publishedAt: new Date(),
          coverImage: article.coverImage,
          tags: article.tags,
          readingTime,
          translations: article.translations,
          authorId,
        })
        .returning()

      publishedArticles.push({
        title: article.translations.id.title,
        category: article.categoryName,
        slug: inserted.slug,
        link: `https://dedypry.site/blog/${inserted.slug}`,
      })
    }
  }

  console.log("SUCCESSFULLY_PUBLISHED_ARTICLES:", JSON.stringify(publishedArticles, null, 2))
}

main().catch((err) => {
  console.error("FAILED_TO_PUBLISH_DAILY_BLOGS:", err)
  process.exit(1)
})
