import { For } from "solid-js"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import type { GameThemeId } from "./GameStartDialog.tsx"

export interface GameHowToPlaySectionProps {
  gameId: GameThemeId
}

interface HowToStep {
  step: string
  icon: string
  title: { id: string; en: string }
  desc: { id: string; en: string }
}

interface ControlItem {
  action: { id: string; en: string }
  shortcut: { id: string; en: string }
}

interface GameGuideConfig {
  badge: string
  icon: string
  borderAccent: string
  badgeClass: string
  stepBadgeClass: string
  glowClass: string
  title: { id: string; en: string }
  objective: { id: string; en: string }
  steps: HowToStep[]
  rules: { id: string[]; en: string[] }
  controls: ControlItem[]
}

const GAME_GUIDES: Record<GameThemeId, GameGuideConfig> = {
  chess: {
    badge: "CHESS GUIDE",
    icon: "♟️",
    borderAccent: "border-amber-400/25",
    badgeClass: "border-amber-400/35 bg-amber-400/15 text-amber-300",
    stepBadgeClass: "border-amber-400/35 bg-amber-400/15 text-amber-300",
    glowClass: "from-amber-500/10 via-transparent to-transparent",
    title: {
      id: "Tata Cara Bermain Catur (2D Arena)",
      en: "How to Play Chess (2D Arena)",
    },
    objective: {
      id: "Susun strategi untuk menyerang dan menjebak Raja lawan hingga Skakmat (Checkmate) sebelum waktu catur Anda habis.",
      en: "Outmaneuver your opponent and trap their King in Checkmate before your chess clock runs out.",
    },
    steps: [
      {
        step: "01",
        icon: "🎯",
        title: {
          id: "Pilih Mode & Waktu",
          en: "Choose Mode & Clock",
        },
        desc: {
          id: "Pilih lawan VS AI (Easy/Medium/Hard), 2P Local di satu perangkat, atau Online Multiplayer dengan kode room, serta durasi waktu (1m–10m).",
          en: "Pick VS AI (Easy/Medium/Hard), 2P Local pass-and-play, or Online Multiplayer via room code, plus your clock (1m–10m).",
        },
      },
      {
        step: "02",
        icon: "👆",
        title: {
          id: "Pilih Bidak Anda",
          en: "Select Your Piece",
        },
        desc: {
          id: "Klik bidak milik Anda saat giliran berjalan. Titik hijau menandakan petak tujuan sah, sedangkan lingkaran hijau menandakan bidak lawan yang bisa dimakan.",
          en: "Click one of your pieces on your turn. Green dots mark legal empty squares, and green rings highlight capturable enemy pieces.",
        },
      },
      {
        step: "03",
        icon: "⚔️",
        title: {
          id: "Jalankan & Jaga Raja",
          en: "Move & Protect Your King",
        },
        desc: {
          id: "Klik petak tujuan untuk melangkah. Jika Raja Anda terkena Skak (Check), Anda wajib menyelamatkan Raja pada langkah berikutnya.",
          en: "Click a highlighted square to move. Whenever your King is in Check, your next move must clear the threat.",
        },
      },
      {
        step: "04",
        icon: "🏆",
        title: {
          id: "Raih Kemenangan",
          en: "Claim Victory",
        },
        desc: {
          id: "Permainan dimenangkan saat Raja lawan terkena Skakmat atau waktu lawan habis. Pantau seluruh notasi langkah di panel PGN.",
          en: "Win by delivering Checkmate or flagging your opponent's clock. Track every move in the PGN history panel.",
        },
      },
    ],
    rules: {
      id: [
        "Putih selalu melangkah lebih dulu di awal permainan.",
        "Pion yang mencapai baris ujung lawan otomatis dipromosikan menjadi Menteri (Queen).",
        "Mendukung aturan catur resmi: Rokade (Castling), En Passant, Stalemate, dan remis tiga kali pengulangan.",
        "Tombol Undo membatalkan langkah terakhir (termasuk langkah balasan AI saat bermain VS Bot).",
      ],
      en: [
        "White always makes the opening move.",
        "Pawns reaching the opposite back rank automatically promote to a Queen.",
        "Supports full FIDE rules: Castling, En Passant, Stalemate, and threefold repetition draws.",
        "Undo reverts your last turn (including the AI reply in VS AI mode).",
      ],
    },
    controls: [
      {
        action: { id: "Pilih / Pindahkan Bidak", en: "Select / Move Piece" },
        shortcut: { id: "Klik Kiri / Ketuk Petak", en: "Left Click / Tap Square" },
      },
      {
        action: { id: "Batalkan Langkah", en: "Undo Move" },
        shortcut: { id: "Tombol ↩️ Undo", en: "↩️ Undo Button" },
      },
      {
        action: { id: "Ulang Permainan", en: "Restart Match" },
        shortcut: { id: "Tombol 🔄 Game Baru", en: "🔄 New Game Button" },
      },
      {
        action: { id: "Undang Lawan Online", en: "Invite Online Friend" },
        shortcut: { id: "🔗 Salin Link Room", en: "🔗 Copy Room Link" },
      },
    ],
  },
  chess3d: {
    badge: "3D CHESS GUIDE",
    icon: "👑",
    borderAccent: "border-violet-400/25",
    badgeClass: "border-violet-400/35 bg-violet-400/15 text-violet-300",
    stepBadgeClass: "border-violet-400/35 bg-violet-400/15 text-violet-300",
    glowClass: "from-violet-500/10 via-transparent to-transparent",
    title: {
      id: "Tata Cara Bermain Catur 3D (WebGL)",
      en: "How to Play 3D Chess (WebGL)",
    },
    objective: {
      id: "Nikmati pengalaman catur 3D interaktif dengan kamera bebas 360° dan taklukkan Raja lawan hingga Skakmat.",
      en: "Experience interactive 3D chess with a free 360° camera and trap the opposing King in Checkmate.",
    },
    steps: [
      {
        step: "01",
        icon: "🎥",
        title: {
          id: "Atur Sudut Kamera 3D",
          en: "Adjust 3D Camera View",
        },
        desc: {
          id: "Gunakan mode 3D Orbit atau Tampak Atas, ganti tema papan (Royal, Wood, Cyber), dan aktifkan Layar Penuh agar lebih leluasa.",
          en: "Switch between 3D Orbit and Top View, pick a board theme (Royal, Wood, Cyber), or enter Fullscreen mode.",
        },
      },
      {
        step: "02",
        icon: "♟️",
        title: {
          id: "Ketuk Bidak 3D",
          en: "Tap a 3D Piece",
        },
        desc: {
          id: "Ketuk bidak Anda untuk melihat petak tujuan sah yang menyala hijau serta petak merah pada bidak lawan yang dapat dimakan.",
          en: "Tap one of your 3D pieces to highlight legal destination tiles in green and capturable enemy pieces in red.",
        },
      },
      {
        step: "03",
        icon: "👑",
        title: {
          id: "Promosi Pion & Taktik",
          en: "Pawn Promotion & Tactics",
        },
        desc: {
          id: "Saat pion mencapai baris akhir, dialog promosi muncul agar Anda bebas memilih Queen, Rook, Bishop, atau Knight.",
          en: "When a pawn reaches the last rank, a promotion picker lets you choose Queen, Rook, Bishop, or Knight.",
        },
      },
      {
        step: "04",
        icon: "🏁",
        title: {
          id: "Skakmat & Evaluasi",
          en: "Checkmate & Evaluation",
        },
        desc: {
          id: "Pantau bar evaluasi material dan bidak tangkapan secara real-time hingga Anda mengunci kemenangan Skakmat.",
          en: "Watch the live material evaluation bar and captured pieces tray as you close in on Checkmate.",
        },
      },
    ],
    rules: {
      id: [
        "Saat terkena SKAK, bidak Anda tidak dikunci otomatis — semua bidak tetap bebas digerakkan sesuai pola jalannya, namun waspadai Raja Anda dimakan di giliran lawan!",
        "Permainan berakhir ketika salah satu Raja berhasil dimakan (King Capture) atau waktu catur habis.",
        "Geser (drag) kanvas untuk memutar kamera tanpa menggerakkan bidak — bidak hanya bergerak saat diketuk (tap/click).",
        "Di mode 2P Local tersedia fitur Putar Kamera Otomatis per Giliran serta mode Layar Penuh (Fullscreen).",
      ],
      en: [
        "When in CHECK, your pieces are not force-locked — every piece moves freely along its normal paths, so guard your King carefully or it can be captured!",
        "Victory is decided by capturing the opposing King (King Capture) or winning on time.",
        "Dragging orbits the camera safely without moving pieces — moves only trigger on a clean tap/click.",
        "2P Local mode includes Auto-Rotate Camera per Turn as well as immersive Fullscreen mode.",
      ],
    },
    controls: [
      {
        action: { id: "Putar Kamera 360°", en: "Orbit Camera 360°" },
        shortcut: { id: "Tahan Klik & Geser (Drag)", en: "Click & Drag" },
      },
      {
        action: { id: "Perbesar / Perkecil", en: "Zoom In / Out" },
        shortcut: { id: "Scroll Mouse / Pinch", en: "Mouse Wheel / Pinch" },
      },
      {
        action: { id: "Pilih & Langkah Bidak", en: "Select & Move Piece" },
        shortcut: { id: "Klik / Ketuk Petak", en: "Click / Tap Tile" },
      },
      {
        action: { id: "Keluar Layar Penuh", en: "Exit Fullscreen" },
        shortcut: { id: "Tombol Esc / ↙ Keluar", en: "Esc Key / ↙ Exit" },
      },
    ],
  },
  quiz: {
    badge: "QUIZ GUIDE",
    icon: "⚡",
    borderAccent: "border-cyan-400/25",
    badgeClass: "border-cyan-400/35 bg-cyan-400/15 text-cyan-300",
    stepBadgeClass: "border-cyan-400/35 bg-cyan-400/15 text-cyan-300",
    glowClass: "from-cyan-500/10 via-transparent to-transparent",
    title: {
      id: "Tata Cara Bermain Tech & AI Quiz Arena",
      en: "How to Play Tech & AI Quiz Arena",
    },
    objective: {
      id: "Jawab 10 pertanyaan rekayasa perangkat lunak & AI secepat dan setepat mungkin untuk meraih Grade S.",
      en: "Answer 10 software engineering & AI questions as fast and accurately as possible to earn an S Grade.",
    },
    steps: [
      {
        step: "01",
        icon: "🗂️",
        title: {
          id: "Pilih Mode & Topik",
          en: "Pick Mode & Topic",
        },
        desc: {
          id: "Pilih Solo Speedrun, VS AI Bot, atau Online Duel, lalu saring kategori topik (Web, Backend, AI & MCP, DevOps, atau Semua).",
          en: "Select Solo Speedrun, VS AI Bot, or Online Duel, then filter by topic (Web, Backend, AI & MCP, DevOps, or All).",
        },
      },
      {
        step: "02",
        icon: "⏱️",
        title: {
          id: "Jawab Sebelum 15 Detik",
          en: "Beat the 15s Timer",
        },
        desc: {
          id: "Setiap soal memiliki batas waktu 15 detik. Semakin cepat Anda memilih jawaban benar (A–D), semakin besar bonus poin kecepatan.",
          en: "Each question has a 15-second countdown. Faster correct answers (A–D) award higher speed bonus points.",
        },
      },
      {
        step: "03",
        icon: "🔥",
        title: {
          id: "Jaga Streak & Pelajari",
          en: "Build Streaks & Learn",
        },
        desc: {
          id: "Jawaban benar beruntun melipatgandakan bonus Streak! Setelah menjawab, baca penjelasan teknis singkat sebelum lanjut ke soal berikutnya.",
          en: "Consecutive right answers build a Streak multiplier! After each pick, read the instant technical explanation.",
        },
      },
      {
        step: "04",
        icon: "📊",
        title: {
          id: "Evaluasi Grade & Review",
          en: "Check Grade & Review",
        },
        desc: {
          id: "Di akhir kuis, lihat peringkat Anda (Grade S/A/B/C), akurasi, serta ulasan lengkap seluruh jawaban dan pembahasannya.",
          en: "At the end, view your rank (Grade S/A/B/C), accuracy stats, and a full breakdown of every question.",
        },
      },
    ],
    rules: {
      id: [
        "10 soal dipilih secara acak sesuai kategori setiap sesi dimulai.",
        "Waktu habis (0 detik) tanpa memilih jawaban dihitung salah dan mereset Streak ke 0.",
        "Grade kelulusan: S (Akurasi ≥ 90%), A (≥ 75%), B (≥ 60%), dan C (< 60%).",
        "Pada mode VS AI Bot & Online Duel, Anda harus mengungguli total skor lawan untuk menang.",
      ],
      en: [
        "10 randomized questions are drawn from your chosen category every round.",
        "Letting the 15s timer expire counts as an incorrect answer and resets your Streak.",
        "Performance Grades: S (≥ 90% accuracy), A (≥ 75%), B (≥ 60%), and C (< 60%).",
        "In VS AI Bot & Online Duel modes, beat your opponent's final score to claim victory.",
      ],
    },
    controls: [
      {
        action: { id: "Pilih Jawaban A / B / C / D", en: "Pick Option A / B / C / D" },
        shortcut: { id: "Klik Kartu Pilihan", en: "Click Option Card" },
      },
      {
        action: { id: "Ganti Topik / Mode", en: "Switch Topic / Mode" },
        shortcut: { id: "Tombol ⚙️ di Layar Hasil", en: "⚙️ Button on Summary" },
      },
      {
        action: { id: "Tantang Teman Duel", en: "Challenge a Friend" },
        shortcut: { id: "Mode Online Duel + Kode Room", en: "Online Duel + Room Code" },
      },
      {
        action: { id: "Main Ulang Cepat", en: "Quick Rematch" },
        shortcut: { id: "Tombol 🔄 Main Lagi", en: "🔄 Play Again Button" },
      },
    ],
  },
  sudoku: {
    badge: "3D SUDOKU GUIDE",
    icon: "🧩",
    borderAccent: "border-sky-400/25",
    badgeClass: "border-sky-400/35 bg-sky-400/15 text-sky-300",
    stepBadgeClass: "border-sky-400/35 bg-sky-400/15 text-sky-300",
    glowClass: "from-sky-500/10 via-transparent to-transparent",
    title: {
      id: "Tata Cara Bermain Sudoku 3D Challenge",
      en: "How to Play 3D Sudoku Challenge",
    },
    objective: {
      id: "Lengkapi seluruh 81 kotak pada papan 9×9 sehingga setiap baris, kolom, dan blok 3×3 berisi angka 1 sampai 9 tepat satu kali tanpa pengulangan.",
      en: "Fill all 81 cells on the 9×9 board so every row, column, and 3×3 block contains the digits 1 through 9 with no duplicates.",
    },
    steps: [
      {
        step: "01",
        icon: "🎚️",
        title: {
          id: "Pilih Tingkat Kesulitan",
          en: "Select Difficulty",
        },
        desc: {
          id: "Mulai dari Easy (42 petunjuk), Medium (34), Hard (28), hingga Master (23). Setiap puzzle dijamin memiliki tepat satu solusi valid.",
          en: "Start from Easy (42 clues), Medium (34), Hard (28), up to Master (23). Every generated board has a unique valid solution.",
        },
      },
      {
        step: "02",
        icon: "🟦",
        title: {
          id: "Ketuk Kotak & Amati Pola",
          en: "Select a Cell & Scan Peers",
        },
        desc: {
          id: "Ketuk kotak kosong di papan 3D. Baris, kolom, blok 3×3 terkait, serta angka yang sama di papan akan otomatis disorot untuk memudahkan analisis.",
          en: "Tap any cell on the 3D board. Its row, column, 3×3 box, and matching digits across the board highlight automatically.",
        },
      },
      {
        step: "03",
        icon: "✏️",
        title: {
          id: "Gunakan Catatan (Pencil Notes)",
          en: "Use Pencil Notes",
        },
        desc: {
          id: "Ragu antara dua angka? Aktifkan mode Catatan (N) untuk menulis kandidat angka kecil di dalam kotak sebelum memutuskan jawaban pasti.",
          en: "Unsure between candidates? Toggle Pencil Notes (N) to jot mini candidate numbers inside empty cells before committing.",
        },
      },
      {
        step: "04",
        icon: "💡",
        title: {
          id: "Manfaatkan Smart Hint",
          en: "Use Smart Hints Wisely",
        },
        desc: {
          id: "Tersedia 3x Hint cerdas per puzzle yang mendeteksi logika Naked Single atau Hidden Single sekaligus menjelaskan alasannya.",
          en: "Use up to 3 Smart Hints per puzzle to uncover Naked Single or Hidden Single deductions with an explanation.",
        },
      },
    ],
    rules: {
      id: [
        "Balok angka berwarna gelap bergaris bawah adalah angka awal (Given) dan tidak dapat diubah.",
        "Tidak boleh ada angka kembar dalam 1 baris mendatar, 1 kolom menurun, maupun 1 wilayah 3×3 yang dibatasi garis tebal.",
        "Kotak yang melanggar aturan atau tidak sesuai solusi akan ditandai merah dan menambah penghitung Salah.",
        "Skor dihitung dari ketepatan pengisian dikalikan level kesulitan ditambah bonus kecepatan waktu saat selesai.",
      ],
      en: [
        "Dark underlined keycaps are fixed starting clues (Givens) and cannot be overwritten.",
        "No digit (1–9) may repeat within the same horizontal row, vertical column, or bordered 3×3 box.",
        "Conflicting or incorrect placements highlight in red and increment the Mistakes counter.",
        "Your score scales with difficulty multiplier plus a completion speed bonus when solved.",
      ],
    },
    controls: [
      {
        action: { id: "Isi Angka / Catatan", en: "Enter Digit / Note" },
        shortcut: { id: "Tombol 1–9 / Keypad", en: "Keys 1–9 / Number Pad" },
      },
      {
        action: { id: "Pindah Kotak Aktif", en: "Navigate Cells" },
        shortcut: { id: "Ketuk 3D / Tombol Panah", en: "Tap 3D / Arrow Keys" },
      },
      {
        action: { id: "Mode Catatan & Hapus", en: "Notes Mode & Erase" },
        shortcut: { id: "Tombol N & Backspace / Del", en: "N Key & Backspace / Del" },
      },
      {
        action: { id: "Putar Kamera & Undo", en: "Orbit Camera & Undo" },
        shortcut: { id: "Drag Mouse & Ctrl/Cmd + Z", en: "Mouse Drag & Ctrl/Cmd + Z" },
      },
    ],
  },
  uno: {
    badge: "UNO GUIDE",
    icon: "🃏",
    borderAccent: "border-rose-400/25",
    badgeClass: "border-rose-400/35 bg-rose-500/15 text-rose-300",
    stepBadgeClass: "border-amber-400/35 bg-amber-400/15 text-amber-300",
    glowClass: "from-rose-500/12 via-transparent to-transparent",
    title: {
      id: "Tata Cara Bermain UNO Card Arena",
      en: "How to Play UNO Card Arena",
    },
    objective: {
      id: "Jadilah pemain pertama yang menghabiskan seluruh kartu di tangan dengan mencocokkan warna atau angka/simbol di meja.",
      en: "Be the first player to play all cards from your hand by matching the color or number/symbol on the discard pile.",
    },
    steps: [
      {
        step: "01",
        icon: "🎴",
        title: {
          id: "Cocokkan Warna atau Simbol",
          en: "Match Color or Symbol",
        },
        desc: {
          id: "Kartu yang bisa dimainkan otomatis menyala dan terangkat. Klik kartu untuk menurunkannya ke meja.",
          en: "Playable cards automatically glow and lift. Click a valid card to play it onto the discard pile.",
        },
      },
      {
        step: "02",
        icon: "⚡",
        title: {
          id: "Gunakan Kartu Aksi & Wild",
          en: "Use Action & Wild Cards",
        },
        desc: {
          id: "Manfaatkan Skip, Reverse, +2, Wild, dan Wild +4 untuk mengganti warna atau menahan lawan.",
          en: "Play Skip, Reverse, +2, Wild, and Wild +4 to shift the active color or disrupt opponents.",
        },
      },
      {
        step: "03",
        icon: "🔥",
        title: {
          id: "Teriak UNO & Tangkap Lawan",
          en: "Shout UNO & Catch Opponents",
        },
        desc: {
          id: "Saat tersisa 1–2 kartu, tekan tombol UNO! Jika lawan lupa tekan UNO saat sisa 1 kartu, klik Tangkap UNO (+2).",
          en: "When down to 1–2 cards, press UNO! If an opponent forgets with 1 card left, click Catch UNO (+2).",
        },
      },
      {
        step: "04",
        icon: "🌐",
        title: {
          id: "Solo VS Bot atau Online Room",
          en: "Solo VS Bots or Online Room",
        },
        desc: {
          id: "Main sendiri melawan 1–3 Bot (Easy–Hard) atau buat Room Online real-time untuk 2–4 pemain.",
          en: "Play solo against 1–3 AI Bots (Easy–Hard) or host a real-time Online Room for 2–4 players.",
        },
      },
    ],
    rules: {
      id: [
        "Setiap pemain dibagikan 7 kartu awal dari deck 108 kartu UNO standar.",
        "Jika tidak ada kartu cocok, klik Draw Pile untuk menarik 1 kartu.",
        "Aturan stacking +2 / +4 dapat diaktifkan atau dimatikan lewat menu Pengaturan.",
        "Pemenang ronde mendapat poin dari total sisa kartu di tangan semua lawan.",
      ],
      en: [
        "Each player is dealt 7 starting cards from a standard 108-card UNO deck.",
        "If no card matches, click the Draw Pile to draw 1 card.",
        "+2 / +4 stacking rules can be toggled anytime in Settings.",
        "The round winner scores points equal to all remaining cards in opponents' hands.",
      ],
    },
    controls: [
      {
        action: { id: "Mainkan Kartu", en: "Play Card" },
        shortcut: { id: "Klik Kartu Menyala", en: "Click Glowing Card" },
      },
      {
        action: { id: "Ambil Kartu", en: "Draw Card" },
        shortcut: { id: "Klik Draw Pile", en: "Click Draw Pile" },
      },
      {
        action: { id: "Buka Live Chat", en: "Toggle Live Chat" },
        shortcut: { id: "Tombol 💬 Chat", en: "💬 Chat Button" },
      },
      {
        action: { id: "Tutup Panel / Modal", en: "Close Panel / Modal" },
        shortcut: { id: "Tombol Esc", en: "Esc Key" },
      },
    ],
  },
}

