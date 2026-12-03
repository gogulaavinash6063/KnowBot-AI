// Axios service layer. Base URL comes from VITE_API_URL (default http://localhost:8000/api).
import axios from 'axios'

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api', timeout: 60000 })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('knowbot_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
api.interceptors.response.use((r) => r, (err) => {
  if (err.response?.status === 401) localStorage.removeItem('knowbot_token')
  return Promise.reject(err)
})

export const authApi = {
  register: (d) => api.post('/auth/register', d),
  login: (d) => api.post('/auth/login', d),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  updateMe: (d) => api.patch('/auth/me', d),
}
export const kbApi = {
  list: () => api.get('/knowledge-bases'),
  create: (d) => api.post('/knowledge-bases', d),
  get: (id) => api.get(`/knowledge-bases/${id}`),
  update: (id, d) => api.patch(`/knowledge-bases/${id}`, d),
  remove: (id) => api.delete(`/knowledge-bases/${id}`),
}
export const sourceApi = {
  list: () => api.get('/sources'),
  addWebsite: (d) => api.post('/sources/website', d),
  upload: (form, onUploadProgress) => api.post('/sources/upload', form, { onUploadProgress }),
  remove: (id) => api.delete(`/sources/${id}`),
  reindex: (id) => api.post(`/sources/${id}/reindex`),
}
export const chatApi = {
  ask: (d) => api.post('/chat/ask', d),
  history: () => api.get('/chat/history'),
  get: (id) => api.get(`/chat/${id}`),
  remove: (id) => api.delete(`/chat/${id}`),
  feedback: (d) => api.post('/chat/feedback', d),
  contactRequest: (d) => api.post('/chat/contact-request', d),
}
export default api
