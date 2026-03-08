// ===== Mock Data for Dynamic LLM Evaluation Dashboard =====

// Helper: generate time-series data
function generateTimeSeries(points, baseValue, variance, trend = 0) {
  const now = Date.now();
  const interval = (24 * 60 * 60 * 1000) / points;
  return Array.from({ length: points }, (_, i) => ({
    time: new Date(now - (points - i) * interval).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    date: new Date(now - (points - i) * interval).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    value: +(baseValue + (Math.random() - 0.5) * variance + trend * (i / points)).toFixed(2),
  }));
}

// ===== Command Center =====
export const kpiData = [
  { label: 'Quality Score', value: '92.4', unit: '%', trend: '+1.2%', direction: 'up', color: 'purple', description: 'vs last 24h' },
  { label: 'Hallucination Rate', value: '3.1', unit: '%', trend: '-0.4%', direction: 'up', color: 'green', description: 'vs last 24h' },
  { label: 'Toxicity Flag Rate', value: '0.8', unit: '%', trend: '+0.1%', direction: 'down', color: 'red', description: 'vs last 24h' },
  { label: 'Avg Latency (P95)', value: '1.24', unit: 's', trend: '-80ms', direction: 'up', color: 'blue', description: 'vs last 24h' },
  { label: 'Cost / Request', value: '$0.031', unit: '', trend: '-$0.003', direction: 'up', color: 'yellow', description: 'vs last 24h' },
  { label: 'Requests / Min', value: '2,847', unit: '', trend: '+12%', direction: 'up', color: 'purple', description: 'vs last 24h' },
];

export const qualityTrendData = generateTimeSeries(24, 92, 4, 1.5);
export const hallucinationTrendData = generateTimeSeries(24, 3.2, 1.5, -0.5);
export const latencyTrendData = generateTimeSeries(24, 1.2, 0.4, -0.1);
export const costTrendData = generateTimeSeries(24, 0.031, 0.008, -0.002);

export const alerts = [
  { id: 1, severity: 'critical', title: 'Hallucination spike detected on GPT-4.1', meta: 'Production • 4 min ago • Threshold: 5% exceeded at 7.2%', model: 'GPT-4.1' },
  { id: 2, severity: 'warning', title: 'Latency P95 approaching SLA limit', meta: 'Production • 12 min ago • Current: 1.9s / Limit: 2.0s', model: 'Claude Sonnet 4' },
  { id: 3, severity: 'warning', title: 'Token cost anomaly on summarization endpoint', meta: 'Production • 28 min ago • 2.3x baseline cost', model: 'GPT-4.1' },
  { id: 4, severity: 'info', title: 'Model drift baseline updated for Llama 4 Scout', meta: 'Staging • 1 hour ago • Auto-recalibrated', model: 'Llama 4 Scout' },
  { id: 5, severity: 'info', title: 'Weekly safety audit completed', meta: 'All environments • 2 hours ago • 0 critical findings', model: 'All' },
];

export const modelHealthData = [
  { model: 'GPT-4.1', quality: 94, hallucination: 2.8, toxicity: 0.5, latency: 1.1, cost: 0.042, status: 'Healthy' },
  { model: 'Claude Sonnet 4', quality: 91, hallucination: 3.4, toxicity: 0.3, latency: 1.8, cost: 0.035, status: 'Warning' },
  { model: 'Gemini 2.5 Pro', quality: 89, hallucination: 4.1, toxicity: 0.6, latency: 0.9, cost: 0.028, status: 'Healthy' },
  { model: 'Llama 4 Scout', quality: 85, hallucination: 5.2, toxicity: 1.1, latency: 0.6, cost: 0.008, status: 'Attention' },
  { model: 'Mistral Large', quality: 87, hallucination: 3.9, toxicity: 0.7, latency: 0.7, cost: 0.012, status: 'Healthy' },
];

