import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const loginUser = async (credentials: any) => {
  const response = await api.post('/auth/login', credentials);
  return response.data;
};

export const registerUser = async (userData: any) => {
  const response = await api.post('/auth/register', userData);
  return response.data;
};

export const resetPassword = async (email: string) => {
  const response = await api.post('/auth/forgot-password', { email });
  return response.data;
};

export const getDocuments = async () => {
  const response = await api.get('/documents');
  return response.data;
};

export const uploadDocument = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/documents/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const deleteDocument = async (id: string) => {
  const response = await api.delete(`/documents/${id}`);
  return response.data;
};

export const sendChatMessage = async (query: string, sessionId: string = 'default') => {
  const response = await api.post('/chat', { query, session_id: sessionId });
  return response.data;
};

export const sendChatMessageStream = async (
  query: string, 
  sessionId: string = 'default',
  onMessage: (data: any) => void
) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${api.defaults.baseURL}/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({ query, session_id: sessionId })
  });

  if (!response.ok) {
    let errorDetail = `Request failed (${response.status})`;
    try {
      const errBody = await response.json();
      if (errBody?.detail) errorDetail = errBody.detail;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(errorDetail);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error('No reader available');
  
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    
    for (const line of lines) {
      if (line.trim()) {
        try {
          const data = JSON.parse(line);
          onMessage(data);
        } catch (e) {
          console.error('Error parsing JSON from stream', e);
        }
      }
    }
  }
};

export const getChatHistory = async (sessionId: string = 'default') => {
  const response = await api.get(`/chat/history?session_id=${sessionId}`);
  return response.data;
};

export const getChatSessions = async () => {
  const response = await api.get('/chat/sessions');
  return response.data;
};

export const deleteChatSession = async (sessionId: string) => {
  const response = await api.delete(`/chat/sessions/${sessionId}`);
  return response.data;
};

export const getAnalytics = async () => {
  const response = await api.get('/analytics');
  return response.data;
};

export const getSettings = async () => {
  const response = await api.get('/settings');
  return response.data;
};

export const updateSettings = async (settingsData: any) => {
  const response = await api.put('/settings', settingsData);
  return response.data;
};

export default api;
