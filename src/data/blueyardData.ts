export interface PortfolioCompany {
  name: string;
  tagline: string;
  exit?: boolean;
  priorWork?: boolean;
  glyph: "bars" | "orbit" | "prism" | "hex" | "wave" | "node" | "delta" | "grid";
  url?: string;
}

export interface ThesisSection {
  index: string;
  id: string;
  webglKey: "computing" | "engineering" | "biology" | "crypto";
  gradientClass: string;
  align: "left" | "right";
  title: string;
  copy: string;
  companies: PortfolioCompany[];
}

export interface TeamMember {
  name: string;
  role: "Investment Team" | "Operations";
  country: string;
  flag: string;
  linkedin?: string;
  x?: string;
}

export const NAV_SECTIONS = [
  { num: "01", label: "Computation & Intelligence", href: "#section-0", gradientClass: "gradient-computing" },
  { num: "02", label: "Engineering, Aerospace & Defense", href: "#section-1", gradientClass: "gradient-engineering" },
  { num: "03", label: "Biology & Chemistry", href: "#section-2", gradientClass: "gradient-biology" },
  { num: "04", label: "Crypto", href: "#section-3", gradientClass: "gradient-crypto" },
  { num: "05", label: "Who We Are", href: "#section-4", gradientClass: "gradient-team" },
] as const;

export const LIVE_TICKER_ITEMS = [
  "Castelion raises $1bn Series C at a $13bn valuation",
  "Marvel Fusion advances next-generation laser-driven fusion",
  "Chemify scales Chemputation for autonomous molecular synthesis",
  "Corintis pioneers microfluidic silicon cooling for AI datacenters",
  "Privy powers seamless embedded wallets across open networks",
];

export const HIGHLIGHT_COMPANIES: PortfolioCompany[] = [
  { name: "Castelion", tagline: "Hypersonic Defense Systems", glyph: "delta" },
  { name: "Chemify", tagline: "Digital Chemistry & Chemputation", glyph: "hex" },
  { name: "Corintis", tagline: "Microfluidic Chip Cooling", glyph: "grid" },
  { name: "Corgi", tagline: "AI-Native Insurance Infrastructure", priorWork: true, glyph: "orbit" },
  { name: "Filecoin", tagline: "Decentralized Storage Network", exit: true, glyph: "wave" },
  { name: "Groq", tagline: "Deterministic LPU Inference", exit: true, priorWork: true, glyph: "bars" },
  { name: "Harmattan AI", tagline: "Autonomous Defense Systems", priorWork: true, glyph: "prism" },
  { name: "IonQ", tagline: "Trapped-Ion Quantum Computing", exit: true, priorWork: true, glyph: "orbit" },
  { name: "Marvel Fusion", tagline: "Laser-Driven Fusion Energy", glyph: "prism" },
  { name: "Peak Games", tagline: "Interactive Consumer Software", exit: true, priorWork: true, glyph: "delta" },
  { name: "Privy", tagline: "Embedded Wallet Infrastructure", exit: true, glyph: "node" },
  { name: "Protocol Labs", tagline: "Internet Protocol R&D", glyph: "hex" },
];

