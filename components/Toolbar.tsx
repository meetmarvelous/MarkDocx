import React, { useRef, useState } from 'react';
import { 
  FileUp, 
  ClipboardPaste, 
  Link as LinkIcon, 
  Download, 
  Wand2, 
  FileText 
} from 'lucide-react';

interface ToolbarProps {
  onUpload: (content: string) => void;
  onPaste: () => void;
  onUrlFetch: (url: string) => Promise<void>;
  onDownload: () => void;
  onAiPolish: () => void;
  isProcessing: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({ 
  onUpload, 
  onPaste, 
  onUrlFetch, 
  onDownload, 
  onAiPolish,
  isProcessing 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [url, setUrl] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      onUpload(content);
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (url) {
      await onUrlFetch(url);
      setShowUrlInput(false);
      setUrl('');
    }
  };

  return (
    <div className="border-b border-slate-200 bg-white sticky top-0 z-20 shadow-sm">
      <div className="max-w-full mx-auto px-4 py-3 flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Branding */}
        <div className="flex items-center gap-3 select-none self-start md:self-center">
            <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-2 rounded-lg shadow-md flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
                <h1 className="font-bold text-lg leading-none text-slate-800 tracking-tight">MarkDocx</h1>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">AI Converter</span>
            </div>
        </div>
        
        {/* Actions Container */}
        <div className="flex flex-1 flex-wrap items-center justify-center md:justify-end gap-3 w-full md:w-auto">

            {/* Import Group */}
            <div className="flex items-center bg-slate-50 p-1 rounded-lg border border-slate-200">
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    accept=".md,.txt,.markdown" 
                    className="hidden" 
                />
                
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-white hover:shadow-sm rounded-md transition-all"
                    title="Upload local markdown file"
                >
                    <FileUp className="w-4 h-4 text-slate-500" />
                    <span>Upload</span>
                </button>

                <div className="w-px h-4 bg-slate-300 mx-1"></div>

                <button 
                    onClick={onPaste}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-white hover:shadow-sm rounded-md transition-all"
                    title="Paste content from clipboard"
                >
                    <ClipboardPaste className="w-4 h-4 text-slate-500" />
                    <span>Paste</span>
                </button>

                <div className="w-px h-4 bg-slate-300 mx-1"></div>

                <div className="relative">
                    <button 
                        onClick={() => setShowUrlInput(!showUrlInput)}
                        className={`flex items-center gap-2 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-all ${
                            showUrlInput 
                            ? 'bg-white text-blue-600 shadow-sm ring-1 ring-slate-200' 
                            : 'text-slate-600 hover:text-slate-900 hover:bg-white hover:shadow-sm'
                        }`}
                        title="Fetch markdown from URL"
                    >
                        <LinkIcon className="w-4 h-4" />
                        <span>URL</span>
                    </button>
                    
                    {/* URL Popover */}
                    {showUrlInput && (
                        <div className="absolute top-full right-0 mt-3 w-80 bg-white rounded-xl shadow-2xl border border-slate-100 p-4 z-50 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                            <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">Fetch from URL</h3>
                            <form onSubmit={handleUrlSubmit} className="flex gap-2">
                                <input
                                    type="url"
                                    value={url}
                                    onChange={(e) => setUrl(e.target.value)}
                                    placeholder="https://raw.githubusercontent.com/..."
                                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                    autoFocus
                                />
                                <button 
                                    type="submit"
                                    disabled={isProcessing}
                                    className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-md hover:bg-slate-700 disabled:opacity-50 transition-colors"
                                >
                                    Fetch
                                </button>
                            </form>
                            <p className="text-[10px] text-slate-400 mt-2 leading-tight">
                                Note: Use raw links (e.g. GitHub Raw) to avoid CORS errors.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Separator */}
            <div className="hidden md:block h-6 w-px bg-slate-200 mx-2"></div>

            {/* AI Tools */}
            <button 
                onClick={onAiPolish}
                disabled={isProcessing}
                className="group flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-purple-300 hover:bg-purple-50/50 hover:text-purple-700 rounded-lg transition-all shadow-sm disabled:opacity-50"
                title="Use Gemini AI to improve grammar and formatting"
            >
                <Wand2 className={`w-4 h-4 ${isProcessing ? 'animate-spin text-purple-500' : 'text-purple-500 group-hover:text-purple-600'}`} />
                <span>AI Polish</span>
            </button>

            {/* Primary Action */}
            <button 
                onClick={onDownload}
                disabled={isProcessing}
                className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg shadow-md hover:shadow-lg transition-all disabled:opacity-50 transform active:scale-95 ml-1"
                title="Convert and Download DOCX"
            >
                {isProcessing ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                    <Download className="w-4 h-4" />
                )}
                <span>Download DOCX</span>
            </button>

        </div>
      </div>
    </div>
  );
};