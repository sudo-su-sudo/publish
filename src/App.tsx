/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Send, 
  Sparkles, 
  Cpu, 
  Settings, 
  ChevronDown, 
  MoreVertical, 
  User, 
  Zap,
  MessageSquare,
  ShieldCheck,
  Brain,
  Volume2,
  VolumeX,
  Dna,
  Infinity as InfinityIcon,
  TrendingUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Message {
  role: 'user' | 'model';
  content: string;
  isSpeaking?: boolean;
}

const MODELS = [
  { id: 'gemini-3-flash-preview', name: 'Gemini 3.0 Flash', desc: 'Fastest for everyday tasks', icon: Zap },
  { id: 'gemini-3.1-pro-preview', name: 'Gemini 3.1 Pro', desc: 'Best for complex reasoning', icon: Brain, thinking: true },
  { id: 'gemini-3.5-flash', name: 'Gemini 3.5 Flash', desc: 'Next-gen general purpose', icon: Sparkles },
  { id: 'gemini-3.1-flash-lite', name: 'Gemini 3.1 Lite', desc: 'Lightweight and efficient', icon: MessageSquare },
];

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState(MODELS[0]);
  const [isThinkingEnabled, setIsThinkingEnabled] = useState(false);
  const [isFirstPrinciplesMode, setIsFirstPrinciplesMode] = useState(true);
  const [isSynthesisMode, setIsSynthesisMode] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSpeakingGlobal, setIsSpeakingGlobal] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const speak = useCallback((text: string, index: number) => {
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      setMessages(prev => prev.map((m, i) => i === index ? { ...m, isSpeaking: false } : m));
      setIsSpeakingGlobal(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.1; // Slightly faster for information density
    utterance.onend = () => {
      setMessages(prev => prev.map((m, i) => i === index ? { ...m, isSpeaking: false } : m));
      setIsSpeakingGlobal(false);
    };
    
    setMessages(prev => prev.map((m, i) => i === index ? { ...m, isSpeaking: true } : m));
    setIsSpeakingGlobal(true);
    window.speechSynthesis.speak(utterance);
  }, []);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          history: messages.map(m => ({ role: m.role, parts: [{ text: m.content }] })),
          model: selectedModel.id,
          thinking: isThinkingEnabled && selectedModel.thinking,
          firstPrinciples: isFirstPrinciplesMode,
          synthesis: isSynthesisMode
        }),
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      if (data.monologue) {
        // Internal Monologue message
        setMessages(prev => [...prev, { 
          role: 'model', 
          content: data.monologue,
          isSynthesisDraft: true,
          grounding: data.grounding
        }]);
      }
      
      setMessages(prev => [...prev, { role: 'model', content: data.text }]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { role: 'model', content: 'Sorry, I encountered an error. Please check your connection.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#0a0a0a] text-gray-100 font-sans overflow-hidden">
      {/* Header */}
      <header className="h-16 flex items-center justify-between px-4 border-b border-white/5 bg-[#0a0a0a]/80 backdrop-blur-md z-20">
        <div className="flex items-center gap-3">
          <motion.div 
            animate={{ rotate: isFirstPrinciplesMode ? 360 : 0 }}
            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
            className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-purple-500 flex items-center justify-center"
          >
            <Dna size={18} className="text-white" />
          </motion.div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight">Gemini Studio</h1>
            <div className="flex items-center gap-1.5 opacity-50">
              <TrendingUp size={10} className="text-blue-400" />
              <span className="text-[10px] uppercase tracking-wider font-bold">Compounding Insight Engine</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 hover:bg-white/5 rounded-full transition-colors"
          >
            <Settings size={20} className="opacity-60" />
          </button>
        </div>
      </header>

      {/* Main Chat Area */}
      <main ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 space-y-6 scroll-smooth">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="relative"
            >
              <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full" />
              <div className="relative w-20 h-20 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center">
                <InfinityIcon size={40} className="text-indigo-400" />
              </div>
            </motion.div>
            <div className="space-y-2">
              <h2 className="text-2xl font-medium tracking-tight">Recursive Intelligence</h2>
              <p className="text-sm text-gray-400 max-w-xs mx-auto">
                Built on First Principles. Designed for emergent complexity and divergent exponential growth.
              </p>
            </div>
          </div>
        )}

        <AnimatePresence mode="popLayout">
          {messages.map((msg: any, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              {msg.isSynthesisDraft && (
                <div className="flex items-center justify-between mb-1 px-1">
                  <div className="text-[10px] uppercase tracking-widest text-indigo-400 font-bold">
                    Internal Monologue (Visionary)
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck size={10} className="text-emerald-400" />
                    <span className="text-[9px] uppercase font-bold text-emerald-400/70 tracking-tighter">Physics Verified</span>
                  </div>
                </div>
              )}
              <div className={`max-w-[85%] group relative rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20' 
                  : msg.isSynthesisDraft 
                    ? 'bg-indigo-950/20 border border-indigo-500/20 text-indigo-200 italic'
                    : 'bg-white/5 border border-white/10 text-gray-200'
              }`}>
                {msg.content}

                {msg.grounding && (
                  <div className="mt-3 pt-3 border-t border-indigo-500/20 space-y-1">
                    <div className="text-[9px] uppercase font-black text-indigo-500/50 tracking-widest mb-1 flex items-center gap-1">
                      <Cpu size={10} /> Grounding Report (GVM-1)
                    </div>
                    {msg.grounding.map((log: string, li: number) => (
                      <div key={li} className="font-mono text-[10px] text-emerald-400/80 bg-black/40 px-2 py-1 rounded border border-emerald-500/10">
                        {`> ${log}`}
                      </div>
                    ))}
                  </div>
                )}
                
                {msg.role === 'model' && (
                  <button 
                    onClick={() => speak(msg.content, i)}
                    className={`absolute -right-12 top-1/2 -translate-y-1/2 p-2.5 rounded-xl transition-all shadow-xl active:scale-95 ${
                      msg.isSpeaking 
                        ? 'bg-indigo-500 text-white animate-pulse' 
                        : 'bg-white/10 text-gray-300 border border-white/10'
                    }`}
                  >
                    {msg.isSpeaking ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3">
              <div className="flex gap-1.5">
                {[0, 1, 2].map(d => (
                  <motion.div 
                    key={d}
                    animate={{ scale: [1, 1.5, 1] }}
                    transition={{ repeat: Infinity, duration: 1, delay: d * 0.2 }}
                    className="w-1.5 h-1.5 bg-indigo-500 rounded-full" 
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Input Area */}
      <footer className="p-4 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a] to-transparent">
        <div className="max-w-3xl mx-auto space-y-4">
          {/* Controls */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button 
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[11px] font-medium whitespace-nowrap"
              onClick={() => setIsMenuOpen(true)}
            >
              <selectedModel.icon size={12} className="text-indigo-400" />
              {selectedModel.name}
              <ChevronDown size={12} className="opacity-40" />
            </button>

            <button 
              onClick={() => setIsFirstPrinciplesMode(!isFirstPrinciplesMode)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all text-[11px] font-medium whitespace-nowrap ${
                isFirstPrinciplesMode 
                  ? 'bg-purple-500/20 border-purple-500/50 text-purple-300' 
                  : 'bg-white/5 border-white/10 text-gray-400'
              }`}
            >
              <Dna size={12} />
              First Principles
            </button>

            <button 
              onClick={() => setIsSynthesisMode(!isSynthesisMode)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all text-[11px] font-medium whitespace-nowrap ${
                isSynthesisMode 
                  ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' 
                  : 'bg-white/5 border-white/10 text-gray-400'
              }`}
            >
              <InfinityIcon size={12} />
              Synthesis Loop
            </button>

            {selectedModel.thinking && (
              <button 
                onClick={() => setIsThinkingEnabled(!isThinkingEnabled)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all text-[11px] font-medium whitespace-nowrap ${
                  isThinkingEnabled 
                    ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' 
                    : 'bg-white/5 border-white/10 text-gray-400'
                }`}
              >
                <Brain size={12} />
                High Thinking
              </button>
            )}
          </div>

          {/* Text Input */}
          <div className="relative group">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Diverge into a new perspective..."
              className="w-full bg-white/5 border border-white/10 focus:border-indigo-500/50 focus:bg-white/10 rounded-2xl py-4 pl-5 pr-14 text-sm outline-none transition-all resize-none max-h-40"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className={`absolute right-2.5 bottom-2.5 p-2 rounded-xl transition-all ${
                input.trim() && !isLoading
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white/5 text-gray-500'
              }`}
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </footer>

      {/* Model Selector Modal */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm z-30"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="absolute bottom-0 inset-x-0 bg-[#141414] rounded-t-3xl border-t border-white/10 p-6 z-40 max-h-[80vh] overflow-y-auto"
            >
              <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto mb-6" />
              <h3 className="text-lg font-semibold mb-4 px-1">Thinking Architecture</h3>
              <div className="grid gap-3">
                {MODELS.map((model) => (
                  <button
                    key={model.id}
                    onClick={() => {
                      setSelectedModel(model);
                      setIsMenuOpen(false);
                    }}
                    className={`flex items-start gap-4 p-4 rounded-2xl border transition-all text-left ${
                      selectedModel.id === model.id 
                        ? 'bg-indigo-600/10 border-indigo-500/50' 
                        : 'bg-white/5 border-white/5 hover:border-white/10'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl ${
                      selectedModel.id === model.id ? 'bg-indigo-600 text-white' : 'bg-white/5 text-gray-400'
                    }`}>
                      <model.icon size={20} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{model.name}</span>
                        {model.thinking && (
                          <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Cognition</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{model.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}


