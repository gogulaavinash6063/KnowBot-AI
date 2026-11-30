export const FALLBACK = "I couldn't find the requested information in the provided website or documentation. Please provide additional documentation or check the official source."

export const mockKBs = [
  { id: 1, name: 'Product Documentation', description: 'Public docs and API reference for the core platform.', created: '2026-10-12', status: 'ready' },
  { id: 2, name: 'HR Policies', description: 'Employee handbook, leave and onboarding policies.', created: '2026-10-28', status: 'ready' },
  { id: 3, name: 'Payments API', description: 'Gateway integration guides and webhooks.', created: '2026-11-18', status: 'indexing' },
]

export const mockSources = [
  { id: 1, type: 'website', name: 'Acme Docs', url: 'https://docs.acme.io', kbId: 1, status: 'indexed', progress: 100, date: '2026-11-27' },
  { id: 2, type: 'website', name: 'Acme API Reference', url: 'https://docs.acme.io/api', kbId: 1, status: 'indexed', progress: 100, date: '2026-11-26' },
  { id: 3, type: 'website', name: 'Payments Guide', url: 'https://pay.example.com/guide', kbId: 3, status: 'indexing', progress: 62, date: '2026-11-29' },
  { id: 4, type: 'document', name: 'employee-handbook.pdf', size: 2400000, kbId: 2, status: 'indexed', progress: 100, date: '2026-11-24' },
  { id: 5, type: 'document', name: 'leave-policy.docx', size: 310000, kbId: 2, status: 'indexed', progress: 100, date: '2026-11-22' },
  { id: 6, type: 'document', name: 'webhooks-notes.md', size: 18000, kbId: 3, status: 'failed', progress: 0, date: '2026-11-21' },
]

export const mockActivity = [
  { id: 1, text: 'Indexed Acme Docs (148 pages)', time: '2 hours ago', icon: 'globe' },
  { id: 2, text: 'Asked "What is the authentication process?"', time: '3 hours ago', icon: 'chat' },
  { id: 3, text: 'Uploaded employee-handbook.pdf', time: 'Yesterday', icon: 'file' },
  { id: 4, text: 'Created knowledge base Payments API', time: '12 days ago', icon: 'db' },
]

const s = (title, url, snippet, page) => ({ title, url, snippet, page })

export const mockConvs = [
  { id: 1, title: 'Authentication process', kbId: 1, updated: '2026-11-29', messages: [
    { id: 1, role: 'user', content: 'What is the authentication process?' },
    { id: 2, role: 'ai', status: 'ANSWERED', content: 'The API uses bearer tokens. Create an API key in the dashboard, exchange it at POST /v1/auth/token for a short-lived access token, then send it in the Authorization header. Access tokens expire after 60 minutes and can be renewed with a refresh token.',
      sources: [s('Authentication – Acme Docs', 'https://docs.acme.io/auth', 'Exchange your API key at POST /v1/auth/token to receive an access token valid for 60 minutes.'), s('Token refresh – Acme API Reference', 'https://docs.acme.io/api/refresh', 'Send the refresh token to /v1/auth/refresh before the access token expires.')] }] },
  { id: 2, title: 'Ruby support', kbId: 1, updated: '2026-11-28', messages: [
    { id: 1, role: 'user', content: 'Does this platform support Ruby?' },
    { id: 2, role: 'ai', status: 'NOT_FOUND', content: "I couldn't find information about Ruby support in the provided website or documentation. Please provide additional documentation or check the official source.", sources: [] }] },
  { id: 3, title: 'Annual leave entitlement', kbId: 2, updated: '2026-11-25', messages: [
    { id: 1, role: 'user', content: 'How many days of annual leave do I get and can I carry them over?' },
    { id: 2, role: 'ai', status: 'PARTIALLY_ANSWERED', content: 'Full-time employees receive 24 days of annual leave per year. The handbook does not document whether unused days can be carried over to the next year.',
      sources: [s('employee-handbook.pdf', '', 'Full-time employees are entitled to 24 days of paid annual leave per calendar year.', 14)] }] },
]

export const sampleReplies = {
  answered: { status: 'ANSWERED', content: 'Based on the indexed documentation, the backend is written in Python (FastAPI) and exposes a REST API. Official SDKs are available for JavaScript and Python.',
    sources: [s('Overview – Acme Docs', 'https://docs.acme.io/overview', 'The platform backend is written in Python using FastAPI and exposes a REST API.'), s('SDKs – Acme Docs', 'https://docs.acme.io/sdks', 'Official SDKs are available for JavaScript and Python.')] },
  partial: { status: 'PARTIALLY_ANSWERED', content: 'The documentation states that failed webhooks are retried up to 5 times. It does not specify the retry interval.',
    sources: [s('Webhooks – Payments Guide', 'https://pay.example.com/guide/webhooks', 'Failed webhook deliveries are retried up to 5 times.')] },
  notFound: { status: 'NOT_FOUND', content: FALLBACK, sources: [] },
}
