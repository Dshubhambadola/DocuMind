
import { useState, useRef, useEffect } from 'react';
import { User, Bot, Loader2, Sparkles, Zap, MessageSquare, ArrowUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAuth } from '../context/AuthContext';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

interface ChatPanelProps {
    documentIds: string[];
}

export default function ChatPanel({ documentIds }: ChatPanelProps) {
    const { token } = useAuth();
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, loading]);

    // Auto-focus input on mount
    useEffect(() => {
        textareaRef.current?.focus();
    }, []);

    // Auto-resize textarea
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
        }
    }, [input]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || loading) return;

        const userMessage = input.trim();
        setInput('');

        // Reset height immediately
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
        }

        setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
        setLoading(true);

        try {
            const response = await fetch('http://localhost:3000/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    query: userMessage,
                    documentIds,
                    history: messages.slice(-5)
                })
            });

            if (!response.body) throw new Error('No response body');

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let assistantMessage = '';

            setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n\n');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const dataStr = line.replace('data: ', '');
                        if (dataStr === '[DONE]') break;

                        try {
                            const data = JSON.parse(dataStr);
                            if (data.token) {
                                assistantMessage += data.token;
                                setMessages(prev => {
                                    const newMsgs = [...prev];
                                    newMsgs[newMsgs.length - 1].content = assistantMessage;
                                    return newMsgs;
                                });
                            }
                        } catch (e) {
                            console.log('Error parsing chunk', e);
                        }
                    }
                }
            }
        } catch (err) {
            console.error(err);
            setMessages(prev => [
                ...prev,
                { role: 'assistant', content: '**System Error:** Failed to connect to chat service. Please try again.' }
            ]);
        } finally {
            setLoading(false);
            setTimeout(() => textareaRef.current?.focus(), 100);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    return (
        <div className="flex flex-col h-full bg-white relative w-[480px] z-30 font-sans shadow-2xl border-l border-white/50">
            {/* Background Decor */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-b from-indigo-50/80 to-transparent opacity-60 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2"></div>
                <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-gradient-to-t from-purple-50/50 to-transparent opacity-40 blur-3xl rounded-full -translate-x-1/3 translate-y-1/3"></div>
            </div>

            {/* Header */}
            <div className="px-6 py-4 bg-white/90 backdrop-blur-xl border-b border-gray-200 sticky top-0 z-20 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-700 flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                        <Zap size={20} className="fill-white" />
                    </div>
                    <div>
                        <h2 className="font-bold text-slate-900 text-[16px] leading-tight font-heading">DocuMind AI</h2>
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            <span className="text-xs font-semibold text-slate-500">Online</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6 scroll-smooth z-10 relative">
                {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 animate-[fadeIn_0.6s_ease-out_forwards]">
                        <div className="w-16 h-16 bg-white rounded-2xl shadow-lg ring-1 ring-slate-100 flex items-center justify-center mb-6">
                            <Sparkles size={32} className="text-indigo-600" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">How can I help you?</h3>
                        <p className="text-slate-500 text-sm mb-8 max-w-[260px]">
                            Ask me anything about this document.
                        </p>

                        <div className="grid grid-cols-1 gap-2.5 w-full max-w-[300px]">
                            {["Summarize this document", "What are the main takeaways?", "Find specific limitations"].map((suggestion, i) => (
                                <button
                                    key={i}
                                    onClick={() => { setInput(suggestion); textareaRef.current?.focus(); }}
                                    className="px-4 py-3 bg-white border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 rounded-lg text-sm text-slate-700 hover:text-indigo-700 transition-all text-left flex items-center justify-between group"
                                >
                                    <span>{suggestion}</span>
                                    <ArrowUp size={14} className="opacity-0 group-hover:opacity-100 transition-opacity text-indigo-500" />
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {messages.map((msg, idx) => (
                    <div
                        key={idx}
                        className={`group flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'} items-end animate-[slideIn_0.3s_cubic-bezier(0.16,1,0.3,1)]`}
                    >
                        {/* Avatar */}
                        {msg.role === 'assistant' && (
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-1">
                                <Bot size={16} />
                            </div>
                        )}

                        {/* Message Bubble - Improved Visibility */}
                        <div
                            className={`max-w-[85%] w-fit relative px-5 py-3.5 shadow-sm text-[0.95rem] leading-relaxed break-words
                                ${msg.role === 'user' ? 'text-white rounded-[1.25rem] rounded-tr-sm shadow-md' : 'bg-white text-slate-800 border border-gray-200 rounded-[1.25rem] rounded-tl-sm shadow-sm'}
                            `}
                            style={{
                                backgroundColor: msg.role === 'user' ? '#0f172a' : '#ffffff', // Force Slate-900 for user
                                color: msg.role === 'user' ? '#ffffff' : '#1e293b'
                            }}
                        >
                            <ReactMarkdown
                                remarkPlugins={[remarkGfm]}
                                components={{
                                    p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                                    a: ({ node, ...props }) => <a className="underline decoration-indigo-400 text-indigo-600 font-medium" {...props} />,
                                    ul: ({ node, ...props }) => <ul className="list-disc pl-4 mb-2 space-y-1" {...props} />,
                                    ol: ({ node, ...props }) => <ol className="list-decimal pl-4 mb-2 space-y-1" {...props} />,
                                    code: ({ node, ...props }) => (
                                        <code className={`px-1.5 py-0.5 rounded text-[0.85em] font-mono border
                                            ${msg.role === 'user' ? 'bg-white/20 border-white/10' : 'bg-slate-100 border-slate-200'}`}
                                            {...props} />
                                    ),
                                    blockquote: ({ node, ...props }) => (
                                        <blockquote className={`border-l-4 pl-3 italic my-2
                                            ${msg.role === 'user' ? 'border-indigo-400 text-slate-300' : 'border-indigo-500 text-slate-600'}`}
                                            {...props} />
                                    ),
                                }}
                            >
                                {msg.content}
                            </ReactMarkdown>
                        </div>
                    </div>
                ))}

                {loading && (
                    <div className="flex gap-3 items-end">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                            <Bot size={16} />
                        </div>
                        <div className="bg-white border border-gray-200 px-4 py-3 rounded-[1.25rem] rounded-tl-sm shadow-sm flex items-center gap-2">
                            <div className="flex space-x-1">
                                <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                                <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></div>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} className="h-4" />
            </div>

            {/* Input Area - Compact & Safe */}
            <div className="p-3 bg-white/80 backdrop-blur-md border-t border-gray-100 z-30">
                <div className="relative max-w-2xl mx-auto w-full">
                    <form onSubmit={handleSubmit} className="relative flex items-end gap-2">
                        <div className="relative flex-1 bg-white border border-gray-300 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10 rounded-2xl shadow-sm transition-all overflow-hidden">
                            <textarea
                                ref={textareaRef}
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                rows={1}
                                placeholder="Ask a question..."
                                className="w-full pl-4 pr-4 py-2.5 bg-transparent border-none focus:ring-0 text-slate-800 placeholder-slate-400 text-[15px] resize-none max-h-[120px] overflow-y-auto"
                                style={{ minHeight: '44px' }}
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={!input.trim() || loading}
                            className={`p-2.5 rounded-xl transition-all duration-200 flex items-center justify-center shrink-0
                                ${!input.trim() || loading
                                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                    : 'bg-indigo-600 text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:scale-105 active:scale-95'
                                }
                            `}
                        >
                            {loading ? <Loader2 size={20} className="animate-spin" /> : <ArrowUp size={20} strokeWidth={2.5} />}
                        </button>
                    </form>
                </div>
                <div className="text-center mt-2">
                    <p className="text-[10px] uppercase tracking-wider font-bold text-gray-400 flex items-center justify-center gap-1.5 select-none">
                        <Sparkles size={10} className="text-indigo-400" />
                        Private Secure LLM
                    </p>
                </div>
            </div>

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes slideIn {
                    from { opacity: 0; transform: translateY(12px) scale(0.98); }
                    to { opacity: 1; transform: translateY(0) scale(1); }
                }
                .overflow-y-auto::-webkit-scrollbar {
                    width: 4px;
                }
                .overflow-y-auto::-webkit-scrollbar-track {
                    background: transparent;
                }
                .overflow-y-auto::-webkit-scrollbar-thumb {
                    background: rgba(0,0,0,0.1);
                    border-radius: 10px;
                }
                .overflow-y-auto:hover::-webkit-scrollbar-thumb {
                    background: rgba(0,0,0,0.2);
                }
            `}</style>
        </div>
    );
}
