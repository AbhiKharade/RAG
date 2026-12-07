import { useState, useRef, useEffect } from 'react';
import { sendChatMessage, getChatHistory, getChatSessions, deleteChatSession } from '../services/api';
import { Send, Bot, User, FileText, Globe, Loader2, AlertCircle, CheckCircle2, MessageSquarePlus, MessageSquare, PanelLeftClose, PanelLeftOpen, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';

export default function AskAIPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>("default");
  const [messages, setMessages] = useState<any[]>([{
    id: 1, role: 'ai', content: 'Hello! I am your RAG Knowledge Assistant. Ask me a question about your documents.', source_type: null
  }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);

  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
    setShouldAutoScroll(isNearBottom);
  };

  useEffect(() => {
    if (shouldAutoScroll) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, shouldAutoScroll]);

  // Load sessions on mount
  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = () => {
    getChatSessions().then(data => {
      setSessions(data);
    }).catch(console.error);
  };

  // Load chat history when session changes
  useEffect(() => {
    // Reset to welcome message
    const welcomeMsg = { id: 1, role: 'ai', content: 'Hello! I am your RAG Knowledge Assistant. Ask me a question about your documents.', source_type: null };
    setMessages([welcomeMsg]);

    getChatHistory(currentSessionId).then(history => {
      if (history && history.length > 0) {
        const formattedHistory = history.map((msg: any) => {
          let parsedSources = [];
          if (msg.sources) {
            try {
              parsedSources = typeof msg.sources === 'string' ? JSON.parse(msg.sources) : msg.sources;
            } catch (e) {
              parsedSources = [];
            }
          }
          return {
            id: msg.id,
            role: msg.role,
            content: msg.content,
            source_type: msg.source_type,
            sources: parsedSources
          };
        });
        setMessages([welcomeMsg, ...formattedHistory]);
      }
    }).catch(console.error);
  }, [currentSessionId]);

  const handleNewChat = () => {
    const newSessionId = "session_" + Date.now().toString();
    setCurrentSessionId(newSessionId);
  };

  const handleDeleteChat = async (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation(); // prevent setting as current session
    if (confirm("Are you sure you want to delete this chat?")) {
      try {
        await deleteChatSession(sessionId);
        if (currentSessionId === sessionId) {
          // If we deleted the active session, clear the screen
          const welcomeMsg = { id: 1, role: 'ai', content: 'Hello! I am your RAG Knowledge Assistant. Ask me a question about your documents.', source_type: null };
          setMessages([welcomeMsg]);
          setCurrentSessionId("default");
        }
        fetchSessions();
      } catch (err) {
        console.error("Failed to delete chat", err);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = { id: Date.now(), role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setShouldAutoScroll(true);

    try {
      const aiMessageId = Date.now() + 1;
      let isFirstMessage = true;
      let pendingMeta: any = null;
      
      await import('../services/api').then(({ sendChatMessageStream }) => 
        sendChatMessageStream(userMsg.content, currentSessionId, (data) => {
          if (data.type === 'meta') {
             pendingMeta = data;
          } else if (data.type === 'chunk') {
             if (isFirstMessage) {
               setMessages(prev => [...prev, {
                 id: aiMessageId,
                 role: 'ai',
                 content: data.content,
                 source_type: pendingMeta ? pendingMeta.source_type : 'online',
                 sources: pendingMeta ? pendingMeta.sources : []
               }]);
               setLoading(false);
               isFirstMessage = false;
             } else {
               setMessages(prev => prev.map(msg => 
                 msg.id === aiMessageId ? { ...msg, content: msg.content + data.content } : msg
               ));
             }
          }
        })
      );
      
      // If it was a new session, refresh the session list to show it
      if (messages.length === 1) {
        fetchSessions();
      }
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: Date.now(), role: 'ai', content: 'Sorry, an error occurred while connecting to the AI.', isError: true
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-4rem)] max-w-7xl mx-auto gap-6 pb-6">
      
      {/* Sidebar for Sessions */}
      {!isSidebarCollapsed && (
        <div className="w-full md:w-64 flex flex-col gap-4 transition-all duration-300">
          <button 
            onClick={handleNewChat}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-sm"
          >
            <MessageSquarePlus size={20} />
            New Chat
          </button>
          
          <div className="flex-1 bg-white border border-slate-200 rounded-3xl p-4 overflow-y-auto shadow-sm">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-2">Recent Chats</h3>
            <div className="space-y-1">
              <div className={cn(
                "w-full flex items-center justify-between px-3 py-3 rounded-xl transition-colors group cursor-pointer",
                currentSessionId === "default" ? "bg-slate-100 text-slate-900 font-medium" : "text-slate-600 hover:bg-slate-50"
              )} onClick={() => setCurrentSessionId("default")}>
                <div className="flex items-center gap-3 overflow-hidden flex-1">
                  <MessageSquare size={16} className="shrink-0" />
                  <span className="truncate text-sm">Default Session</span>
                </div>
                <button 
                  onClick={(e) => handleDeleteChat(e, "default")}
                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all shrink-0"
                  title="Delete chat"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              
              {sessions.map((session) => (
                session.id !== "default" &&
                !session.id.startsWith("default_user_") &&
                session.id !== "search_only" &&
                !session.id.startsWith("search_only_user_") && (
                  <div key={session.id} className={cn(
                    "w-full flex items-center justify-between px-3 py-3 rounded-xl transition-colors group cursor-pointer",
                    currentSessionId === session.id ? "bg-slate-100 text-slate-900 font-medium" : "text-slate-600 hover:bg-slate-50"
                  )} onClick={() => setCurrentSessionId(session.id)}>
                    <div className="flex items-center gap-3 overflow-hidden flex-1">
                      <MessageSquare size={16} className="shrink-0" />
                      <span className="truncate text-sm">{session.title || "New Conversation"}</span>
                    </div>
                    <button 
                      onClick={(e) => handleDeleteChat(e, session.id)}
                      className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all shrink-0"
                      title="Delete chat"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full transition-all duration-300">
        <div className="flex items-center border-b border-slate-100 p-4 gap-3">
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
            title={isSidebarCollapsed ? "Open Chat History" : "Close Chat History"}
          >
            {isSidebarCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
          </button>
          <h1 className="text-xl font-bold text-slate-900">Ask AI</h1>
          <p className="text-slate-500 ml-3 text-sm border-l pl-3">Chat with your documents.</p>
        </div>

        <div 
          className="flex-1 overflow-y-auto p-6 space-y-6"
          ref={chatContainerRef}
          onScroll={handleScroll}
        >
          {messages.map((msg) => (
            <div key={msg.id} className={cn("flex gap-4", msg.role === 'user' ? "flex-row-reverse" : "")}>
              <div className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                msg.role === 'user' ? "bg-slate-900 text-white" : "bg-blue-100 text-blue-600"
              )}>
                {msg.role === 'user' ? <User size={20} /> : <Bot size={20} />}
              </div>
              
              <div className={cn(
                "max-w-[80%] rounded-2xl p-5",
                msg.role === 'user' ? "bg-slate-900 text-white" : "bg-slate-50 border border-slate-100 text-slate-800",
                msg.isError && "bg-red-50 text-red-600 border-red-200"
              )}>
                <div className="prose prose-slate max-w-none whitespace-pre-wrap">
                  {msg.content}
                </div>
                
                {/* Source Citations */}
                {msg.role === 'ai' && msg.source_type && (
                  <div className="mt-4 pt-4 border-t border-slate-200">
                    <div className="flex items-center gap-2 mb-2">
                      {msg.source_type === 'document' ? (
                        <span className="flex items-center gap-1.5 text-xs font-bold text-green-700 bg-green-100 px-2.5 py-1 rounded-full">
                          <CheckCircle2 size={14} /> Source: Your Documents
                        </span>
                      ) : msg.source_type === 'mixed' ? (
                        <span className="flex items-center gap-1.5 text-xs font-bold text-yellow-700 bg-yellow-100 px-2.5 py-1 rounded-full">
                          <AlertCircle size={14} /> Source: Mixed
                        </span>
                      ) : msg.source_type === 'online' ? (
                        <span className="flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-100 px-2.5 py-1 rounded-full">
                          <Globe size={14} /> Source: Online Gemini AI
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-xs font-bold text-purple-700 bg-purple-100 px-2.5 py-1 rounded-full">
                          <Bot size={14} /> Source: AI General Intelligence
                        </span>
                      )}
                    </div>
                    
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="space-y-2 mt-3">
                        {msg.sources.map((src: any, idx: number) => (
                          <div key={idx} className="bg-white p-3 rounded-xl border border-slate-200 text-xs text-slate-600 shadow-sm hover:border-blue-300 cursor-pointer transition-colors">
                            <div className="flex items-center gap-2 font-semibold text-slate-800 mb-1">
                              <FileText size={14} className="text-blue-500"/> {src.document} <span className="text-slate-400 font-normal">— Page {src.page}</span>
                            </div>
                            <div className="line-clamp-2 italic">"{src.chunk}"</div>
                            <div className="mt-2 text-blue-500 font-medium opacity-80">Confidence: {(src.score * 100).toFixed(1)}%</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                <Loader2 size={20} className="animate-spin" />
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 flex items-center gap-2 text-slate-500">
                Thinking<span className="animate-pulse">...</span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-slate-50 border-t border-slate-200">
          <form onSubmit={handleSubmit} className="relative flex items-center">
            <input 
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask anything about your documents..."
              className="w-full bg-white border border-slate-300 rounded-full pl-6 pr-14 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm"
              disabled={loading}
            />
            <button 
              type="submit"
              disabled={!input.trim() || loading}
              className="absolute right-2 p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-full transition-colors disabled:opacity-50 disabled:hover:bg-blue-600"
            >
              <Send size={18} />
            </button>
          </form>
          <div className="text-center mt-2 text-xs text-slate-400">
            AI can make mistakes. Consider verifying important information.
          </div>
        </div>
      </div>
      
    </div>
  );
}
