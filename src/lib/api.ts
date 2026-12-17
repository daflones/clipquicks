export type Revision = {
  id: string;
  label: string;
  createdAt: string;
  baseRevisionId?: string | null;
  status: string;
  changes: {
    heroTreatment: 'flat' | 'neon';
    musicDipFinal: boolean;
    narrationText?: string;
    captionsEnabled?: boolean;
    transitionStyle?: string;
  };
  operations?: Array<Record<string, unknown>>;
  note?: string;
};

export type ChatMessage = {
  id: string;
  role: 'user' | 'editor';
  text: string;
  createdAt: string;
  kind?: string;
  jobId?: string;
  revisionId?: string;
  operations?: Array<Record<string, unknown>>;
};

export type Project = {
  id: string;
  title: string;
  mode: string;
  contentMode?: string;
  durationPreset?: string;
  durationSeconds?: number;
  aspectRatio?: string;
  voiceMode?: 'own' | 'ai';
  elevenLabsBilling?: 'byok' | 'platform';
  soundtrack?: boolean;
  soundEffects?: boolean;
  briefing: string;
  styleGuide: Record<string, unknown>;
  storyboard: Array<{id: string; intervalo: string; funcao: string; descricao: string}>;
  activeRevisionId: string;
  revisions: Revision[];
  messages: ChatMessage[];
  voiceoverPath?: string;
  quote?: Quote | null;
  workflow?: Workflow | null;
  script?: ScriptPlan | null;
  narration?: Record<string, unknown> | null;
  references?: string[];
  cuePlan?: CuePlan | null;
  readingGuide?: ReadingGuide | null;
};

export type Workflow = {
  currentStage: string;
  voiceMode: 'own' | 'ai';
  stages: Array<{id: string; label: string; status: 'pending' | 'in-progress' | 'waiting' | 'complete' | 'failed'; message?: string}>;
};

export type ScriptPlan = {
  title: string;
  hook: string;
  premise: string;
  targetAudience: string;
  cta: string;
  provider: string;
  estimatedWords: number;
  characters: Array<{id: string; name: string; voiceDescription: string; voiceId?: string | null}>;
  dialogue: Array<{sceneId: string; speakerId: string; text: string; delivery: string}>;
  scenes: Array<{id: string; start: number; end: number; purpose: string; visualDirection: string; motionDirection: string; audioDirection: string}>;
};

export type Quote = {
  durationPreset: string;
  seconds: number;
  kind: string;
  voiceMode: string;
  elevenLabsBilling: string;
  items: Array<{id: string; label: string; provider: string; costUsd: number; billedCostUsd: number; waivedByByok?: boolean}>;
  providerCostUsd: number;
  bufferedCostBrl: number;
  saleBrl: number;
  credits: number;
  note: string;
};

export type Job = {
  id: string;
  type: string;
  projectId: string;
  revisionId: string;
  revisionLabel?: string;
  status: string;
  stageLabel?: string;
  stageDetail?: string;
  stageHistory?: Array<{stage: string; label: string; detail: string; at: string; progress: number}>;
  progress: number;
  error?: string;
  createdAt?: string;
  updatedAt?: string;
  jaEmAndamento?: boolean;
  narrationProvider?: string;
  artifacts?: Array<{type: string; path: string; url: string; filename: string}>;
  verification?: Record<string, unknown>;
  creativeAnalysis?: {
    provider?: string;
    model?: string;
    custo?: number;
    objetivo?: string;
    tom?: string;
    erro?: string;
    analise?: Record<string, unknown>;
    execucao?: string[];
    trilha?: {clima?: string; entrada?: string; final?: string} | null;
    paleta?: Record<string, string>;
    cenas?: Array<{
      id: string; papel: string; inicio: number; fim: number; layout: string;
      headline: string; subheadline?: string; caption?: string; visualFocus?: string;
      camera?: string; transition?: string; oQueFazer?: string; comoFazer?: string;
      elementos?: string[]; deixa?: string;
    }>;
    elementos?: string[];
  };
  qualityCritique?: {
    nota_0_a_10?: number;
    aprovado?: boolean;
    parece_profissional?: boolean;
    problemas?: string[];
    pontos_fortes?: string[];
    correcoes_prioritarias?: string[];
    por_cena?: Array<{cena?: string; nota?: number; problema?: string; correcao?: string}>;
    veredito?: string;
  };
  qaLoop?: Array<{
    tentativa: number;
    nota: number | null;
    aprovado: boolean;
    veredito?: string;
    render?: string;
  }>;
};