export const THESIS_SECTIONS: ThesisSection[] = [
  {
    index: "01",
    id: "section-0",
    webglKey: "computing",
    gradientClass: "gradient-computing",
    align: "left",
    title: "Computation & Intelligence",
    copy: "We invest in applied computation fueling technological breakthroughs enabling a safe, stable, and prosperous world to come – fabric-layer applications and functionality most people won’t ever see or know about.",
    companies: [
      { name: "Groq", tagline: "LPU AI Inference", exit: true, priorWork: true, glyph: "bars" },
      { name: "IonQ", tagline: "Quantum Computing", exit: true, priorWork: true, glyph: "orbit" },
      { name: "Corintis", tagline: "Microfluidic Cooling", glyph: "grid" },
      { name: "Protocol Labs", tagline: "Open Protocols", glyph: "hex" },
      { name: "PhysicsX", tagline: "AI Physics Simulation", glyph: "wave" },
      { name: "Modular", tagline: "Unified AI Infrastructure", glyph: "bars" },
      { name: "Vectara", tagline: "Trusted Retrieval AI", glyph: "node" },
      { name: "Gretel", tagline: "Synthetic Data Platform", exit: true, glyph: "prism" },
      { name: "Baseten", tagline: "Model Inference Cloud", glyph: "grid" },
      { name: "Ayar Labs", tagline: "Optical I/O Interconnects", glyph: "wave" },
      { name: "Corgi", tagline: "AI Risk Modeling", priorWork: true, glyph: "orbit" },
      { name: "Peak Games", tagline: "Interactive Systems", exit: true, priorWork: true, glyph: "delta" },
      { name: "Fiddler", tagline: "AI Observability", glyph: "bars" },
      { name: "Normal Computing", tagline: "Probabilistic Hardware", glyph: "hex" },
      { name: "Q-CTRL", tagline: "Quantum Control Software", glyph: "orbit" },
      { name: "Seeqc", tagline: "Digital Quantum Chips", glyph: "grid" },
    ],
  },
  {
    index: "02",
    id: "section-1",
    webglKey: "engineering",
    gradientClass: "gradient-engineering",
    align: "right",
    title: "Engineering, Aerospace & Defense",
    copy: "From engineering our way through planetary challenges, to defending resilient, democratic societies, we fund solutions to the hypermodern problems facing humanity.",
    companies: [
      { name: "Castelion", tagline: "Hypersonic Systems", glyph: "delta" },
      { name: "Marvel Fusion", tagline: "Laser Fusion Energy", glyph: "prism" },
      { name: "Stark", tagline: "Autonomous Defense", priorWork: true, glyph: "bars" },
      { name: "Harmattan AI", tagline: "Tactical Autonomy", priorWork: true, glyph: "node" },
      { name: "Proxima Fusion", tagline: "Stellarator Fusion", glyph: "orbit" },
      { name: "Inversion", tagline: "Orbital Delivery Vehicles", glyph: "delta" },
      { name: "Varda Space", tagline: "In-Space Manufacturing", glyph: "hex" },
      { name: "Twelve", tagline: "Carbon Transformation", glyph: "wave" },
      { name: "Sublime Systems", tagline: "Zero-Carbon Cement", glyph: "grid" },
      { name: "Form Energy", tagline: "Multi-Day Storage", glyph: "bars" },
      { name: "Base Power", tagline: "Distributed Grid Storage", glyph: "prism" },
      { name: "Hadrian", tagline: "Automated Precision Factories", glyph: "grid" },
    ],
  },
  {
    index: "03",
    id: "section-2",
    webglKey: "biology",
    gradientClass: "gradient-biology",
    align: "left",
    title: "Biology & Chemistry",
    copy: "We support foundational bio and chemical technologies that could unlock a longer, healthier human arc … and prepare us for threats we can’t yet see.",
    companies: [
      { name: "Chemify", tagline: "Chemputation Platform", glyph: "hex" },
      { name: "Bit.bio", tagline: "Cell Programming", glyph: "orbit" },
      { name: "Clock.bio", tagline: "Human Rejuvenation", glyph: "wave" },
      { name: "Meatable", tagline: "Cultivated Protein", glyph: "node" },
      { name: "Enveda", tagline: "AI Natural Chemistry", glyph: "prism" },
      { name: "Cradle", tagline: "Generative Protein Design", glyph: "hex" },
      { name: "Gordian Bio", tagline: "In-Vivo Screening", glyph: "grid" },
      { name: "Retro Bio", tagline: "Cellular Reprogramming", glyph: "orbit" },
      { name: "Chai Discovery", tagline: "Molecular Foundation Models", glyph: "wave" },
      { name: "Terray Therapeutics", tagline: "Small Molecule AI", glyph: "delta" },
      { name: "Scribe", tagline: "CRISPR By Design", glyph: "bars" },
      { name: "Bioptimus", tagline: "Biology Foundation Models", glyph: "node" },
    ],
  },
  {
    index: "04",
    id: "section-3",
    webglKey: "crypto",
    gradientClass: "gradient-crypto",
    align: "right",
    title: "Crypto",
    copy: "The way we move and orchestrate capital must level-up in order to accommodate faster, tech-enabled economies. We invest in futuristic capital coordination systems that are open, resilient, and frictionless.",
    companies: [
      { name: "Filecoin", tagline: "Open Storage Network", exit: true, glyph: "wave" },
      { name: "Privy", tagline: "Embedded Wallets", exit: true, glyph: "node" },
      { name: "OpenZeppelin", tagline: "Smart Contract Security", glyph: "hex" },
      { name: "Aztec", tagline: "Programmable Privacy", glyph: "prism" },
      { name: "Centrifuge", tagline: "Onchain Credit Markets", glyph: "orbit" },
      { name: "Radicle", tagline: "Sovereign Code Collaboration", glyph: "grid" },
      { name: "Obol", tagline: "Distributed Validators", glyph: "bars" },
      { name: "Safe", tagline: "Smart Account Standard", glyph: "delta" },
      { name: "Flashbots", tagline: "Transparent MEV Infrastructure", glyph: "wave" },
      { name: "Succinct", tagline: "Zero-Knowledge Proving", glyph: "prism" },
      { name: "EigenLayer", tagline: "Shared Security Protocol", glyph: "hex" },
      { name: "Ceramic", tagline: "Decentralized Data Streams", glyph: "node" },
      { name: "Nethermind", tagline: "Ethereum Execution Client", glyph: "grid" },
      { name: "Gnosis", tagline: "Open Financial Rails", glyph: "orbit" },
      { name: "Zama", tagline: "Fully Homomorphic Encryption", glyph: "bars" },
      { name: "Celestia", tagline: "Modular Data Availability", glyph: "delta" },
    ],
  },
];

