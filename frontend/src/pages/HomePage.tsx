import { Link } from 'react-router-dom';
import { FileText, Search, MessageSquare, Globe, Shield, Zap, ArrowRight } from 'lucide-react';

export default function HomePage() {
  const features = [
    { icon: FileText, title: 'Document Understanding', desc: 'Extracts and understands content from PDFs, DOCX, CSVs, and more.' },
    { icon: Search, title: 'Semantic Search', desc: 'Find exact concepts even if keywords don\'t perfectly match.' },
    { icon: MessageSquare, title: 'AI Answers', desc: 'Get clear, easy-to-understand answers synthesized from your docs.' },
    { icon: Globe, title: 'Online Fallback', desc: 'Intelligently searches online if the answer isn\'t in your local files.' },
    { icon: Shield, title: 'Local Knowledge', desc: 'Prioritizes your uploaded data, keeping sources fully traceable.' },
    { icon: Zap, title: 'Fast Retrieval', desc: 'Powered by ChromaDB for lightning-fast vector similarity search.' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-blue-500/30">
      {/* Navbar */}
      <nav className="container mx-auto px-6 py-6 flex justify-between items-center border-b border-white/10">
        <div className="flex items-center gap-3 font-bold text-2xl tracking-tight">
          <div className="bg-blue-600 p-2 rounded-xl text-white">
            <MessageSquare size={24} />
          </div>
          RAG Knowledge Assistant
        </div>
        <div className="flex gap-4">
          <Link to="/auth" className="px-6 py-2.5 rounded-full font-medium hover:bg-white/5 transition-colors">
            Sign In
          </Link>
          <Link to="/dashboard" className="px-6 py-2.5 rounded-full font-medium hover:bg-white/5 transition-colors">
            Dashboard
          </Link>
          <Link to="/documents" className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 rounded-full font-medium transition-all shadow-[0_0_20px_rgba(37,99,235,0.4)]">
            Upload Document
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="container mx-auto px-6 pt-24 pb-16 text-center">
        <div className="inline-block mb-4 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 font-medium text-sm">
          Production-Ready AI Pipeline 🚀
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 leading-tight">
          Ask Questions. <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-violet-500">
            Get Answers From Your Documents.
          </span>
        </h1>
        <p className="text-xl text-slate-400 max-w-2xl mx-auto mb-12 leading-relaxed">
          The intelligent Retrieval-Augmented Generation system. Upload your private files and let AI find exactly what you need, with transparent source citations and online fallback.
        </p>
        
        <div className="flex justify-center gap-6">
          <Link to="/documents" className="flex items-center gap-2 px-8 py-4 bg-white text-slate-950 hover:bg-slate-200 rounded-full font-bold text-lg transition-all">
            Upload Document <ArrowRight size={20} />
          </Link>
          <Link to="/ask" className="flex items-center gap-2 px-8 py-4 bg-slate-800 hover:bg-slate-700 rounded-full font-bold text-lg transition-all border border-slate-700">
            Start Asking <MessageSquare size={20} />
          </Link>
        </div>
      </main>

      {/* Diagram Section */}
      <section className="py-20 border-y border-white/5 bg-slate-900/50">
        <div className="container mx-auto px-6">
          <h2 className="text-2xl font-bold text-center mb-12">How It Works</h2>
          <div className="flex flex-wrap justify-center items-center gap-4 text-sm font-medium text-slate-300">
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">Upload Document</div>
            <ArrowRight className="text-slate-600" />
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">Text Extraction</div>
            <ArrowRight className="text-slate-600" />
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">Chunking</div>
            <ArrowRight className="text-slate-600" />
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 text-blue-400">Embeddings</div>
            <ArrowRight className="text-slate-600" />
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 border-b-4 border-b-blue-600">Vector Database</div>
            <ArrowRight className="text-slate-600" />
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">Retrieval</div>
            <ArrowRight className="text-slate-600" />
            <div className="bg-blue-600 text-white p-4 rounded-xl shadow-lg shadow-blue-900/50">AI Answer</div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="container mx-auto px-6 py-24">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, idx) => (
            <div key={idx} className="p-8 rounded-3xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors group">
              <div className="bg-slate-800 w-14 h-14 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-blue-900/30 group-hover:text-blue-400 transition-colors">
                <feature.icon size={28} />
              </div>
              <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
              <p className="text-slate-400 leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
