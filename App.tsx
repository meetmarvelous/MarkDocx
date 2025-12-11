import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import saveAs from 'file-saver';
import { Toolbar } from './components/Toolbar';
import { generateDocxBlob } from './services/docxGenerator';
import { polishContent } from './services/geminiService';
import { ToastState } from './types';

// Default welcome content
const DEFAULT_CONTENT = `# Welcome to MarkDocx AI

Type directly here, or **paste** your markdown.

## Features
- **Bold** and *Italic* text
- Lists (ordered and unordered)
- Code blocks
- Tables
- [Links](https://example.com)

## AI Powered
Click the "AI Polish" button to fix grammar and improve formatting instantly!

1. Upload a file
2. Edit content
3. Download DOCX
`;

const App: React.FC = () => {
  const [markdown, setMarkdown] = useState<string>(DEFAULT_CONTENT);
  const [isProcessing, setIsProcessing] = useState(false);
  const [toast, setToast] = useState<ToastState>({ message: '', type: 'info', visible: false });

  // Stats for the footer
  const wordCount = markdown.split(/\s+/).filter(Boolean).length;
  const charCount = markdown.length;

  // Helper to show notifications
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type, visible: true });
    setTimeout(() => setToast(prev => ({ ...prev, visible: false })), 4000);
  };

  // --- Actions ---

  const handleUpload = (content: string) => {
    setMarkdown(content);
    showToast('File loaded successfully', 'success');
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setMarkdown(text);
      showToast('Content pasted from clipboard', 'success');
    } catch (err) {
      showToast('Failed to read clipboard', 'error');
    }
  };

  const handleUrlFetch = async (url: string) => {
    setIsProcessing(true);
    
    // 1. Validation
    let validUrl: URL;
    try {
      validUrl = new URL(url);
    } catch (e) {
      showToast('Invalid URL format. Please include http:// or https://', 'error');
      setIsProcessing(false);
      return;
    }

    try {
      const res = await fetch(url);
      
      // 2. HTTP Error handling
      if (!res.ok) {
        if (res.status === 404) throw new Error('File not found (404)');
        if (res.status === 403) throw new Error('Access denied (403)');
        throw new Error(`Server error: ${res.status}`);
      }

      // 3. Content Type Warning
      const contentType = res.headers.get('content-type');
      if (contentType && !contentType.includes('text') && !contentType.includes('json') && !contentType.includes('markdown')) {
         console.warn('Fetched content might not be text:', contentType);
      }

      const text = await res.text();
      setMarkdown(text);
      showToast('Content fetched successfully!', 'success');
    } catch (err: any) {
      console.error(err);
      let message = 'Failed to load URL.';
      
      // 4. Network/CORS handling
      if (err instanceof TypeError && err.message === 'Failed to fetch') {
        message = 'Network Error (CORS). Server blocked the request. Try a raw URL or paste manually.';
      } else if (err instanceof Error) {
        message = err.message;
      }

      showToast(message, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = async () => {
    if (!markdown.trim()) {
      showToast('Editor is empty!', 'error');
      return;
    }
    
    setIsProcessing(true);
    try {
      const blob = await generateDocxBlob(markdown);
      saveAs(blob, `document-${new Date().toISOString().slice(0,10)}.docx`);
      showToast('DOCX generated successfully', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to generate DOCX', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAiPolish = async () => {
    if (!markdown.trim()) return;

    setIsProcessing(true);
    try {
      const polished = await polishContent(markdown);
      setMarkdown(polished);
      showToast('Content polished by AI!', 'success');
    } catch (err) {
      showToast('AI Polish failed. Check API configuration.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 overflow-hidden">
      <Toolbar 
        onUpload={handleUpload}
        onPaste={handlePaste}
        onUrlFetch={handleUrlFetch}
        onDownload={handleDownload}
        onAiPolish={handleAiPolish}
        isProcessing={isProcessing}
      />

      {/* Main Split View */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        
        {/* Editor (Left) */}
        <div className="flex-1 flex flex-col border-r border-slate-200 bg-white min-h-[50vh] md:min-h-auto shadow-[inset_-1px_0_0_0_rgba(0,0,0,0.02)]">
          {/* Editor Header */}
          <div className="h-10 px-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between select-none">
             <div className="flex items-center gap-2">
                <div className="flex gap-1.5 group">
                    <div className="w-2.5 h-2.5 rounded-full bg-slate-300 group-hover:bg-red-400 transition-colors"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-slate-300 group-hover:bg-amber-400 transition-colors"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-slate-300 group-hover:bg-emerald-400 transition-colors"></div>
                </div>
                <span className="ml-3 text-xs font-semibold text-slate-600 tracking-wide">EDITOR</span>
             </div>
             <div className="flex items-center gap-3">
                <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">MARKDOWN</span>
             </div>
          </div>
          
          {/* Input Area */}
          <div className="flex-1 relative group">
            <textarea
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              className="absolute inset-0 w-full h-full p-6 font-mono text-sm leading-relaxed text-slate-700 bg-white resize-none focus:outline-none selection:bg-blue-100 placeholder:text-slate-300"
              placeholder="Start typing your markdown here..."
              spellCheck={false}
            />
          </div>

          {/* Editor Footer / Status Bar */}
          <div className="h-7 bg-white border-t border-slate-100 px-4 flex items-center justify-end gap-4 text-[10px] font-medium text-slate-400 select-none">
            <span className="hover:text-blue-600 transition-colors cursor-default">{wordCount} words</span>
            <span className="w-px h-3 bg-slate-200"></span>
            <span className="hover:text-blue-600 transition-colors cursor-default">{charCount} chars</span>
          </div>
        </div>

        {/* Preview (Right) */}
        <div className="flex-1 flex flex-col bg-slate-50/50 min-h-[50vh] md:min-h-auto">
          <div className="h-10 px-4 bg-slate-100 border-b border-slate-200 flex items-center justify-between select-none">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                Live Preview
            </span>
          </div>
          <div className="flex-1 p-8 overflow-y-auto prose prose-slate max-w-none prose-headings:font-semibold prose-a:text-primary hover:prose-a:text-blue-700 bg-slate-50/50 scroll-smooth">
             <ReactMarkdown remarkPlugins={[remarkGfm]}>
               {markdown}
             </ReactMarkdown>
          </div>
        </div>

        {/* Toast Notification */}
        {toast.visible && (
          <div className={`fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-xl text-sm font-medium animate-bounce-in z-50 flex items-center gap-2 border border-white/10 ${
            toast.type === 'error' ? 'bg-red-500 text-white' : 
            toast.type === 'success' ? 'bg-emerald-600 text-white' : 
            'bg-slate-800 text-white'
          }`}>
            <span>{toast.message}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;