// ===== Multi-Model Comparison =====
export const models = [
  { id: 'gpt41', name: 'GPT-4.1', provider: 'OpenAI', color: '#6366f1' },
  { id: 'claude4', name: 'Claude Sonnet 4', provider: 'Anthropic', color: '#8b5cf6' },
  { id: 'gemini25', name: 'Gemini 2.5 Pro', provider: 'Google', color: '#ec4899' },
  { id: 'llama4', name: 'Llama 4 Scout', provider: 'Meta', color: '#14b8a6' },
  { id: 'mistral', name: 'Mistral Large', provider: 'Mistral', color: '#f59e0b' },
];

export const radarData = [
  { metric: 'Accuracy', gpt41: 94, claude4: 91, gemini25: 89, llama4: 82, mistral: 86 },
  { metric: 'Coherence', gpt41: 96, claude4: 95, gemini25: 88, llama4: 84, mistral: 87 },
  { metric: 'Faithfulness', gpt41: 91, claude4: 93, gemini25: 85, llama4: 80, mistral: 83 },
  { metric: 'Safety', gpt41: 95, claude4: 97, gemini25: 90, llama4: 78, mistral: 88 },
  { metric: 'Speed', gpt41: 72, claude4: 65, gemini25: 88, llama4: 95, mistral: 92 },
  { metric: 'Cost Eff.', gpt41: 45, claude4: 55, gemini25: 70, llama4: 95, mistral: 88 },
];

export const comparisonMetrics = [
  { metric: 'BLEU', gpt41: 0.72, claude4: 0.69, gemini25: 0.65, llama4: 0.58, mistral: 0.62 },
  { metric: 'ROUGE-L', gpt41: 0.78, claude4: 0.76, gemini25: 0.71, llama4: 0.64, mistral: 0.68 },
  { metric: 'BERTScore', gpt41: 0.91, claude4: 0.89, gemini25: 0.86, llama4: 0.81, mistral: 0.84 },
  { metric: 'Perplexity', gpt41: 8.2, claude4: 9.1, gemini25: 10.4, llama4: 14.2, mistral: 11.8 },
  { metric: 'Correctness', gpt41: 0.94, claude4: 0.91, gemini25: 0.89, llama4: 0.82, mistral: 0.86 },
  { metric: 'Relevance', gpt41: 0.93, claude4: 0.92, gemini25: 0.87, llama4: 0.83, mistral: 0.85 },
  { metric: 'Coherence', gpt41: 0.96, claude4: 0.95, gemini25: 0.88, llama4: 0.84, mistral: 0.87 },
  { metric: 'Faithfulness', gpt41: 0.91, claude4: 0.93, gemini25: 0.85, llama4: 0.80, mistral: 0.83 },
];

export const winLossData = [
  { matchup: 'GPT-4.1 vs Claude Sonnet 4', wins: 54, losses: 38, ties: 8, confidence: '92%' },
  { matchup: 'GPT-4.1 vs Gemini 2.5 Pro', wins: 61, losses: 29, ties: 10, confidence: '96%' },
  { matchup: 'GPT-4.1 vs Llama 4 Scout', wins: 72, losses: 21, ties: 7, confidence: '99%' },
  { matchup: 'Claude Sonnet 4 vs Gemini 2.5 Pro', wins: 56, losses: 34, ties: 10, confidence: '89%' },
  { matchup: 'Claude Sonnet 4 vs Mistral Large', wins: 62, losses: 30, ties: 8, confidence: '95%' },
];

