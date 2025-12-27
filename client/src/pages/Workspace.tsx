
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import ChatPanel from '../components/ChatPanel';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Set worker to local using Vite's URL handling
// Set worker in main.tsx

export default function Workspace() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { token } = useAuth();
    const docId = id || '';
    const [numPages, setNumPages] = useState<number>(0);
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [scale, setScale] = useState(1.0);
    const [fileUrl, setFileUrl] = useState<string | null>(null);
    const [filename, setFilename] = useState<string>('Loading...');

    useEffect(() => {
        const fetchDocument = async () => {
            if (!docId || !token) return;
            try {
                // Fetch blob directly from backend which streams S3 content
                const response = await axios.get(`http://localhost:3000/api/documents/${docId}`, {
                    headers: { Authorization: `Bearer ${token}` },
                    responseType: 'blob'
                });

                // Create object URL from blob
                const url = URL.createObjectURL(response.data);

                // Try to get filename from content-disposition
                const disposition = response.headers['content-disposition'];
                let name = 'Document.pdf';
                if (disposition && disposition.indexOf('filename=') !== -1) {
                    // unexpected simple parsing, might need more robust regex for quotes
                    const matches = /filename="([^"]*)"/.exec(disposition);
                    if (matches && matches[1]) {
                        name = matches[1];
                    }
                }

                setFileUrl(url);
                setFilename(name);
            } catch (error) {
                console.error("Failed to load document", error);
                setFilename("Error loading document");
            }
        };

        fetchDocument();
    }, [docId, token]);

    function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
        setNumPages(numPages);
    }

    return (
        <div className="h-screen flex flex-col bg-gray-100 overflow-hidden">
            {/* Header */}
            <header className="h-14 bg-white border-b border-gray-200 flex items-center px-4 justify-between shrink-0 z-10">
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate('/dashboard')} className="p-1 hover:bg-gray-100 rounded text-gray-600">
                        <ChevronLeft size={20} />
                    </button>
                    <div className="flex flex-col">
                        <span className="font-semibold text-sm text-gray-800">{filename}</span>
                        <span className="text-xs text-green-600 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                            Online
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div className="text-xs text-gray-400">Page {currentPage} / {numPages}</div>
                    <div className="h-4 w-px bg-gray-300 mx-2" />
                    <div className="text-xs text-gray-500">Workspace</div>
                </div>
            </header>

            {/* Main Workspace */}
            <div className="flex-1 flex overflow-hidden">
                {/* PDF Viewer (Left) */}
                <div className="flex-1 overflow-auto bg-gray-100 flex justify-center p-8 relative">
                    <div className="shadow-lg min-h-[800px]">
                        {fileUrl ? (
                            <Document
                                file={fileUrl}
                                onLoadSuccess={onDocumentLoadSuccess}
                                className="bg-white"
                                loading={
                                    <div className="h-[800px] w-[600px] bg-white animate-pulse flex items-center justify-center text-gray-300">
                                        Loading PDF...
                                    </div>
                                }
                                error={
                                    <div className="h-[800px] w-[600px] bg-white flex items-center justify-center text-red-400">
                                        Failed to load PDF
                                    </div>
                                }
                            >
                                <Page
                                    pageNumber={currentPage}
                                    scale={scale}
                                    renderTextLayer={true}
                                    renderAnnotationLayer={true}
                                />
                            </Document>
                        ) : (
                            <div className="h-[800px] w-[600px] bg-white animate-pulse flex items-center justify-center text-gray-300">
                                Fetching Document...
                            </div>
                        )}
                    </div>

                    {/* Floating Controls */}
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/80 backdrop-blur text-white px-4 py-2 rounded-full flex items-center gap-4 text-sm shadow-xl z-10">
                        <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))}>Prev</button>
                        <span>{currentPage} / {numPages}</span>
                        <button onClick={() => setCurrentPage(p => Math.min(numPages, p + 1))}>Next</button>
                        <div className="w-px h-3 bg-white/20" />
                        <button onClick={() => setScale(s => Math.max(0.5, s - 0.1))}>-</button>
                        <span>{Math.round(scale * 100)}%</span>
                        <button onClick={() => setScale(s => Math.min(2.0, s + 0.1))}>+</button>
                    </div>
                </div>

                {/* Chat Panel (Right) */}
                <ChatPanel documentIds={[docId]} />
            </div>
        </div>
    );
}
