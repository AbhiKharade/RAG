import { useState } from 'react';
import { Search, FileText } from 'lucide-react';
import api from '../services/api';

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      // Re-use chat endpoint for semantic search mock or create a dedicated search endpoint
      // For this demo, let's just pretend we have a dedicated search response
      const res = await api.post('/chat', { query, session_id: 'search_only' });
      if (res.data.sources) {
        setResults(res.data.sources);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Semantic Search</h1>
        <p className="text-slate-500 mt-2">Search across all your documents by meaning, not just keywords.</p>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <form onSubmit={handleSearch} className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search concepts, topics, or exact phrases..."
            className="w-full pl-12 pr-4 py-4 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
          />
          <button
            type="submit"
            disabled={loading}
            className="absolute right-3 top-1/2 -translate-y-1/2 bg-slate-900 text-white px-4 py-2 rounded-lg font-medium hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>
      </div>

      {results.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-800 px-2">Search Results</h2>
          {results.map((res, idx) => (
            <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2 font-semibold text-lg text-blue-600">
                  <FileText size={20} />
                  {res.document}
                </div>
                <div className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">
                  Relevance: {(res.score * 100).toFixed(1)}%
                </div>
              </div>
              <p className="text-slate-500 text-sm mb-4">Page {res.page}</p>
              <div className="bg-slate-50 p-4 rounded-xl text-slate-700 font-serif leading-relaxed italic border-l-4 border-blue-400">
                "{res.chunk}"
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