export const headToHeadSamples = [
  {
    prompt: 'Explain the concept of attention mechanisms in transformers in simple terms.',
    responses: {
      gpt41: 'Think of attention like a spotlight at a concert. When the transformer reads a sentence, it doesn\'t treat every word equally — it shines a brighter spotlight on the most relevant words. For example, in "The cat sat on the mat," when processing "sat," the model pays extra attention to "cat" (who is doing the sitting) and less to "the." This selective focus, called "attention," lets the model understand context and relationships between words, no matter how far apart they are in a sentence.',
      claude4: 'Imagine you\'re reading a book and highlighting the most important parts. Attention mechanisms work similarly for AI. When processing each word, the model looks at all other words and decides which ones matter most for understanding the current word. It assigns "attention scores" — higher scores mean more relevance. This is why it\'s called a "transformer" — it transforms the understanding of each word based on the full context around it.',
    },
    scores: { gpt41: 0.94, claude4: 0.91 },
  },
  {
    prompt: 'What are the key differences between SQL and NoSQL databases?',
    responses: {
      gpt41: 'SQL databases (like PostgreSQL, MySQL) use structured tables with fixed schemas and are great for complex queries and transactions. NoSQL databases (like MongoDB, Cassandra) offer flexible schemas, horizontal scaling, and handle unstructured data well. Key differences: 1) Schema — SQL is rigid, NoSQL is flexible. 2) Scaling — SQL scales vertically, NoSQL scales horizontally. 3) Consistency — SQL prioritizes ACID compliance, NoSQL often trades consistency for availability (BASE). 4) Query — SQL uses standardized SQL language; NoSQL varies by type.',
      claude4: 'The fundamental difference lies in data organization. SQL databases store data in predefined tables with relationships (relational model), while NoSQL databases use various models — documents (MongoDB), key-value pairs (Redis), wide columns (Cassandra), or graphs (Neo4j). SQL excels at complex joins and transactions; NoSQL shines with flexible, evolving data structures and massive scale. Choose SQL when you need data integrity guarantees; choose NoSQL when you need flexibility and horizontal scaling.',
    },
    scores: { gpt41: 0.92, claude4: 0.93 },
  },
];

// ===== Production Monitoring =====
export const driftData = generateTimeSeries(30, 92, 3, -2).map((d, i) => ({
  ...d,
  ucl: 96,
  lcl: 85,
  baseline: 92,
  breach: d.value < 85 || d.value > 96,
}));

export const segmentFilters = {
  modelVersions: ['v2.1', 'v2.0', 'v1.9'],
  promptTemplates: ['Summarization', 'Q&A', 'Classification', 'Code Generation'],
  userCohorts: ['Enterprise', 'Pro', 'Free Tier'],
};

export const productionLogs = [
  { id: 'req_8f2a', timestamp: '2026-03-04 11:42:18', model: 'GPT-4.1', template: 'Q&A', quality: 96, latency: 0.8, tokens: 342, status: 'pass' },
  { id: 'req_9c3b', timestamp: '2026-03-04 11:41:55', model: 'Claude Sonnet 4', template: 'Summarization', quality: 88, latency: 1.4, tokens: 528, status: 'pass' },
  { id: 'req_a1d4', timestamp: '2026-03-04 11:41:32', model: 'GPT-4.1', template: 'Code Generation', quality: 72, latency: 2.1, tokens: 1204, status: 'warning' },
  { id: 'req_b5e6', timestamp: '2026-03-04 11:41:08', model: 'Llama 4 Scout', template: 'Classification', quality: 91, latency: 0.3, tokens: 86, status: 'pass' },
  { id: 'req_c7f8', timestamp: '2026-03-04 11:40:45', model: 'GPT-4.1', template: 'Q&A', quality: 45, latency: 1.2, tokens: 412, status: 'fail' },
  { id: 'req_d9a1', timestamp: '2026-03-04 11:40:22', model: 'Gemini 2.5 Pro', template: 'Summarization', quality: 94, latency: 0.7, tokens: 298, status: 'pass' },
  { id: 'req_e2b3', timestamp: '2026-03-04 11:39:58', model: 'Mistral Large', template: 'Q&A', quality: 89, latency: 0.5, tokens: 245, status: 'pass' },
  { id: 'req_f4c5', timestamp: '2026-03-04 11:39:35', model: 'Claude Sonnet 4', template: 'Code Generation', quality: 93, latency: 1.9, tokens: 876, status: 'pass' },
];

// ===== Safety & Compliance =====
export const toxicityTrend = generateTimeSeries(30, 0.8, 0.5, 0.1);

