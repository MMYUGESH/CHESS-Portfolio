import type { Square } from 'chess.js'

// Add your real profile links here. Empty strings are hidden.
export const LINKS = { linkedin: '', github: '', site: 'https://work.kadal.cc' }

export type Trigger =
  | { type: 'capture'; square: Square }
  | { type: 'bonus' }
  | { type: 'check' }

export interface Item {
  id: string
  kind: string
  title: string
  meta?: string
  body: string
  tags?: string[]
  points?: string[]
  rows?: [string, string][]
  trigger: Trigger
}

const cap = (square: Square): Trigger => ({ type: 'capture', square })
const role = (id: string, sq: Square, title: string, meta: string): Item => ({
  id, kind: 'Experience', title, meta, trigger: cap(sq),
  body: 'Selected work across these roles includes AI-enabled product development, full-stack application engineering, API integrations, real-time communication workflows, and enterprise frontend modernization.',
})

export const ITEMS: Item[] = [
  // Queen, rooks, bishops, knights: the big projects
  { id: 'messageblue', kind: 'AI project', title: 'MessageBlue: iMessage API for AI agents', trigger: cap('d8'),
    body: 'Agent layer with retrieval over customer knowledge, persistent memory, voice-note replies and safe tool writes. CRM webhooks and VoIP bridges connect HubSpot, Attio, GoHighLevel and Teams.',
    tags: ['Node.js', 'LLMs', 'RAG', 'WebSocket', 'HMAC', 'Swagger', 'Zapier'] },
  { id: 'blush', kind: 'AI project', title: 'Blush: VIP matchmaking agents and CRM', trigger: cap('a8'),
    body: 'Production agents for client chat, scheduling and outbound calling. Twilio and SendBlue messaging with observability, Appium capture with CV + LLM profile normalization, and live-call dashboards built on Media Streams and AssemblyAI transcription.',
    tags: ['LangChain', 'Langfuse', 'React', 'Node.js', 'Firebase', 'Twilio', 'Appium', 'MongoDB'] },
  { id: 'toldo', kind: 'AI project', title: 'Toldo: no-code AI assistant builder', trigger: cap('h8'),
    body: 'Serverless assistant builder with chat-to-creation workflows. Assistants publish to Web, Slack, Telegram and Microsoft Teams.',
    tags: ['Cloudflare Workers', 'Durable Objects', 'D1', 'LLMs', 'React'] },
  { id: 'lana', kind: 'AI project', title: 'Lana: iMessage AI assistant', trigger: cap('c8'),
    body: 'User lifecycle, referral flows, webhook routing and group-chat UX. AppleScript automation on distributed Mac agents handles messages, tapbacks and read receipts.',
    tags: ['Node.js', 'AppleScript', 'iMessage', 'React'] },
  { id: 'comms', kind: 'Project', title: 'Microservices communication platform', trigger: cap('f8'),
    body: 'Multi-channel messaging (email, SMS, iMessage, push), file storage and AI-assisted content generation behind type-safe APIs and validation.',
    tags: ['Node.js', 'Fastify', 'tRPC', 'AWS SES/SNS', 'Azure', 'Prisma', 'Zod'] },
  { id: 'sign', kind: 'AI project', title: 'Sign language recognition', trigger: cap('b8'),
    body: 'Video pipeline with pose extraction, temporal CNN-RNN models, augmentation experiments, a REST API and a React inference UI.',
    tags: ['Computer Vision', 'Python', 'CNN-RNN', 'React'] },
  { id: 'ecograde', kind: 'AI project', title: 'EcoGradeML: food eco-grade prediction', trigger: cap('g8'),
    body: 'Ordinal classification of food eco-grades (A to E) from ingredient text, using multilingual features and Open Food Facts data.',
    tags: ['Python', 'XGBoost', 'TF-IDF', 'CORAL', 'Embeddings', 'NLP'] },
  // Pawns: career timeline and product work
  role('ramco', 'a7', 'Analyst Programmer, Ramco Systems', 'Jul 2021 – Jun 2023'),
  role('clubits', 'b7', 'Full-Stack Developer, cluBITS Solutions', 'Sep 2023 – Mar 2025'),
  role('fifth', 'c7', 'Frontend Developer, The Fifth Element Consultancy', 'Mar 2025 – May 2025'),
  role('qualkode', 'd7', 'Software Engineer, Qualkode Technologies', 'Jun 2025 – Present'),
  { id: 'eligibility', kind: 'Project', title: 'Eligibility verification system', trigger: cap('e7'),
    body: 'Insurance eligibility workflows with QR card upload, server-driven updates over SSE and optimized data tables for operations teams.',
    tags: ['React', 'TanStack Query', 'TanStack Table', 'Fastify', 'tRPC'] },
  { id: 'portals', kind: 'Project', title: 'Interactive education portals', trigger: cap('f7'),
    body: 'Responsive, accessible learning interfaces. Migrated legacy Angular applications to React with shared component patterns and centralized state.',
    tags: ['Next.js', 'React', 'Redux Toolkit', 'TypeScript'] },
  { id: 'uilib', kind: 'Project', title: 'Enterprise UI component library', trigger: cap('g7'),
    body: 'Documented reusable components in Storybook, optimized stored procedures and supported the React migration of a large enterprise frontend.',
    tags: ['React', 'Storybook', 'SSMS'] },
  { id: 'gis', kind: 'AI project', title: 'Chennai 15-minute city GIS', trigger: cap('h7'),
    body: 'Isochrone APIs, ward-level accessibility scoring, spatial clustering and LLM-assisted analysis in a map-centric web application.',
    tags: ['GIS', 'Python', 'LLM', 'React'] },
  // King: given by check
  { id: 'contact', kind: 'Profile', title: 'Check. Here is who is playing.', trigger: { type: 'check' },
    body: 'AI product engineer and full-stack developer. I design and ship production AI systems: LLM agents with tool use and durable task loops, RAG and vector retrieval, real-time voice and messaging pipelines, and observability across prompts and traces. I own the work from agent logic to the interface.',
    rows: [['Email', 'mmyugesh@gmail.com'], ['Phone', '+91 9677279963'], ['Studio', 'work.kadal.cc']] },
  // Bonus: unlocked by quiet moves, in this order
  { id: 'skills', kind: 'Skills', title: 'Toolkit', trigger: { type: 'bonus' },
    body: 'What I reach for across the stack.',
    rows: [
      ['AI / ML', 'LLMs, LangChain, RAG, NLP, Computer Vision, Python, Langfuse, Azure AI, Google AI'],
      ['Frontend', 'React, Next.js, Redux, Material UI, ShadCN/UI, TanStack Query, TanStack Table'],
      ['Backend', 'Node.js, Fastify, Express, tRPC, REST, Swagger, Zod, SSE, Firebase Functions'],
      ['Data', 'MongoDB, MySQL, SQL Server, Azure SQL, Prisma, Firestore'],
      ['Cloud', 'Azure, AWS SES, AWS SNS, Docker, Cloudflare Workers, Firebase'],
      ['Quality', 'Cypress, Appium, Nightwatch'],
      ['Integrations', 'Twilio, AssemblyAI, iMessage, AppleScript, HubSpot, Attio, GoHighLevel, Teams, Zapier'],
    ] },
  { id: 'education', kind: 'Education', title: 'M.Tech in Artificial Intelligence, SRM Institute', meta: 'Pursuing', trigger: { type: 'bonus' },
    body: 'CGPA 8.70 through the 2nd semester.',
    rows: [['B.E, Electronics and Communication', 'Easwari Engineering College, 73%'], ['HSC / SSLC', '87% / 96%, SBOA Matriculation Hr Sec School']] },
  { id: 'cert', kind: 'Certification', title: 'MERN Stack Developer', meta: 'Dec 2020 – May 2021', trigger: { type: 'bonus' },
    body: 'GUVI Geek Technologies Pvt. Ltd.' },
  { id: 'resumegen', kind: 'AI project', title: 'AI-powered resume generation', trigger: { type: 'bonus' },
    body: 'Automated CV generation with structured data extraction, dynamic section formatting and export-ready document output.',
    tags: ['Next.js', 'React', 'LLMs', 'TypeScript'] },
  { id: 'nlp', kind: 'AI project', title: 'AI assistants and NLP workflows', trigger: { type: 'bonus' },
    body: 'Composable LangChain pipelines, text classification, feature engineering and model evaluation for assistant-style applications.',
    tags: ['LangChain', 'LLMs', 'NLP', 'Semantic embeddings'] },
  { id: 'studio', kind: 'Studio', title: 'work.kadal.cc', trigger: { type: 'bonus' },
    body: 'An independent AI product studio, co-built with a colleague.' },
]

