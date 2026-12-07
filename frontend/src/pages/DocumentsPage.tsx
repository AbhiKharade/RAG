import { useState, useCallback } from 'react';
import { uploadDocument, getDocuments, deleteDocument } from '../services/api';
import { Upload, File, FileText, Trash2, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

export default function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const fetchDocs = () => {
    getDocuments().then(setDocuments).catch(console.error);
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    setProgressStep(1); // Uploading
    try {
      setTimeout(() => setProgressStep(2), 1000); // Extracting
      setTimeout(() => setProgressStep(3), 2000); // Chunking
      setTimeout(() => setProgressStep(4), 3000); // Embedding
      
      await uploadDocument(file);
      
      setProgressStep(5); // Complete
      setTimeout(() => {
        setUploading(false);
        setProgressStep(0);
        fetchDocs();
      }, 1500);
    } catch (error) {
      console.error(error);
      setUploading(false);
      setProgressStep(0);
      alert("Failed to upload document.");
    }
  };

  const onDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleUpload(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleUpload(e.target.files[0]);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this document?")) {
      await deleteDocument(id);
      fetchDocs();
    }
  };

  const steps = [
    "Ready",
    "Uploading file...",
    "Extracting text...",
    "Creating chunks...",
    "Generating embeddings...",
    "Completed ✓"
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Documents</h1>
        <p className="text-slate-500 mt-2">Upload and manage your knowledge base files.</p>
      </div>

      {/* Upload Area */}
      <div 
        className={cn(
          "relative border-2 border-dashed rounded-3xl p-12 text-center transition-all",
          dragActive ? "border-blue-500 bg-blue-50" : "border-slate-300 bg-white hover:border-blue-400 hover:bg-slate-50",
          uploading ? "pointer-events-none opacity-80" : ""
        )}
        onDragEnter={onDrag}
        onDragLeave={onDrag}
        onDragOver={onDrag}
        onDrop={onDrop}
      >
        <input 
          type="file" 
          accept=".pdf,.docx,.txt,.csv,.md"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={handleChange}
          disabled={uploading}
        />
        
        {!uploading ? (
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-blue-100 text-blue-600 rounded-full">
              <Upload size={32} />
            </div>
            <div>
              <p className="text-lg font-bold text-slate-700">Drag & Drop your file here</p>
              <p className="text-slate-500 mt-1">or click to browse</p>
            </div>
            <div className="flex gap-2 text-xs font-medium text-slate-400 mt-4">
              <span className="px-2 py-1 bg-slate-100 rounded">PDF</span>
              <span className="px-2 py-1 bg-slate-100 rounded">DOCX</span>
              <span className="px-2 py-1 bg-slate-100 rounded">TXT</span>
              <span className="px-2 py-1 bg-slate-100 rounded">CSV</span>
              <span className="px-2 py-1 bg-slate-100 rounded">MD</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-6 py-4">
            <Loader2 size={40} className="text-blue-600 animate-spin" />
            <div className="text-left w-64 space-y-4">
              {steps.map((step, idx) => (
                idx > 0 && idx <= progressStep && (
                  <div key={idx} className={cn(
                    "flex items-center gap-3 font-medium transition-all",
                    idx === progressStep && progressStep !== 5 ? "text-blue-600" : "text-green-600",
                    idx > progressStep ? "opacity-30 text-slate-400" : ""
                  )}>
                    {idx < progressStep || progressStep === 5 ? <CheckCircle2 size={18} /> : <Loader2 size={18} className="animate-spin" />}
                    {step}
                  </div>
                )
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm mt-8">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><File size={20}/> Uploaded Files</h2>
        {/* For demo we render static or fetched docs */}
        <p className="text-slate-500 mb-4">View your processed documents here in the actual app.</p>
      </div>
    </div>
  );
}
