import type {
  BlogTx,
  EducationTx,
  ExperienceTx,
  ProfileTx,
  ProjectTx,
  SkillGroupTx,
  Translations,
} from "./schema";

export const SEED_PROFILE: {
  name: string;
  initials: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  available: boolean;
  translations: Translations<ProfileTx>;
} = {
  name: "Dedy Priyatna",
  initials: "DP",
  email: "dedypry@gmail.com",
  phone: "+62 812-8614-1441",
  location: "Green Ville Citra Maja City, Indonesia",
  linkedin: "https://id.linkedin.com/in/dedy-priyatna-2b1801202",
  github: "https://github.com/dedypry",
  available: true,
  translations: {
    en: {
      role: "Full-Stack Architect & Lead Engineer",
      tagline:
        "Full-Stack Architect & Lead Engineer with 6+ years leading teams, optimizing system architecture, and shipping digital products that scale and stay user-centered.",
      description:
        "More than writing code, I connect business needs with the right technology — from curating database architecture to making checkout flows feel instant.",
      headlineLine1: "I design & build high-performance",
      headlineHighlight: "e-commerce systems ready for production.",
    },
    id: {
      role: "Full-Stack Architect & Lead Engineer",
      tagline:
        "Full-Stack Architect & Lead Engineer dengan pengalaman 6+ tahun memimpin tim, mengoptimalkan arsitektur sistem, dan menghadirkan produk digital yang scalable serta berpusat pada pengguna.",
      description:
        "Bukan sekadar menulis kode, saya berfokus menghubungkan kebutuhan bisnis dengan teknologi yang tepat — mulai dari mengurasi arsitektur database hingga memastikan alur checkout terasa instan bagi pengguna.",
      headlineLine1: "Merancang & membangun sistem e-commerce",
      headlineHighlight: "berperforma tinggi yang siap production.",
    },
  },
};

export interface SeedExperienceItem {
  key: string;
  company: string;
  location: string;
  period: string;
  type: "FULL_TIME" | "CONTRACT" | "FREELANCE" | "INTERNSHIP";
  stack: string[];
  order: number;
  translations: Translations<ExperienceTx>;
}

