import { useState, useRef } from 'react';
import { Upload, X, FileText, Loader2 } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

interface UploadModalProps {
    onClose: () => void;
    onUploadSuccess: () => void;
}

export default function UploadModal({ onClose, onUploadSuccess }: UploadModalProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const { token, user } = useAuth(); // Get token from context

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => {
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setFile(e.dataTransfer.files[0]);
        }
    };

    const handleUpload = async () => {
        if (!file) return;

        setUploading(true);
        setError(null);

        const formData = new FormData();
        formData.append('file', file);
        // Use actual user ID if available, fallback to dev-id (though backend extracts from token usually)
        formData.append('userId', user ? user.id : 'dev-user-id');

        try {
            await axios.post('http://localhost:3000/api/documents/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    'Authorization': `Bearer ${token}`
                },
            });
            onUploadSuccess();
            onClose();
        } catch (err) {
            setError('Upload failed. Please try again.');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 relative overflow-hidden border border-white/20">
                <button
                    onClick={onClose}
                    className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                >
                    <X size={20} />
                </button>

                <div className="text-center mb-8">
                    <h2 className="text-2xl font-bold mb-2 text-gray-900 font-heading">Upload Document</h2>
                    <p className="text-gray-500 text-sm">Supported formats: PDF, DOCX, TXT</p>
                </div>

                <div
                    className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center transition-all cursor-pointer group
                ${isDragging ? 'border-indigo-500 bg-indigo-50/50 scale-[1.02]' : 'border-gray-200 hover:border-indigo-400 hover:bg-gray-50'}
                ${file ? 'bg-indigo-50/30 border-indigo-400' : ''}
            `}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                >
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        onChange={(e) => e.target.files && setFile(e.target.files[0])}
                        accept=".pdf,.docx,.txt"
                    />

                    {file ? (
                        <div className="text-center animate-in fade-in zoom-in duration-300">
                            <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
                                <FileText size={32} />
                            </div>
                            <p className="font-semibold text-lg text-gray-900">{file.name}</p>
                            <p className="text-sm text-gray-500 mt-1 font-medium">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                    ) : (
                        <div className="text-center">
                            <div className="w-16 h-16 bg-gray-50 text-gray-400 group-hover:text-indigo-500 group-hover:bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-colors duration-300">
                                <Upload size={32} />
                            </div>
                            <p className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors">Click to upload</p>
                            <p className="text-sm text-gray-400 mt-1">or drag and drop</p>
                        </div>
                    )}
                </div>

                {error && (
                    <div className="mt-6 p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl text-center font-medium">
                        {error}
                    </div>
                )}

                <div className="mt-8 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleUpload}
                        disabled={!file || uploading}
                        className="px-6 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 hover:shadow-indigo-300 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none flex items-center gap-2 transform active:scale-95"
                    >
                        {uploading && <Loader2 size={16} className="animate-spin" />}
                        {uploading ? 'Uploading...' : 'Upload Now'}
                    </button>
                </div>
            </div>
        </div>
    );
}