export type Health = {
  ok: boolean;
  exportRoot: string;
  destinationLabel: string;
  elevenlabsConfigured: boolean;
  elevenlabs?: ElevenLabsStatus;
  openrouterConfigured?: boolean;
  groqConfigured?: boolean;
  aiModels?: Record<string, string>;
  localVoice: string;
  engines: Record<string, string>;
};

export type ReadingGuide = {
  title: string;
  mode: string;
  targetWpm: number;
  estimatedSeconds: number;
  notes: string[];
  warnings: string[];
  lines: Array<{index: number; sceneId: string; speaker: string; text: string; delivery: string; targetWpm: number; estimatedSeconds: number; pauseAfterMs: number; instruction: string}>;
};

export type Cue = {
  id: string;
  script_word_index: number | null;
  anchor: string;
  sfx: string | null;
  action: string;
  contact_offset_ms: number;
  gain_db?: number;
  valid_anchor?: boolean;
};

export type CuePlan = {
  version: number;
  canonical_tokens: string[];
  word_source?: string | null;
  scenes: Array<{id: string; purpose: string; first: number; last: number; dialogue_lines: number[]}>;
  cues: Cue[];
  subtitles: Array<{first: number; last: number; text: string}>;
  pauses: Array<{after_word: number; ms: number}>;
  music?: Record<string, unknown>;
  stats?: {words: number; lines_mapped: number; lines_total: number; coverage: number};
};

export type ReferenceItem = {
  id: string;
  name: string;
  path: string;
  source: string;
  bytes: number;
  duration: number | null;
  width: number | null;
  height: number | null;
  thumb: string | null;
  analysis: {resumo: string; paleta: string[]; ritmo: Record<string, unknown>; analyzedAt: string} | null;
};

export type ReferenceAnalysis = {
  resumo: string;
  ritmo: Record<string, unknown>;
  paleta: string[];
  tipografia: Record<string, unknown>;
  movimento: Record<string, unknown>;
  audio: Record<string, unknown>;
  estrutura: Array<Record<string, unknown>>;
  tecnicas_do_kit: string[];
  regras_adotar: string[];
  regras_evitar: string[];
};

export type ElevenLabsStatus = {
  configured: boolean;
  source: 'customer' | 'platform' | 'none';
  masked: string;
  updatedAt?: string | null;
  tier?: string | null;
};

export type Catalog = {
  durationPresets: Array<{id: string; seconds: number; kind: string; label: string}>;
  contentModes: Array<{id: string; label: string}>;
  voiceModes: Array<{id: string; label: string; advancedPlanRequired: boolean}>;
  elevenLabsBillingModes: Array<{id: string; label: string; upgradeRequired: boolean}>;
};

export type Plan = {
  id: string;
  nome: string;
  preco: number;
  periodo: string;
  recomendado?: boolean;
  quotas: Record<string, number>;
  beneficios: string[];
};