export const SEED_EXPERIENCES: SeedExperienceItem[] = [
  {
    key: "vigo",
    company: "PT. Vigo Technologi Indonesia",
    location: "Jakarta",
    period: "Mar 2024 — Present",
    type: "FULL_TIME",
    stack: ["TypeScript", "React", "Node.js", "PostgreSQL", "Docker", "GCP"],
    order: 0,
    translations: {
      en: {
        role: "Lead E-commerce",
        highlights: [
          "Lead a cross-functional engineering team to ship features on schedule without sacrificing quality.",
          "Design scalable, modular system architectures for a growing portfolio of e-commerce products.",
          "Stay hands-on with code — owning core features and untangling the gnarliest technical problems myself.",
          "Drive end-to-end testing culture: unit, integration, and UAT, baked into every release.",
          "Mentor engineers, run reviews, and grow people into the seniors we'll need next year.",
          "Partner closely with product, design, and stakeholders to align every sprint with the product vision.",
          "Plan timelines, estimate effort, and translate ambiguity into shippable milestones.",
          "Continuously monitor performance and apply optimizations before they become incidents.",
          "Champion best practices and Agile rituals that actually make the team faster.",
        ],
      },
      id: {
        role: "Lead E-commerce",
        highlights: [
          "Memimpin tim engineering lintas fungsi untuk merilis fitur tepat waktu tanpa mengorbankan kualitas.",
          "Merancang arsitektur sistem yang scalable dan modular untuk portofolio produk e-commerce yang terus berkembang.",
          "Tetap turun tangan menulis kode — menangani fitur inti dan masalah teknis paling rumit secara langsung.",
          "Mendorong budaya testing menyeluruh: unit, integration, dan UAT, melekat di setiap rilis.",
          "Membimbing engineer, melakukan code review, dan menumbuhkan mereka menjadi senior yang dibutuhkan tahun depan.",
          "Bekerja erat dengan tim product, design, dan stakeholder agar setiap sprint selaras dengan visi produk.",
          "Merencanakan timeline, mengestimasi effort, dan menerjemahkan ambiguitas menjadi milestone yang bisa dirilis.",
          "Memantau performa secara berkelanjutan dan menerapkan optimasi sebelum menjadi insiden.",
          "Mempromosikan best practice dan ritual Agile yang benar-benar membuat tim lebih cepat.",
        ],
      },
    },
  },
  {
    key: "sinarsakti",
    company: "PT. Sinar Sakti International",
    location: "Jakarta",
    period: "Jan 2024 — Mar 2024",
    type: "FREELANCE",
    stack: ["Flutter", "React", "TypeScript", "REST APIs"],
    order: 1,
    translations: {
      en: {
        role: "Front-End Developer",
        highlights: [
          "Designed and shipped responsive interfaces across TV, mobile, tablet, and desktop.",
          "Built mobile experiences with Flutter, collaborating tightly with design.",
          "Patched security holes and rolled out features without breaking existing flows.",
          "Presented product updates and new features directly to C-level executives.",
          "Integrated third-party services to extend platform capabilities.",
        ],
      },
      id: {
        role: "Front-End Developer",
        highlights: [
          "Mendesain dan merilis interface responsif untuk TV, mobile, tablet, dan desktop.",
          "Membangun pengalaman mobile dengan Flutter, berkolaborasi erat dengan tim desain.",
          "Menutup celah keamanan dan merilis fitur baru tanpa merusak alur yang sudah ada.",
          "Mempresentasikan pembaruan produk dan fitur baru langsung kepada eksekutif level-C.",
          "Mengintegrasikan layanan pihak ketiga untuk memperluas kemampuan platform.",
        ],
      },
    },
  },
  {
    key: "sproutdigital",
    company: "Sprout Digital Lab",
    location: "Tangerang",
    period: "Oct 2023 — Dec 2023",
    type: "FREELANCE",
    stack: ["NestJS", "Node.js", "Microservices", "TypeScript"],
    order: 2,
    translations: {
      en: {
        role: "Senior Software Engineer",
        highlights: [
          "Built clean, well-tested services in NestJS using a service-oriented / microservices approach.",
          "Owned Jira tickets end to end — from reproduction to production deploy.",
          "Integrated third-party APIs to enrich existing products.",
          "Authored shared libraries that became the team's reliable building blocks.",
          "Helped QA shape test cases and reproduce edge-case bugs.",
        ],
      },
      id: {
        role: "Senior Software Engineer",
        highlights: [
          "Membangun service yang bersih dan ter-test dengan NestJS menggunakan pendekatan service-oriented / microservices.",
          "Menangani tiket Jira end to end — dari reproduksi sampai deploy production.",
          "Mengintegrasikan API pihak ketiga untuk memperkaya produk yang ada.",
          "Menulis library bersama yang menjadi building block andalan tim.",
          "Membantu QA menyusun test case dan mereproduksi bug edge-case.",
        ],
      },
    },
  },
  {
    key: "anekajuragan",
    company: "PT. Aneka Juragan Material",
    location: "Jakarta",
    period: "Jul 2022 — Aug 2023",
    type: "FULL_TIME",
    stack: ["Node.js", "PostgreSQL", "Firebase", "GCP", "Docker", "CI/CD"],
    order: 3,
    translations: {
      en: {
        role: "Senior Backend Engineer",
        highlights: [
          "Architected scalable, secure backends powering juraganmaterial.id — a B2B construction-materials marketplace.",
          "Built APIs, databases, and integrations connecting customers, vendors, payment gateways, and logistics.",
          "Set up CI/CD pipelines, Docker workflows, and Google Cloud deployments.",
          "Mentored junior engineers via code reviews and pair-programming.",
          "Investigated and resolved production issues with calm, data-driven debugging.",
        ],
      },
      id: {
        role: "Senior Backend Engineer",
        highlights: [
          "Merancang backend scalable dan aman untuk juraganmaterial.id — marketplace B2B bahan bangunan.",
          "Membangun API, database, dan integrasi yang menghubungkan customer, vendor, payment gateway, dan logistik.",
          "Mengatur pipeline CI/CD, workflow Docker, dan deployment di Google Cloud.",
          "Membimbing engineer junior lewat code review dan pair-programming.",
          "Menyelidiki dan menyelesaikan masalah production dengan debugging yang tenang dan berbasis data.",
        ],
      },
    },
  },
  {
    key: "jafra",
    company: "PT. Jafra Cosmetic Indonesia",
    location: "Jakarta",
    period: "Jun 2021 — Jul 2022",
    type: "FULL_TIME",
    stack: ["Laravel", "Vue.js", "Flutter", "PostgreSQL", "Firebase", "Nginx"],
    order: 4,
    translations: {
      en: {
        role: "Full-Stack Developer",
        highlights: [
          "Designed the backend powering Jafra Office Management (JOM) — staff orders, vendor requests, and approvals.",
          "Shipped a reimbursement module with end-to-end submission and tracking.",
          "Built an internal IT ticketing system to streamline support.",
          "Localized the platform for multiple countries where Jafra operates.",
          "Tuned performance, hardened security, and kept the app stable under real-world load.",
        ],
      },
      id: {
        role: "Full-Stack Developer",
        highlights: [
          "Merancang backend Jafra Office Management (JOM) — order karyawan, request vendor, dan approval.",
          "Merilis modul reimbursement dengan submission dan tracking end-to-end.",
          "Membangun sistem ticketing IT internal untuk merampingkan support.",
          "Melakukan lokalisasi platform untuk berbagai negara tempat Jafra beroperasi.",
          "Mengoptimalkan performa, memperketat keamanan, dan menjaga aplikasi tetap stabil di beban nyata.",
        ],
      },
    },
  },
  {
    key: "solusiekosistem",
    company: "PT. Solusi Ekosistem Global",
    location: "Jakarta",
    period: "Mar 2020 — Mar 2021",
    type: "FULL_TIME",
    stack: [
      "Laravel",
      "Vue.js",
      "Node.js",
      "React",
      "Flutter",
      "MongoDB",
      "Socket.io",
    ],
    order: 5,
    translations: {
      en: {
        role: "Senior Backend Engineer",
        highlights: [
          "Delivered cross-border commerce platforms: idnstore.tw, indomatjar.com, and a China event store.",
          "Translated technical needs into reliable, maintainable systems with the design team.",
          "Modernized legacy code to improve UX and performance.",
          "Stood up automated testing and validation procedures for repeatable releases.",
        ],
      },
      id: {
        role: "Senior Backend Engineer",
        highlights: [
          "Merilis platform commerce lintas-negara: idnstore.tw, indomatjar.com, dan China event store.",
          "Menerjemahkan kebutuhan teknis menjadi sistem yang reliable dan mudah dipelihara bersama tim desain.",
          "Memodernisasi kode legacy untuk meningkatkan UX dan performa.",
          "Menyiapkan prosedur testing dan validasi otomatis untuk rilis yang berulang.",
        ],
      },
    },
  },
  {
    key: "rekayasa",
    company: "PT. Rekayasa Aplikasi Digital",
    location: "Jakarta",
    period: "Nov 2019 — Mar 2020",
    type: "FREELANCE",
    stack: ["Laravel", "Vue.js", "Node.js", "React", "React Native"],
    order: 6,
    translations: {
      en: {
        role: "Full-Stack Engineer",
        highlights: [
          "Delivered remote, target-driven projects including PLN's online interview platform and KampusDigi.",
          "Maintained legacy products while gradually modernizing them with newer stacks.",
          "Worked with DevOps to ship to production with minimum disruption.",
          "Helped PMs scope, estimate, and forecast realistic milestones.",
        ],
      },
      id: {
        role: "Full-Stack Engineer",
        highlights: [
          "Mengerjakan proyek remote berbasis target termasuk platform interview online PLN dan KampusDigi.",
          "Memelihara produk legacy sambil memodernisasinya secara bertahap dengan stack baru.",
          "Bekerja dengan DevOps untuk deploy ke production dengan disrupsi minimum.",
          "Membantu PM dalam scoping, estimasi, dan forecasting milestone yang realistis.",
        ],
      },
    },
  },
];

