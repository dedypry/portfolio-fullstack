export const frontendEn = {
  meta: {
    title: "Dedy Priyatna · Engineering Lead & Full-Stack Architect",
    description:
      "Dedy Priyatna — Lead E-commerce Engineer & Full-Stack Architect. Building scalable, human-centered software since 2019.",
    languageName: "English",
    languageCode: "EN",
  },
  nav: {
    about: "About",
    experience: "Experience",
    projects: "Projects",
    skills: "Skills",
    contact: "Contact",
    blog: "Blog",
    letsTalk: "Let's talk",
    downloadCV: "Download CV",
    generating: "Generating…",
    toggleMenu: "Toggle menu",
    languageLabel: "Language",
    themeLabel: "Theme",
    themeDark: "Dark",
    themeLight: "Light",
    commandPalette: "Command palette",
  },
  hero: {
    statusOpen: "Open for new opportunities",
    statusBusy: "Currently engaged",
    greeting: "Hi, I'm",
    headlineLine1: "I build software",
    headlineHighlight: "that ships.",
    primaryCta: "Let's build something",
    seeWork: "See my work",
    portraitNowLabel: "Currently",
    portraitNowValue: "Lead E-commerce · Vigo",
    chipSinceLabel: "Since",
    chipSinceValue: "2019",
    chipStackLabel: "Stack",
    chipStackValue: "TS · Node · React",
    stats: [
      { label: "Years building software", value: "6+" },
      { label: "Production projects shipped", value: "15+" },
      { label: "Teams led & mentored", value: "5" },
      { label: "Stacks mastered", value: "12+" },
    ],
  },
  about: {
    eyebrow: "About",
    title: "A pragmatic engineer who leads from the keyboard.",
    description:
      "I lead engineering teams that ship fast without breaking things. From e-commerce platforms serving thousands of users to internal tools that quietly save hundreds of work-hours, I focus on the details that compound — readable code, thoughtful architecture, and humans who feel respected by the software they touch.",
    items: [
      {
        title: "Architecture that scales with the team",
        body: "I design systems that stay readable on day one and on day one-thousand — modular, observable, and boring in the best way.",
      },
      {
        title: "Lead by clearing roadblocks",
        body: "My job as a lead is to make my team faster than I ever was. Pair, review, mentor, then get out of the way.",
      },
      {
        title: "Ship value, not vanity",
        body: "Every line of code should map back to a user need or a business outcome. If it doesn't, we cut it.",
      },
    ],
  },
  experience: {
    eyebrow: "Experience",
    title: "Six years, twelve stacks, one consistent goal: ship the right thing.",
    description:
      "A short timeline of where I've been — from full-stack freelancer to engineering lead — and the kinds of problems I've enjoyed solving along the way.",
    types: {
      fulltime: "Full-time",
      freelance: "Freelance",
      projectBased: "Project Based",
    },
  },
  projects: {
    eyebrow: "Selected Work",
    title: "Products I've shipped, teams I've helped, problems I've solved.",
    description:
      "A curated tour of platforms, mobile apps, and internal tools across e-commerce, B2B, finance, and education.",
    filters: {
      all: "All",
      Web: "Web",
      Mobile: "Mobile",
      Backend: "Backend",
      Landing: "Landing",
    },
    visitProject: "Visit project",
    featured: "Featured",
  },
  skills: {
    eyebrow: "Toolkit",
    title: "The stack I reach for — and the practices that hold it together.",
    description:
      "Tools change every year. The instinct to choose the simplest one that solves the actual problem doesn't.",
    educationEyebrow: "Education",
  },
  contact: {
    eyebrow: "Contact",
    title: "Got a problem worth solving?",
    description:
      "Whether it's an ambitious greenfield product, a stuck legacy system, or an engineering team that needs leadership — I'd love to hear about it.",
    cardTitle: "Let's start a conversation.",
    cardDescription:
      "The fastest way to reach me is email. I usually reply within a business day.",
    emailMe: "Email me",
    elsewhereTitle: "Find me elsewhere",
    elsewhereDescription:
      "I'm most active on LinkedIn for collaboration and on GitHub for code.",
    statusOpen:
      "Currently open to senior / lead engineering roles & consulting.",
    leaveMessage: "Leave a message",
    leaveMessageHint: "Don't have email handy? Drop me a quick note instead.",
  },
  message: {
    eyebrow: "Leave a message",
    title: "Tell me what you're working on.",
    description:
      "Drop a note here and I'll reply to your email within a business day. No login, no fluff.",
    nameLabel: "Your name",
    namePlaceholder: "Jane Cooper",
    emailLabel: "Email",
    emailPlaceholder: "jane@company.com",
    subjectLabel: "Subject (optional)",
    subjectPlaceholder: "What's this about?",
    bodyLabel: "Message",
    bodyPlaceholder:
      "Tell me about the project, role, or problem you're trying to solve…",
    submit: "Send message",
    submitting: "Sending…",
    successTitle: "Message sent.",
    successBody:
      "Thanks for reaching out — I'll get back to you on email within a business day.",
    sendAnother: "Send another",
    backHome: "Back to homepage",
    privacyNote:
      "Your details are stored securely and only used to reply. No newsletters, no third parties.",
    failed: "Couldn't send your message. Please try again in a moment.",
  },
  caseStudy: {
    eyebrow: "Case Study",
    title: "Juragan Material: building the backbone for a B2B marketplace.",
    description:
      "A deeper look at how I approached backend architecture, integrations, and delivery for a construction-materials marketplace with vendors, payments, and logistics in one flow.",
    metrics: [
      { value: "B2B", label: "Marketplace model" },
      { value: "4+", label: "External integrations" },
      { value: "CI/CD", label: "Deployment workflow" },
      { value: "GCP", label: "Cloud foundation" },
    ],
    overviewTitle: "Context",
    overviewBody:
      "Juragan Material helps Indonesian businesses source construction materials from vendors across the country. The platform needed to support vendor catalogs, customer ordering, pay-later partnerships, logistics handoffs, and an internal CMS without becoming a brittle monolith.",
    challengeTitle: "Key challenges",
    challenges: [
      "Integrating multiple payment and logistics partners while keeping the core marketplace flow stable.",
      "Designing backend modules that could evolve with product experiments and vendor onboarding needs.",
      "Keeping production operations predictable with Docker, CI/CD, and clear deployment practices.",
      "Mentoring junior engineers so the codebase could scale with the team, not just with traffic.",
    ],
    solutionTitle: "What I did",
    solutions: [
      "Designed backend boundaries around catalog, order, payment, logistics, and internal CMS responsibilities.",
      "Built REST APIs and database structures that made marketplace workflows explicit and easier to test.",
      "Set up Dockerized development and deployment pipelines to reduce environment drift.",
      "Reviewed code, paired with engineers, and documented the system so ownership could spread across the team.",
    ],
    architectureTitle: "Architecture choices",
    architecture: [
      {
        label: "Backend core",
        body: "Node.js services with PostgreSQL as the transactional source of truth.",
      },
      {
        label: "Cloud & deploy",
        body: "Dockerized workflows deployed on Google Cloud Platform with CI/CD automation.",
      },
      {
        label: "Integrations",
        body: "Payment and logistics adapters isolated from marketplace domain logic.",
      },
    ],
    impactTitle: "Impact",
    impact: [
      "Created a backend foundation ready for marketplace growth and new vendor workflows.",
      "Reduced delivery risk by making integrations more isolated and testable.",
      "Improved team velocity through code review standards, mentoring, and documentation.",
    ],
  },
  blog: {
    eyebrow: "Blog",
    title: "Notes from the keyboard.",
    description:
      "Practical engineering write-ups — backend architecture, frontend craft, leadership, and the occasional war story.",
    minRead: "min read",
    empty: "No posts yet. Check back soon.",
    backToBlog: "All posts",
    writtenBy: "Written by",
    views: "views",
    likes: "likes",
    shares: "shares",
    comments: "comments",
    likeAction: "Appreciate",
    likedAction: "Appreciated",
    copyLink: "Copy link",
    copied: "Copied!",
    share: "Share",
    discussion: "Discussion",
    leaveComment: "Leave a comment",
    replyTo: "Replying to",
    cancelReply: "Cancel",
    namePlaceholder: "Your name",
    emailPlaceholder: "Email (never published)",
    websitePlaceholder: "Website (optional)",
    commentPlaceholder: "Share your thoughts…",
    postComment: "Post comment",
    posting: "Posting…",
    aiBadge: "AI Assistant",
    noComments: "No comments yet. Start the conversation!",
  },
  command: {
    placeholder: "Type a command or jump to a section...",
    hint: "Press Esc to close · Enter to run",
    groups: {
      navigation: "Navigation",
      actions: "Actions",
      preferences: "Preferences",
    },
    actions: {
      downloadCv: "Download current-language CV",
      copyEmail: "Copy email address",
      emailCopied: "Email copied",
      toggleTheme: "Toggle light/dark theme",
      switchLanguage: "Switch language",
    },
  },
  chat: {
    bubbleLabel: "Chat with Dedy's AI assistant",
    title: "Ask about Dedy",
    subtitle: "AI assistant trained on his portfolio",
    online: "Online",
    greeting:
      "Hey 👋 I'm the bot Dedy parked here while he's heads-down coding. Ask me about his projects, stack, vibe, availability — or just say hi.",
    suggestionLabel: "Try asking:",
    suggestions: [
      {
        label: "TL;DR",
        prompt: "Give me a quick TL;DR on who Dedy is.",
      },
      {
        label: "Coolest project",
        prompt: "What's the coolest thing Dedy has shipped recently and why?",
      },
      {
        label: "Stack vibes",
        prompt: "What's Dedy's go-to stack, and what does he actually enjoy working with?",
      },
      {
        label: "Can I hire him?",
        prompt: "Is Dedy open to new gigs? What's the best way to reach him?",
      },
    ],
    inputPlaceholder: "Ask me anything about Dedy…",
    send: "Send",
    stop: "Stop",
    reset: "Start over",
    typing: "Thinking…",
    poweredBy: "Powered by Gemini",
    disclaimer: "AI responses may be inaccurate — verify important details.",
    errorGeneric:
      "Something went wrong while reaching the AI. Please try again in a moment.",
    closeLabel: "Close chat",
    quickActionsTitle: "Talk to Dedy directly:",
    quickActions: {
      email: "Email",
      whatsapp: "WhatsApp",
      linkedin: "LinkedIn",
    },
  },
  footer: {
    crafted: "Crafted with SolidJS, Elysia, TypeScript & Tailwind CSS.",
    location: "Designed and shipped from Indonesia.",
  },
  pdf: {
    summary: "Summary",
    experience: "Experience",
    skills: "Skills",
    projects: "Selected Projects",
    education: "Education",
    pageOf: "Page {{n}} of {{total}}",
    email: "Email:",
    phone: "Phone:",
    location: "Location:",
    linkedin: "LinkedIn:",
    techStack: "Tech Stack:",
    tech: "Tech:",
  },
}

export type FrontendDictionary = typeof frontendEn
