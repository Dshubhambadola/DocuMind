import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Plus, Search, FileText, Calendar, ChevronRight, Loader2, LogOut } from 'lucide-react';
import UploadModal from '../components/UploadModal';
import { useAuth } from '../context/AuthContext';

interface Document {
    id: string;
    filename: string;
    status: 'QUEUED' | 'PROCESSING' | 'READY' | 'FAILED';
    createdAt: string;
    chunkCount?: number;
}

export default function Dashboard() {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [isUploadOpen, setIsUploadOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();
    const { token, logout } = useAuth();

    const fetchDocuments = async () => {
        try {
            setLoading(true);
            const res = await axios.get('http://localhost:3000/api/documents', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setDocuments(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDocuments();
        // Poll for updates every 5 seconds if dragging happens or just generally
        const interval = setInterval(fetchDocuments, 5000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="min-h-screen flex flex-col">
            {/* Header */}
            <header className="dashboard-header">
                <div className="container mx-auto px-4 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="logo-icon" style={{ width: 40, height: 40, fontSize: '1.2rem', borderRadius: 10 }}>D</div>
                        <h1 className="text-xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>DocuMind</h1>
                    </div>

                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setIsUploadOpen(true)}
                            className="btn btn-primary"
                        >
                            <Plus size={18} />
                            <span>New Document</span>
                        </button>
                        <button
                            onClick={logout}
                            className="btn"
                            style={{ color: 'hsl(var(--text-muted))', background: 'transparent' }}
                            title="Sign out"
                        >
                            <LogOut size={20} />
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 container mx-auto px-4 py-12">

                <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <h2 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Your Documents</h2>
                        <p className="text-gray-500 text-lg">Manage and analyze your intelligent knowledge base.</p>
                    </div>

                    {/* Search Bar */}
                    <div className="relative w-full md:w-80">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search size={18} className="text-gray-400" />
                        </div>
                        <input
                            type="text"
                            placeholder="Search documents..."
                            className="input-modern pl-10"
                        />
                    </div>
                </div>

                {/* Document Grid */}
                {loading && documents.length === 0 ? (
                    <div className="flex justify-center py-20">
                        <div className="spinner text-indigo-600">
                            <Loader2 size={40} />
                        </div>
                    </div>
                ) : documents.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {documents.map((doc) => (
                            <div
                                key={doc.id}
                                onClick={() => doc.status === 'READY' && navigate(`/workspace/${doc.id}`)}
                                className={`doc-card cursor-pointer group
                            ${doc.status !== 'READY' ? 'opacity-80' : ''}
                        `}
                            >
                                <div className="flex items-start justify-between mb-6">
                                    <div className="w-12 h-12 bg-indigo-50/80 rounded-2xl flex items-center justify-center text-indigo-600 ring-4 ring-indigo-50/50">
                                        <FileText size={24} />
                                    </div>
                                    <span className={`status-badge ${doc.status.toLowerCase()}`}>
                                        {doc.status}
                                    </span>
                                </div>

                                <h3 className="font-bold text-lg text-gray-900 mb-2 truncate pr-4" style={{ fontFamily: 'var(--font-heading)' }}>{doc.filename}</h3>
                                <div className="flex items-center text-gray-500 text-sm gap-2 mb-4">
                                    <Calendar size={14} />
                                    {new Date(doc.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                </div>

                                {doc.status === 'READY' && (
                                    <div className=" pt-4 border-t border-gray-100 flex items-center text-indigo-600 text-sm font-medium group-hover:gap-2 transition-all">
                                        Open Workspace <ChevronRight size={16} className="ml-1" />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-24 bg-white/50 backdrop-blur-sm rounded-3xl border border-dashed border-gray-300">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                            <FileText size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">No documents yet</h3>
                        <p className="text-gray-500 mb-8 max-w-sm mx-auto">Upload your first document to start querying it with AI.</p>
                        <button
                            onClick={() => setIsUploadOpen(true)}
                            className="btn btn-primary"
                        >
                            Upload now
                        </button>
                    </div>
                )}
            </main>

            {isUploadOpen && (
                <UploadModal
                    onClose={() => setIsUploadOpen(false)}
                    onUploadSuccess={fetchDocuments}
                />
            )}
        </div>
    );
}