export function GameHowToPlaySection(props: GameHowToPlaySectionProps) {
  const { locale } = useFrontendI18n()
  const guide = () => GAME_GUIDES[props.gameId]

  return (
    <section
      class={`relative mt-12 overflow-hidden rounded-3xl border bg-white/[0.03] p-6 sm:p-8 glass ${guide().borderAccent}`}
    >
      <div
        class={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b ${guide().glowClass}`}
      />

      {/* Header */}
      <div class="relative flex flex-col justify-between gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
        <div>
          <div class="mb-2 flex items-center gap-2">
            <span
              class={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase ${guide().badgeClass}`}
            >
              📖 {guide().badge}
            </span>
          </div>
          <h2 class="font-display text-xl font-bold text-white sm:text-2xl">
            {guide().icon}{" "}
            {locale() === "id" ? guide().title.id : guide().title.en}
          </h2>
          <p class="mt-1.5 max-w-3xl text-xs leading-relaxed text-slate-300 sm:text-sm">
            {locale() === "id" ? guide().objective.id : guide().objective.en}
          </p>
        </div>
      </div>

      {/* 4 Step Cards */}
      <div class="relative mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <For each={guide().steps}>
          {(item) => (
            <div class="rounded-2xl border border-white/10 bg-slate-900/55 p-4 transition hover:border-white/20">
              <div class="mb-3 flex items-center justify-between">
                <span class="text-2xl">{item.icon}</span>
                <span
                  class={`rounded-lg border px-2 py-0.5 font-mono text-[10px] font-bold ${guide().stepBadgeClass}`}
                >
                  STEP {item.step}
                </span>
              </div>
              <h3 class="text-sm font-bold text-white">
                {locale() === "id" ? item.title.id : item.title.en}
              </h3>
              <p class="mt-1.5 text-xs leading-relaxed text-slate-400">
                {locale() === "id" ? item.desc.id : item.desc.en}
              </p>
            </div>
          )}
        </For>
      </div>

      {/* Rules & Controls Bottom Grid */}
      <div class="relative mt-6 grid gap-4 lg:grid-cols-12">
        <div class="rounded-2xl border border-white/10 bg-white/[0.02] p-5 lg:col-span-7">
          <h3 class="text-xs font-bold tracking-wider text-slate-300 uppercase">
            📌{" "}
            {locale() === "id"
              ? "Aturan Utama & Tips Strategi"
              : "Key Rules & Strategy Tips"}
          </h3>
          <ul class="mt-3 space-y-2">
            <For
              each={locale() === "id" ? guide().rules.id : guide().rules.en}
            >
              {(rule) => (
                <li class="flex items-start gap-2.5 text-xs leading-relaxed text-slate-300">
                  <span class="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                  <span>{rule}</span>
                </li>
              )}
            </For>
          </ul>
        </div>

        <div class="rounded-2xl border border-white/10 bg-white/[0.02] p-5 lg:col-span-5">
          <h3 class="text-xs font-bold tracking-wider text-slate-300 uppercase">
            🎮{" "}
            {locale() === "id"
              ? "Kontrol & Pintasan"
              : "Controls & Shortcuts"}
          </h3>
          <div class="mt-3 space-y-2">
            <For each={guide().controls}>
              {(ctrl) => (
                <div class="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-slate-900/50 px-3 py-2 text-xs">
                  <span class="text-slate-300">
                    {locale() === "id" ? ctrl.action.id : ctrl.action.en}
                  </span>
                  <kbd class="shrink-0 rounded-md border border-white/10 bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                    {locale() === "id" ? ctrl.shortcut.id : ctrl.shortcut.en}
                  </kbd>
                </div>
              )}
            </For>
          </div>
        </div>
      </div>
    </section>
  )
}