const API = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:4100';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    headers: init?.body instanceof FormData ? undefined : {'content-type': 'application/json'},
    ...init
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Erro ${response.status}`);
  return data as T;
}

export const api = {
  base: API,
  health: () => request<{ } & Health>('/api/health'),
  catalog: () => request<Catalog>('/api/catalog'),
  quote: (input: Record<string, unknown>) => request<{quote: Quote}>('/api/quotes', {method: 'POST', body: JSON.stringify(input)}),
  projects: () => request<{projects: Project[]}>('/api/projects'),
  project: (id: string) => request<{project: Project}>(`/api/projects/${id}`),
  createProject: (input: Record<string, unknown>) => request<{project: Project}>('/api/projects', {method: 'POST', body: JSON.stringify(input)}),
  sendMessage: (id: string, text: string) => request<{project: Project; job?: Job}>(`/api/projects/${id}/messages`, {method: 'POST', body: JSON.stringify({text})}),
  startRender: (id: string) => request<{job: Job; message?: string}>(`/api/projects/${id}/render`, {method: 'POST', body: '{}'}),
  acceptRevision: (projectId: string, revisionId: string) => request<{project: Project}>(`/api/projects/${projectId}/revisions/${revisionId}/accept`, {method: 'POST', body: '{}'}),
  job: (id: string) => request<{job: Job}>(`/api/jobs/${id}`),
  jobs: () => request<{jobs: Job[]}>('/api/jobs'),
  localMedia: () => request<{roots: Record<string, string>; groups: Array<{role: string; root: string; exists: boolean; files: Array<{path: string; name: string; bytes: number; type: string; metadata: Record<string, unknown>}>}>}>('/api/local-media'),
  importLocal: (projectId: string, path: string, role = 'bruto') => request<{asset: Record<string, unknown>; project: Project}>(`/api/projects/${projectId}/import-local`, {method: 'POST', body: JSON.stringify({path, role})}),
  plans: () => request<{plans: Plan[]}>('/api/plans'),
  savePlan: (plan: Plan) => request<{plan: Plan}>(`/api/plans/${plan.id}`, {method: 'PUT', body: JSON.stringify(plan)}),
  narrate: (text: string) => request<{provider: string; generated: boolean; file: string; warnings?: string[]}>('/api/narration', {method: 'POST', body: JSON.stringify({text})}),
  uploadNarration: (projectId: string, file: File) => {
    const body = new FormData();
    body.append('audio', file);
    return request<{ok: boolean; transcript?: {text?: string}; warning?: string; project?: Project}>(`/api/projects/${projectId}/narration`, {method: 'POST', body});
  },
  generateScript: (projectId: string, briefing?: string) => request<{project: Project; script: ScriptPlan}>(`/api/projects/${projectId}/script`, {method: 'POST', body: JSON.stringify({briefing})}),
  generateProjectNarration: (projectId: string, voices: Record<string, string>) => request<{project: Project; provider: string; warnings?: string[]; words?: number; lexical?: Record<string, unknown>}>(`/api/projects/${projectId}/narration/generate`, {method: 'POST', body: JSON.stringify({voices})}),
  readingGuide: (projectId: string, regenerate = false) => request<{guide: ReadingGuide}>(`/api/projects/${projectId}/reading-guide`, regenerate ? {method: 'POST', body: '{}'} : undefined),
  cuePlan: (projectId: string, overrides?: {cues?: Cue[]; music?: Record<string, unknown>}) => request<{cuePlan: CuePlan; warnings?: string[]}>(`/api/projects/${projectId}/cue-plan`, overrides ? {method: 'POST', body: JSON.stringify(overrides)} : undefined),
  jobPackage: (jobId: string) => request<{package: Record<string, unknown> | null; files: Array<{name: string; url: string; bytes: number}>}>(`/api/jobs/${jobId}/package`),
  knowledge: () => request<{files: string[]; techniques: string[]}>('/api/knowledge'),
  references: () => request<{references: ReferenceItem[]}>('/api/references'),
  analyzeReference: (id: string) => request<{id: string; analysis: ReferenceAnalysis}>(`/api/references/${id}/analyze`, {method: 'POST', body: '{}'}),
  attachReferences: (projectId: string, ids: string[]) => request<{project: Project; attached: number}>(`/api/projects/${projectId}/references`, {method: 'POST', body: JSON.stringify({ids})}),
  elevenLabsSettings: () => request<{elevenlabs: ElevenLabsStatus}>('/api/settings/elevenlabs'),
  saveElevenLabsKey: (apiKey: string) => request<{elevenlabs: ElevenLabsStatus; message: string}>('/api/settings/elevenlabs', {method: 'PUT', body: JSON.stringify({apiKey})}),
  deleteElevenLabsKey: () => request<{elevenlabs: ElevenLabsStatus}>('/api/settings/elevenlabs', {method: 'DELETE'}),
  elevenLabsVoices: () => request<{voices: Array<{id: string; name: string; category?: string; labels?: Record<string, string>; previewUrl?: string | null}>}>('/api/settings/elevenlabs/voices'),
  voicePreview: (voiceId: string) => request<{url: string; cached: boolean; name?: string}>(`/api/voices/${voiceId}/preview`),
  voiceLibrary: (params: {search?: string; language?: string; gender?: string; age?: string; pageSize?: number} = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.language) query.set('language', params.language);
    if (params.gender) query.set('gender', params.gender);
    if (params.age) query.set('age', params.age);
    if (params.pageSize) query.set('pageSize', String(params.pageSize));
    return request<{hasMore: boolean; voices: LibraryVoice[]}>(`/api/voices/library?${query}`);
  }
};

export type LibraryVoice = {
  id: string;
  publicUserId: string | null;
  name: string;
  accent: string | null;
  gender: string | null;
  age: string | null;
  descriptive: string | null;
  useCase: string | null;
  category: string | null;
  language: string | null;
  free: boolean;
  previewUrl: string | null;
  library: boolean;
};

export function mediaUrl(pathOrUrl?: string) {
  if (!pathOrUrl) return '';
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;
  return `${API}${pathOrUrl}`;
}
