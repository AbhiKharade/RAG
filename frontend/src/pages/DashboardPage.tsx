import { useEffect, useState } from 'react';
import { getDocuments, getAnalytics } from '../services/api';
import { FileText, Database, MessageSquare, CheckCircle, Trash2 } from 'lucide-react';

export default function DashboardPage() {
  const [stats, setStats] = useState({ docs: 0, chunks: 0, questions: 0, local: 0, online: 0 });
  const [recentDocs, setRecentDocs] = useState([]);

  useEffect(() => {
    getDocuments().then(data => {
      setRecentDocs(data.slice(0, 5));
    }).catch(console.error);

    getAnalytics().then(data => {
      setStats(data);
    }).catch(console.error);
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-2">Overview of your knowledge base and system performance.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <StatCard icon={FileText} label="Total Documents" value={stats.docs} />
        <StatCard icon={Database} label="Total Chunks" value={stats.chunks} />
        <StatCard icon={MessageSquare} label="Questions Asked" value={stats.questions} />
        <StatCard icon={CheckCircle} label="Local Answers" value={stats.local} color="text-green-600" />
        <StatCard icon={GlobeIcon} label="Online Answers" value={stats.online} color="text-blue-600" />
      </div>

      {/* Recent Documents */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <h2 className="text-xl font-bold mb-6">Recent Documents</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-3 font-medium">File Name</th>
                <th className="py-3 font-medium">Type</th>
                <th className="py-3 font-medium">Upload Date</th>
                <th className="py-3 font-medium">Chunks</th>
                <th className="py-3 font-medium">Status</th>
                <th className="py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {recentDocs.map((doc: any) => (
                <tr key={doc.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                  <td className="py-4 font-medium flex items-center gap-2">
                    <FileText size={18} className="text-blue-500" />
                    {doc.file_name}
                  </td>
                  <td className="py-4 text-slate-500 text-sm">{doc.file_type.split('/').pop()}</td>
                  <td className="py-4 text-slate-500 text-sm">{new Date(doc.upload_date).toLocaleDateString()}</td>
                  <td className="py-4 font-medium">{doc.num_chunks}</td>
                  <td className="py-4">
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                      {doc.processing_status}
                    </span>
                  </td>
                  <td className="py-4">
                    <button 
                      onClick={async () => {
                        if (confirm("Are you sure you want to delete this document?")) {
                          await import('../services/api').then(m => m.deleteDocument(doc.id));
                          getDocuments().then(data => setRecentDocs(data.slice(0, 5)));
                        }
                      }}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
              {recentDocs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">No documents uploaded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function GlobeIcon(props: any) {
  return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><path d="M2 12h20"/></svg>
}

function StatCard({ icon: Icon, label, value, color = "text-blue-600" }: any) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
      <div className="flex justify-between items-start mb-4">
        <p className="text-slate-500 font-medium text-sm">{label}</p>
        <div className={`p-2 bg-slate-50 rounded-lg ${color}`}>
          <Icon size={20} />
        </div>
      </div>
      <h3 className="text-3xl font-bold">{value}</h3>
    </div>
  );
}