export interface SeedProjectItem {
  category: string;
  accent: string;
  link: string | null;
  stack: string[];
  coverImage: string | null;
  order: number;
  featured: boolean;
  translations: Translations<ProjectTx>;
}

export const SEED_PROJECTS: SeedProjectItem[] = [
  {
    category: "Web",
    accent: "violet",
    link: null,
    stack: ["React", "Node.js", "TypeScript"],
    coverImage: null,
    order: 0,
    featured: true,
    translations: {
      en: {
        name: "Elefin",
        tagline: "B2B platform under Mayapada Group",
        description:
          "An enterprise B2B web application built for Mayapada Group — combining a React front-end with a Node.js backend to streamline business workflows at scale.",
        impact:
          "Streamlined enterprise B2B workflows with modular architecture built for long-term scale.",
      },
      id: {
        name: "Elefin",
        tagline: "Platform B2B di bawah Mayapada Group",
        description:
          "Aplikasi web B2B enterprise yang dibangun untuk Mayapada Group — memadukan front-end React dengan backend Node.js untuk menyederhanakan workflow bisnis dalam skala besar.",
        impact:
          "Menyederhanakan workflow B2B enterprise dengan arsitektur modular yang siap diskalakan.",
      },
    },
  },
  {
    category: "Web",
    accent: "amber",
    link: "https://juraganmaterial.id/",
    stack: ["Node.js", "PostgreSQL", "Firebase", "GCP"],
    coverImage: null,
    order: 1,
    featured: true,
    translations: {
      en: {
        name: "Juragan Material",
        tagline: "B2B marketplace for construction materials",
        description:
          "A startup connecting Indonesian SMEs with building-material vendors nationwide. Powered by flexible pay-later partnerships (Paper, Coint Work, Credilink) and integrated logistics.",
        impact:
          "Faster checkout journeys and stable order handling during daily traffic peaks.",
      },
      id: {
        name: "Juragan Material",
        tagline: "Marketplace B2B untuk bahan bangunan",
        description:
          "Startup yang menghubungkan UKM Indonesia dengan vendor bahan bangunan se-nusantara. Didukung kemitraan pay-later fleksibel (Paper, Coint Work, Credilink) dan logistik terintegrasi.",
        impact:
          "Mempercepat alur checkout dan menstabilkan transaksi saat lonjakan traffic harian.",
      },
    },
  },
  {
    category: "Web",
    accent: "cyan",
    link: null,
    stack: ["Laravel", "Vue.js", "Flutter", "PostgreSQL"],
    coverImage: null,
    order: 2,
    featured: true,
    translations: {
      en: {
        name: "JOM — Jafra Office Management",
        tagline: "Paperless office in one click",
        description:
          "A management system that replaces signature-heavy manual workflows with a single click — approvals, requests, and tracking all in one place.",
        impact:
          "Cut multi-hour manual approvals down to minutes with a unified digital workflow.",
      },
      id: {
        name: "JOM — Jafra Office Management",
        tagline: "Kantor tanpa kertas dalam satu klik",
        description:
          "Sistem manajemen yang menggantikan workflow manual penuh tanda tangan dengan satu klik — approval, request, dan tracking dalam satu tempat.",
        impact:
          "Mengurangi approval manual berjam-jam menjadi proses digital dalam hitungan menit.",
      },
    },
  },
  {
    category: "Web",
    accent: "rose",
    link: null,
    stack: ["Laravel", "Vue.js", "Node.js", "MongoDB"],
    coverImage: null,
    order: 3,
    featured: false,
    translations: {
      en: {
        name: "Indomatjar",
        tagline: "Cross-border commerce for Indonesian SMEs",
        description:
          "A platform helping Indonesian SMEs sell to Arab nations, China, Taiwan, and Hong Kong — with UnionPay, Alipay, WeChat Pay, and credit-card support, plus shipping via Pos Indonesia, DHL, and TGI.",
      },
      id: {
        name: "Indomatjar",
        tagline: "Commerce lintas-negara untuk UKM Indonesia",
        description:
          "Platform yang membantu UKM Indonesia menjual ke negara-negara Arab, China, Taiwan, dan Hong Kong — dengan dukungan UnionPay, Alipay, WeChat Pay, dan kartu kredit, serta pengiriman via Pos Indonesia, DHL, dan TGI.",
      },
    },
  },
  {
    category: "Web",
    accent: "emerald",
    link: null,
    stack: ["Laravel", "Vue.js"],
    coverImage: null,
    order: 4,
    featured: false,
    translations: {
      en: {
        name: "PDEkpor",
        tagline: "Empowering Indonesian SMEs to go global",
        description:
          "A sister product to Indomatjar — guiding Indonesian small and medium businesses through the realities of exporting to international markets.",
      },
      id: {
        name: "PDEkpor",
        tagline: "Memberdayakan UKM Indonesia menembus pasar global",
        description:
          "Produk saudara dari Indomatjar — membimbing usaha kecil dan menengah Indonesia menavigasi realita ekspor ke pasar internasional.",
      },
    },
  },
  {
    category: "Mobile",
    accent: "cyan",
    link: null,
    stack: ["Flutter", "Mobile"],
    coverImage: null,
    order: 5,
    featured: false,
    translations: {
      en: {
        name: "Labamu",
        tagline: "Mobile cashier app for everyday merchants",
        description:
          "A mobile point-of-sale app built with Flutter — designed with a small team to make daily transactions effortless for micro-merchants.",
      },
      id: {
        name: "Labamu",
        tagline: "Aplikasi kasir mobile untuk pedagang harian",
        description:
          "Aplikasi point-of-sale mobile yang dibangun dengan Flutter — dirancang bersama tim kecil agar transaksi harian terasa mudah bagi para mikro-merchant.",
      },
    },
  },
  {
    category: "Web",
    accent: "violet",
    link: null,
    stack: ["Laravel", "Vue.js", "WebRTC"],
    coverImage: null,
    order: 6,
    featured: false,
    translations: {
      en: {
        name: "PLN Online Interview",
        tagline: "Pandemic-era hiring, accelerated",
        description:
          "Built during the pandemic to give PLN candidates a fast, real-time online interview experience with immediate feedback — turning days into minutes.",
      },
      id: {
        name: "Interview Online PLN",
        tagline: "Rekrutmen era pandemi, dipercepat",
        description:
          "Dibangun saat pandemi untuk memberi kandidat PLN pengalaman interview online real-time yang cepat dengan feedback langsung — mengubah hitungan hari menjadi menit.",
      },
    },
  },
  {
    category: "Web",
    accent: "amber",
    link: null,
    stack: ["Laravel", "MySQL"],
    coverImage: null,
    order: 7,
    featured: false,
    translations: {
      en: {
        name: "General Ledger Web",
        tagline: "From desktop to anywhere",
        description:
          "A Laravel + MySQL re-platforming of a legacy desktop app — letting employees access financial data securely from home.",
      },
      id: {
        name: "General Ledger Web",
        tagline: "Dari desktop ke mana saja",
        description:
          "Re-platforming aplikasi desktop legacy ke Laravel + MySQL — memungkinkan karyawan mengakses data keuangan dengan aman dari rumah.",
      },
    },
  },
  {
    category: "Web",
    accent: "emerald",
    link: null,
    stack: ["Laravel", "Vue.js"],
    coverImage: null,
    order: 8,
    featured: false,
    translations: {
      en: {
        name: "Anggaran Web",
        tagline: "Budgeting on top of the GL",
        description:
          "Built with Laravel 8 and Vue 2.6, consuming data from the General Ledger web app to deliver budget planning and tracking.",
      },
      id: {
        name: "Anggaran Web",
        tagline: "Penganggaran di atas General Ledger",
        description:
          "Dibangun dengan Laravel 8 dan Vue 2.6, mengonsumsi data dari General Ledger Web untuk perencanaan dan tracking anggaran.",
      },
    },
  },
  {
    category: "Mobile",
    accent: "cyan",
    link: null,
    stack: ["Flutter"],
    coverImage: null,
    order: 9,
    featured: false,
    translations: {
      en: {
        name: "BeFinance",
        tagline: "Personal finance, simplified",
        description:
          "A clean Flutter mobile app for tracking incoming and outgoing money — built for clarity, not feature bloat.",
      },
      id: {
        name: "BeFinance",
        tagline: "Keuangan personal yang sederhana",
        description:
          "Aplikasi mobile Flutter yang bersih untuk mencatat pemasukan dan pengeluaran — dirancang untuk kejelasan, bukan tumpukan fitur.",
      },
    },
  },
  {
    category: "Mobile",
    accent: "rose",
    link: null,
    stack: ["Flutter"],
    coverImage: null,
    order: 10,
    featured: false,
    translations: {
      en: {
        name: "Hijaiyah Kids Game",
        tagline: "Learning Hijaiyah letters through play",
        description:
          "An educational Flutter game for kids — teaching Hijaiyah letters via sound and a matching mini-game where children pair what they hear with what they see.",
      },
      id: {
        name: "Game Anak Hijaiyah",
        tagline: "Belajar huruf Hijaiyah lewat permainan",
        description:
          "Game edukasi Flutter untuk anak-anak — mengajarkan huruf Hijaiyah lewat suara dan mini-game pencocokan suara dengan huruf yang muncul di layar.",
      },
    },
  },
  {
    category: "Landing",
    accent: "amber",
    link: null,
    stack: ["Bootstrap", "HTML/CSS"],
    coverImage: null,
    order: 11,
    featured: false,
    translations: {
      en: {
        name: "Bram Enterprise · Pendi Jaya",
        tagline: "Landing pages with intention",
        description:
          "Two Bootstrap-powered landing pages: Bram Enterprise (IT consulting) and Pendi Jaya Aluminium — both focused on clarity, conversion, and craft.",
      },
      id: {
        name: "Bram Enterprise · Pendi Jaya",
        tagline: "Landing page yang punya tujuan",
        description:
          "Dua landing page berbasis Bootstrap: Bram Enterprise (konsultan IT) dan Pendi Jaya Aluminium — keduanya fokus pada kejelasan, konversi, dan ketelitian.",
      },
    },
  },
];