const NAMES: Record<string, string> = { e8: 'king', d8: 'queen', a8: 'rook', h8: 'rook', b8: 'knight', g8: 'knight', c8: 'bishop', f8: 'bishop' }
export const describeSquare = (sq: Square) =>
  sq[1] === '7' ? `pawn on the ${sq[0]}-file` : `${NAMES[sq]} on ${sq}`

export const hintFor = (i: Item) =>
  i.trigger.type === 'capture' ? `Capture the black ${describeSquare(i.trigger.square)}`
  : i.trigger.type === 'check' ? 'Give check to the black king'
  : 'Make a quiet move'

export const triggerNote = (i: Item) =>
  i.trigger.type === 'capture' ? `Unlocked by capturing the black ${describeSquare(i.trigger.square)}`
  : i.trigger.type === 'check' ? 'Unlocked by giving check'
  : 'Unlocked by a quiet move'

const POINTS: Record<string, string[]> = {
  messageblue: ['Retrieval over customer knowledge (RAG) with persistent memory', 'Voice-note replies and safe tool writes', 'CRM webhooks and VoIP bridges for HubSpot, Attio, GoHighLevel and Teams'],
  blush: ['Production agents for client chat, scheduling and outbound calling', 'Twilio and SendBlue messaging with Langfuse observability', 'Appium capture with CV + LLM profile normalization', 'Live-call dashboards on Media Streams with AssemblyAI transcription'],
  toldo: ['Chat-to-creation workflow for building assistants', 'Serverless on Cloudflare Workers with Durable Objects and D1', 'Publishes to Web, Slack, Telegram and Microsoft Teams'],
  lana: ['User lifecycle, referral flows and webhook routing', 'Group-chat UX', 'AppleScript automation on distributed Mac agents: messages, tapbacks and read receipts'],
  comms: ['Email, SMS, iMessage and push in one platform', 'File storage and AI-assisted content generation', 'Type-safe APIs with Zod validation (Fastify, tRPC)'],
  sign: ['Pose extraction and temporal CNN-RNN models', 'Augmentation experiments', 'REST API with a React inference UI'],
  ecograde: ['Ordinal classification of eco-grades A to E', 'Multilingual features from ingredient text', 'Built on Open Food Facts data'],
  eligibility: ['QR card upload for insurance eligibility checks', 'Server-driven updates over SSE', 'Optimized data tables for operations teams'],
  portals: ['Migrated legacy Angular apps to React', 'Shared component patterns and centralized state', 'Responsive, accessible learning interfaces'],
  uilib: ['Reusable components documented in Storybook', 'Optimized stored procedures', 'Supported the React migration of a large enterprise frontend'],
  gis: ['Isochrone APIs and ward-level accessibility scoring', 'Spatial clustering', 'LLM-assisted analysis in a map-centric web app'],
  resumegen: ['Structured data extraction', 'Dynamic section formatting', 'Export-ready document output'],
  nlp: ['Composable LangChain pipelines', 'Text classification and feature engineering', 'Model evaluation'],
}
ITEMS.forEach((i) => { i.points = POINTS[i.id] })

export const kindColor = (k: string) =>
  k === 'Experience' ? '#5fd0c3' : k === 'Profile' ? '#ff7a59' : k === 'AI project' || k === 'Project' ? '#e0a458' : '#a58bff'