export const TEAM_MEMBERS: TeamMember[] = [
  { name: "Chad Fowler", role: "Investment Team", country: "US", flag: "🇺🇸", linkedin: "https://linkedin.com", x: "https://x.com" },
  { name: "Ciarán O'Leary", role: "Investment Team", country: "IE", flag: "🇮🇪", linkedin: "https://linkedin.com", x: "https://x.com" },
  { name: "David Byrd", role: "Investment Team", country: "US", flag: "🇺🇸", linkedin: "https://linkedin.com" },
  { name: "Mike Wax", role: "Investment Team", country: "DE", flag: "🇩🇪", linkedin: "https://linkedin.com" },
  { name: "Jason Whitmire", role: "Investment Team", country: "US", flag: "🇺🇸", linkedin: "https://linkedin.com", x: "https://x.com" },
  { name: "Tim Robinson", role: "Investment Team", country: "AU", flag: "🇦🇺", linkedin: "https://linkedin.com" },
  { name: "Alejo Salles", role: "Investment Team", country: "AR", flag: "🇦🇷", x: "https://x.com" },
  { name: "Alex Korman", role: "Investment Team", country: "US", flag: "🇺🇸", linkedin: "https://linkedin.com" },
  { name: "Katie Hewitt", role: "Investment Team", country: "US", flag: "🇺🇸", linkedin: "https://linkedin.com" },
  { name: "Peter Read", role: "Investment Team", country: "UK", flag: "🇬🇧", linkedin: "https://linkedin.com" },
  { name: "Philipp Banhardt", role: "Investment Team", country: "DE", flag: "🇩🇪", linkedin: "https://linkedin.com" },
  { name: "Trent McConaghy", role: "Investment Team", country: "CA", flag: "🇨🇦", x: "https://x.com" },
  { name: "Antoaneta Mintcheva", role: "Operations", country: "US", flag: "🇺🇸", linkedin: "https://linkedin.com" },
  { name: "Charlotte Greer", role: "Operations", country: "UK", flag: "🇬🇧", linkedin: "https://linkedin.com" },
  { name: "Cristel Mayer", role: "Operations", country: "DE", flag: "🇩🇪", linkedin: "https://linkedin.com" },
  { name: "Jonah Kaplan", role: "Operations", country: "US", flag: "🇺🇸", linkedin: "https://linkedin.com" },
  { name: "Lucille Swan", role: "Operations", country: "DE", flag: "🇩🇪", linkedin: "https://linkedin.com" },
  { name: "Lukas Hänle", role: "Operations", country: "DE", flag: "🇩🇪", linkedin: "https://linkedin.com" },
  { name: "Martina Bortot", role: "Operations", country: "IT", flag: "🇮🇹", linkedin: "https://linkedin.com" },
  { name: "Yenilee Ičagić", role: "Operations", country: "DE", flag: "🇩🇪", linkedin: "https://linkedin.com" },
];

export const MANIFESTO_PARAGRAPHS = [
  "We are living through an inflection point where the tools we build no longer merely optimize the edges of society—they rewrite the underlying fabric of computation, energy, biology, and capital.",
  "When the band of possible outcomes widens this dramatically, incrementalism is not a safe harbor. The margin between abundance and fragility has narrowed to a razor’s edge.",
  "At BlueYard, we back founders who choose to put their hand in the box: scientists, engineers, and builders willing to endure the uncertainty of first-principles breakthroughs when the consensus looks away.",
  "We invest in only two kinds of technologies: those that move humanity decisively toward utopia—unlocking clean fusion energy, programmable biology, deterministic intelligence, and frictionless capital—and those that hold the line against oblivion, defending open and resilient societies.",
  "Founded in 2016 as a small, equal partnership across the US and Europe, we lead or co-lead from pre-seed to Series A with conviction, patience, and deep technical respect for the people building what comes next.",
];