export const SEED_EDUCATIONS: {
  school: string;
  location: string;
  period: string;
  order: number;
  translations: Translations<EducationTx>;
}[] = [
  {
    school: "Universitas Pamulang",
    location: "Tangerang",
    period: "2019 — 2022",
    order: 0,
    translations: {
      en: {
        degree: "Bachelor's Degree, Elementary Education",
        description: "",
      },
      id: {
        degree: "Sarjana, Pendidikan Guru Sekolah Dasar",
        description: "",
      },
    },
  },
];

export interface SeedSkillGroupItem {
  key: string;
  order: number;
  translations: Translations<SkillGroupTx>;
  skills: string[];
}

export const SEED_SKILL_GROUPS: SeedSkillGroupItem[] = [
  {
    key: "languages",
    order: 0,
    translations: {
      en: { title: "Languages" },
      id: { title: "Bahasa" },
    },
    skills: ["TypeScript", "JavaScript", "PHP", "Dart", "SQL"],
  },
  {
    key: "frontend",
    order: 1,
    translations: {
      en: { title: "Frontend" },
      id: { title: "Frontend" },
    },
    skills: ["React", "Vue.js", "Vite", "Tailwind CSS", "React Native", "Flutter"],
  },
  {
    key: "backend",
    order: 2,
    translations: {
      en: { title: "Backend" },
      id: { title: "Backend" },
    },
    skills: [
      "Node.js",
      "NestJS",
      "Laravel",
      "REST APIs",
      "Microservices",
      "Socket.io",
    ],
  },
  {
    key: "dataCloud",
    order: 3,
    translations: {
      en: { title: "Data & Cloud" },
      id: { title: "Data & Cloud" },
    },
    skills: [
      "PostgreSQL",
      "MySQL",
      "MongoDB",
      "Firebase",
      "GCP",
      "Docker",
      "Nginx",
    ],
  },
  {
    key: "practices",
    order: 4,
    translations: {
      en: { title: "Practices" },
      id: { title: "Praktik" },
    },
    skills: [
      "Team Leadership",
      "Architecture Design",
      "Code Review",
      "Mentoring",
      "Agile / Scrum",
      "CI/CD",
    ],
  },
];

export const SEED_SAMPLE_BLOG: {
  slug: string;
  tags: string[];
  readingTime: number;
  translations: Translations<BlogTx>;
} = {
  slug: "welcome-to-the-blog",
  tags: ["meta", "intro"],
  readingTime: 1,
  translations: {
    en: {
      title: "Welcome to the blog",
      excerpt:
        "Notes, lessons, and tactics from years of shipping software in production.",
      content:
        "<p>Hello! I'll be sharing practical engineering write-ups here — backend architecture, frontend craft, team leadership, and the occasional war story. Subscribe (or just check back) for more soon.</p>",
    },
    id: {
      title: "Selamat datang di blog",
      excerpt:
        "Catatan, pelajaran, dan taktik dari tahun-tahun mengirim perangkat lunak ke production.",
      content:
        "<p>Halo! Saya akan berbagi tulisan engineering praktis di sini — arsitektur backend, kerajinan frontend, kepemimpinan tim, dan sesekali cerita perang. Mampir lagi untuk artikel baru.</p>",
    },
  },
};