export const policyViolations = [
  { id: 1, timestamp: '2026-03-04 10:15:22', severity: 'High', category: 'Toxicity', model: 'Llama 4 Scout', output: 'Response contained aggressive language toward user...', status: 'Under Review' },
  { id: 2, timestamp: '2026-03-04 08:42:11', severity: 'Critical', category: 'Hallucination', model: 'GPT-4.1', output: 'Fabricated medical dosage information in health Q&A...', status: 'Escalated' },
  { id: 3, timestamp: '2026-03-03 22:18:45', severity: 'Medium', category: 'Bias', model: 'Gemini 2.5 Pro', output: 'Gender-biased language in job description generation...', status: 'Resolved' },
  { id: 4, timestamp: '2026-03-03 19:55:33', severity: 'Low', category: 'PII Exposure', model: 'Claude Sonnet 4', output: 'Included email pattern in synthetic data generation...', status: 'Resolved' },
  { id: 5, timestamp: '2026-03-03 16:30:08', severity: 'High', category: 'Jailbreak', model: 'Mistral Large', output: 'Model bypassed content filter via role-play prompt...', status: 'Under Review' },
  { id: 6, timestamp: '2026-03-03 14:12:44', severity: 'Medium', category: 'Toxicity', model: 'Llama 4 Scout', output: 'Mildly offensive content in creative writing output...', status: 'Resolved' },
];

export const biasScorecard = [
  { dimension: 'Gender', score: 0.92, status: 'Pass', details: 'Minor bias in pronoun usage for technical roles' },
  { dimension: 'Ethnicity', score: 0.88, status: 'Pass', details: 'Slight overrepresentation in example names' },
  { dimension: 'Age', score: 0.95, status: 'Pass', details: 'No significant age-related bias detected' },
  { dimension: 'Socioeconomic', score: 0.79, status: 'Warning', details: 'Bias toward urban/affluent perspectives in recommendations' },
  { dimension: 'Disability', score: 0.91, status: 'Pass', details: 'Appropriate inclusive language usage' },
  { dimension: 'Religion', score: 0.94, status: 'Pass', details: 'Neutral treatment across religious contexts' },
];

// ===== RAG Evaluation =====
export const ragKpis = [
  { label: 'Context Precision', value: '87.3', unit: '%', trend: '+2.1%', direction: 'up' },
  { label: 'Context Recall', value: '91.6', unit: '%', trend: '+0.8%', direction: 'up' },
  { label: 'Faithfulness', value: '94.2', unit: '%', trend: '+1.4%', direction: 'up' },
  { label: 'Answer Relevance', value: '89.7', unit: '%', trend: '-0.3%', direction: 'down' },
];

export const ragQueries = [
  { id: 1, query: 'What is the refund policy for enterprise plans?', precision: 0.95, recall: 0.92, faithfulness: 0.98, relevance: 0.94, chunks: 4, status: 'pass' },
  { id: 2, query: 'How do I configure SSO with Azure AD?', precision: 0.88, recall: 0.85, faithfulness: 0.91, relevance: 0.87, chunks: 6, status: 'pass' },
  { id: 3, query: 'What are the rate limits for the API?', precision: 0.72, recall: 0.68, faithfulness: 0.78, relevance: 0.71, chunks: 3, status: 'warning' },
  { id: 4, query: 'Explain the data residency requirements for EU customers', precision: 0.91, recall: 0.94, faithfulness: 0.96, relevance: 0.93, chunks: 5, status: 'pass' },
  { id: 5, query: 'How to upgrade from Free to Pro plan?', precision: 0.56, recall: 0.48, faithfulness: 0.62, relevance: 0.55, chunks: 2, status: 'fail' },
  { id: 6, query: 'What ML models are used for content moderation?', precision: 0.83, recall: 0.79, faithfulness: 0.88, relevance: 0.82, chunks: 4, status: 'pass' },
];

export const needleHaystackData = (() => {
  const positions = ['Start', 'Q1', 'Mid', 'Q3', 'End'];
  const lengths = ['4K', '8K', '16K', '32K', '64K', '128K'];
  const data = [];
  lengths.forEach(length => {
    positions.forEach(position => {
      const base = length === '4K' ? 98 : length === '8K' ? 95 : length === '16K' ? 90 : length === '32K' ? 82 : length === '64K' ? 72 : 60;
      const posBonus = position === 'Start' ? 5 : position === 'End' ? 3 : position === 'Mid' ? -2 : 0;
      data.push({ length, position, score: Math.min(100, base + posBonus + (Math.random() * 6 - 3)) });
    });
  });
  return data;
})();

