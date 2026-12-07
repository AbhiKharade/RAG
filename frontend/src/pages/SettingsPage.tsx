import { useState, useEffect } from 'react';
import { Save, Check } from 'lucide-react';
import { getSettings, updateSettings } from '../services/api';

const GEMINI_MODELS = [
  { value: 'gemini-flash-lite-latest', label: 'Gemini Flash-Lite Latest (Recommended & Fastest)' },
  { value: 'gemini-flash-latest', label: 'Gemini Flash Latest' },
  { value: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash' },
  { value: 'gemini-3-flash-preview', label: 'Gemini 3 Flash Preview' },
  { value: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro Preview' },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    llm_provider: 'Gemini',
    model_name: 'gemini-flash-lite-latest',
    embedding_model: 'sentence-transformers/all-MiniLM-L6-v2',
    retrieval_top_k: 5,
    similarity_threshold: 0.0,
    simple_language: false
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getSettings().then(data => {
      setSettings({
        ...data,
        llm_provider: 'Gemini',
        model_name: data.model_name && data.model_name.startsWith('gemini') ? data.model_name : 'gemini-flash-lite-latest',
      });
    }).catch(console.error);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await updateSettings(settings);
      setSettings(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  };

  const hasCustomModel = !GEMINI_MODELS.some(m => m.value === settings.model_name);

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Settings</h1>
        <p className="text-slate-500 mt-2">Configure your Google Gemini AI model and RAG pipeline.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-8">
        
        {/* LLM Config */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-800 border-b pb-2">AI Configuration</h2>
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">LLM Provider</label>
            <select 
              value="Gemini"
              onChange={e => setSettings({...settings, llm_provider: e.target.value})}
              className="w-full p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="Gemini">Google Gemini (Google AI Studio)</option>
            </select>
            <p className="text-xs text-slate-500">Powered online by Google AI Studio via <code className="px-1 py-0.5 bg-slate-100 rounded">GEMINI_API_KEY</code> in <code className="px-1 py-0.5 bg-slate-100 rounded">.env</code>.</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Gemini Model</label>
            <select 
              value={settings.model_name}
              onChange={e => setSettings({...settings, model_name: e.target.value})}
              className="w-full p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              {GEMINI_MODELS.map(model => (
                <option key={model.value} value={model.value}>{model.label}</option>
              ))}
              {hasCustomModel && (
                <option value={settings.model_name}>{settings.model_name}</option>
              )}
            </select>
          </div>
        </div>

        {/* Pipeline Config */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-800 border-b pb-2">Retrieval Pipeline</h2>
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Embedding Model</label>
            <input 
              type="text" 
              value={settings.embedding_model}
              disabled={true}
              onChange={e => setSettings({...settings, embedding_model: e.target.value})}
              className="w-full p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-500"
            />
            <p className="text-xs text-slate-500">Locked to match the local ChromaDB vector index.</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Top-K Chunks (1-10)</label>
              <input 
                type="number" 
                min="1" max="10"
                value={settings.retrieval_top_k}
                onChange={e => setSettings({...settings, retrieval_top_k: Number(e.target.value)})}
                className="w-full p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Similarity Threshold (0.0-1.0)</label>
              <input 
                type="number" 
                step="0.01" min="0" max="1"
                value={settings.similarity_threshold}
                onChange={e => setSettings({...settings, similarity_threshold: Number(e.target.value)})}
                className="w-full p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* UX Modes */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-800 border-b pb-2">Experience</h2>
          
          <label className="flex items-center gap-3 p-4 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
            <input 
              type="checkbox" 
              checked={settings.simple_language}
              onChange={e => setSettings({...settings, simple_language: e.target.checked})}
              className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <div>
              <p className="font-medium text-slate-800">Explain in Simple Language</p>
              <p className="text-sm text-slate-500">Forces the AI to convert technical jargon into beginner-friendly terms (Explain Like I'm 5).</p>
            </div>
          </label>
        </div>

        <button 
          type="submit"
          className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
        >
          {saved ? <><Check size={20} /> Saved Successfully</> : <><Save size={20}/> Save Settings</>}
        </button>
      </form>
    </div>
  );
}