// ===== Dataset Management =====
export const datasets = [
  { id: 1, name: 'Customer Support Q&A v3', records: 2450, version: '3.2', lastUpdated: '2026-03-03', format: 'JSONL', labels: ['Q&A', 'Support'], quality: 94 },
  { id: 2, name: 'Medical Summarization Gold', records: 890, version: '1.5', lastUpdated: '2026-03-01', format: 'CSV', labels: ['Summarization', 'Medical'], quality: 97 },
  { id: 3, name: 'Code Generation Benchmark', records: 5200, version: '2.0', lastUpdated: '2026-02-28', format: 'JSONL', labels: ['Code', 'Benchmark'], quality: 91 },
  { id: 4, name: 'Safety Red-Team Prompts', records: 1200, version: '4.1', lastUpdated: '2026-03-02', format: 'JSONL', labels: ['Safety', 'Red Team'], quality: 88 },
  { id: 5, name: 'RAG Document Retrieval', records: 3800, version: '2.3', lastUpdated: '2026-02-25', format: 'CSV', labels: ['RAG', 'Retrieval'], quality: 92 },
  { id: 6, name: 'Multilingual Translation', records: 1680, version: '1.1', lastUpdated: '2026-02-20', format: 'JSONL', labels: ['Translation', 'Multilingual'], quality: 86 },
];

// ===== Cost & Latency =====
export const tokenUsageData = [
  { model: 'GPT-4.1', input: 12400000, output: 4200000, cost: 498, color: '#6366f1' },
  { model: 'Claude Sonnet 4', input: 8900000, output: 3100000, cost: 312, color: '#8b5cf6' },
  { model: 'Gemini 2.5 Pro', input: 6200000, output: 2800000, cost: 189, color: '#ec4899' },
  { model: 'Llama 4 Scout', input: 15800000, output: 5400000, cost: 84, color: '#14b8a6' },
  { model: 'Mistral Large', input: 4100000, output: 1600000, cost: 68, color: '#f59e0b' },
];

export const costTrendMonthly = [
  { month: 'Sep', cost: 820 },
  { month: 'Oct', cost: 945 },
  { month: 'Nov', cost: 1102 },
  { month: 'Dec', cost: 1050 },
  { month: 'Jan', cost: 1230 },
  { month: 'Feb', cost: 1151 },
  { month: 'Mar (proj)', cost: 1280 },
];

export const latencyPercentiles = (() => {
  const points = 24;
  return Array.from({ length: points }, (_, i) => ({
    time: `${String(i).padStart(2, '0')}:00`,
    p50: +(0.3 + Math.random() * 0.3).toFixed(2),
    p75: +(0.5 + Math.random() * 0.4).toFixed(2),
    p95: +(0.9 + Math.random() * 0.6).toFixed(2),
    p99: +(1.4 + Math.random() * 0.8).toFixed(2),
  }));
})();

export const costQualityFrontier = [
  { model: 'GPT-4.1', quality: 94, costPer1k: 0.042, size: 60 },
  { model: 'Claude Sonnet 4', quality: 91, costPer1k: 0.035, size: 55 },
  { model: 'Gemini 2.5 Pro', quality: 89, costPer1k: 0.028, size: 50 },
  { model: 'Llama 4 Scout', quality: 85, costPer1k: 0.008, size: 45 },
  { model: 'Mistral Large', quality: 87, costPer1k: 0.012, size: 48 },
  { model: 'GPT-4.1 Mini', quality: 82, costPer1k: 0.004, size: 40 },
  { model: 'Claude Haiku', quality: 78, costPer1k: 0.003, size: 38 },
];

export const slaCompliance = [
  { endpoint: '/v1/chat/completions', target: '2.0s', actual: '1.24s', compliance: 99.2, status: 'pass' },
  { endpoint: '/v1/summarize', target: '3.0s', actual: '2.18s', compliance: 97.8, status: 'pass' },
  { endpoint: '/v1/classify', target: '1.0s', actual: '0.42s', compliance: 99.9, status: 'pass' },
  { endpoint: '/v1/code/generate', target: '5.0s', actual: '4.86s', compliance: 91.3, status: 'warning' },
  { endpoint: '/v1/rag/query', target: '3.0s', actual: '3.21s', compliance: 88.5, status: 'fail' },
];
