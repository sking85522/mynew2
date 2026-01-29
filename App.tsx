
import React, { useState, useCallback, useRef, useMemo } from 'react';
import { 
  Code2, 
  Upload, 
  Download, 
  FileCode, 
  FolderOpen, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  ChevronRight,
  Sparkles,
  Zap,
  Github,
  Trash2,
  Copy,
  Check,
  AlertTriangle,
  Info
} from 'lucide-react';
import JSZip from 'jszip';
import { CodeEditor } from './components/CodeEditor';
import { convertNodeFileToPhp } from './services/geminiService';
import { ProjectFile } from './types';

const App: React.FC = () => {
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedFile = files.find(f => f.path === selectedFilePath);

  // Stats calculation
  const stats = useMemo(() => {
    const total = files.length;
    const completed = files.filter(f => f.status === 'completed').length;
    const errors = files.filter(f => f.status === 'error').length;
    const pending = files.filter(f => f.status === 'pending').length;
    const converting = files.filter(f => f.status === 'converting').length;
    return { total, completed, errors, pending, converting };
  }, [files]);

  const handleZipUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const zip = new JSZip();
      const content = await zip.loadAsync(file);
      const extractedFiles: ProjectFile[] = [];
      const promises: Promise<void>[] = [];

      content.forEach((path, zipEntry) => {
        if (!zipEntry.dir && !path.includes('node_modules') && !path.includes('.git')) {
          const extension = path.split('.').pop()?.toLowerCase();
          const validExtensions = ['js', 'ts', 'tsx', 'jsx', 'json'];
          
          if (extension && validExtensions.includes(extension)) {
            promises.push(
              zipEntry.async('text').then((textContent) => {
                extractedFiles.push({
                  path,
                  name: path.split('/').pop() || path,
                  originalContent: textContent,
                  convertedContent: null,
                  status: 'pending'
                });
              })
            );
          }
        }
      });

      await Promise.all(promises);

      setFiles(extractedFiles);
      if (extractedFiles.length > 0) {
        setSelectedFilePath(extractedFiles[0].path);
      }
    } catch (error) {
      console.error("Error loading ZIP:", error);
      alert("Failed to read the ZIP file. Please ensure it is a valid ZIP.");
    }
  };

  const convertBatch = async () => {
    if (files.length === 0 || isProcessing) return;
    
    setIsProcessing(true);
    setProgress(0);

    const updatedFiles = [...files];
    
    for (let i = 0; i < updatedFiles.length; i++) {
      const file = updatedFiles[i];
      if (file.status === 'completed') {
        setProgress(((i + 1) / updatedFiles.length) * 100);
        continue;
      }

      try {
        updatedFiles[i] = { ...file, status: 'converting' };
        setFiles([...updatedFiles]);

        const phpCode = await convertNodeFileToPhp(file.path, file.originalContent);
        
        updatedFiles[i] = { 
          ...file, 
          status: 'completed', 
          convertedContent: phpCode 
        };
      } catch (err: any) {
        updatedFiles[i] = { 
          ...file, 
          status: 'error', 
          error: err.message || 'Conversion failed' 
        };
      }
      
      setFiles([...updatedFiles]);
      setProgress(((i + 1) / updatedFiles.length) * 100);
      
      // Small delay to avoid aggressive rate limiting
      await new Promise(r => setTimeout(r, 500));
    }

    setIsProcessing(false);
  };

  const handleDownload = async () => {
    const zip = new JSZip();
    files.forEach(file => {
      const phpPath = file.path.replace(/\.(ts|tsx|jsx|js)$/, '.php');
      zip.file(phpPath, file.convertedContent || file.originalContent);
    });
    
    const content = await zip.generateAsync({ type: "blob" });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(content);
    link.download = "converted_php_project.zip";
    link.click();
  };

  const handleCopy = () => {
    if (selectedFile?.convertedContent) {
      navigator.clipboard.writeText(selectedFile.convertedContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
              <Code2 className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">Node<span className="text-indigo-500">2</span>PHP <span className="text-xs font-normal text-slate-500 ml-2">Project Converter</span></h1>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 transition-all"
            >
              <Upload className="w-4 h-4" />
              Upload ZIP
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleZipUpload} 
              accept=".zip" 
              className="hidden" 
            />
            {stats.completed > 0 && (
              <button 
                onClick={handleDownload}
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-xl border border-emerald-500/20 transition-all"
              >
                <Download className="w-4 h-4" />
                Download ({stats.completed})
              </button>
            )}
            <a href="https://github.com" target="_blank" className="p-2 text-slate-400 hover:text-white transition-colors">
              <Github className="w-5 h-5" />
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar / File Explorer */}
        <aside className="w-72 border-r border-slate-800 bg-slate-900/20 flex flex-col overflow-hidden">
          {/* Stats Bar */}
          {files.length > 0 && (
            <div className="grid grid-cols-2 gap-px bg-slate-800 border-b border-slate-800">
              <div className="bg-slate-900/40 p-3 text-center">
                <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Completed</div>
                <div className="text-lg font-bold text-emerald-500">{stats.completed}</div>
              </div>
              <div className="bg-slate-900/40 p-3 text-center">
                <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Errors</div>
                <div className="text-lg font-bold text-red-500">{stats.errors}</div>
              </div>
            </div>
          )}

          <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/40">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <FolderOpen className="w-3.5 h-3.5" />
              Files ({files.length})
            </span>
            {files.length > 0 && (
              <button onClick={() => { setFiles([]); setSelectedFilePath(null); }} className="text-slate-500 hover:text-red-400 p-1">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {files.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-6 text-center space-y-4">
                <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700/50">
                  <Upload className="w-8 h-8 text-slate-600" />
                </div>
                <p className="text-sm text-slate-500">Upload a Node.js project (ZIP) to get started</p>
              </div>
            ) : (
              files.map(file => (
                <button
                  key={file.path}
                  onClick={() => setSelectedFilePath(file.path)}
                  className={`w-full group flex items-center gap-2 px-3 py-2 text-xs rounded-lg transition-all border ${
                    selectedFilePath === file.path 
                      ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30' 
                      : 'text-slate-400 border-transparent hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  <div className="relative">
                    <FileCode className={`w-4 h-4 shrink-0 ${file.status === 'completed' ? 'text-emerald-500' : file.status === 'error' ? 'text-red-500' : 'text-slate-500'}`} />
                    {file.status === 'error' && <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border border-slate-900" />}
                  </div>
                  <span className="truncate flex-1 text-left">{file.path}</span>
                  {file.status === 'converting' && <Loader2 className="w-3 h-3 animate-spin text-indigo-500" />}
                  {file.status === 'completed' && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                  {file.status === 'error' && <XCircle className="w-3 h-3 text-red-500" />}
                </button>
              ))
            )}
          </div>

          <div className="p-4 border-t border-slate-800 bg-slate-900/40">
            <button
              disabled={files.length === 0 || isProcessing}
              onClick={convertBatch}
              className="w-full py-2.5 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-500/10 transition-all active:scale-95"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing ({stats.completed + stats.errors}/{stats.total})
                </>
              ) : stats.errors > 0 ? (
                <>
                  <RotateCcw className="w-4 h-4" />
                  Retry Errors
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Convert Project
                </>
              )}
            </button>
            {isProcessing && (
              <div className="mt-3">
                <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                  <span>Progress</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-indigo-500 transition-all duration-300" 
                    style={{ width: `${progress}%` }} 
                  />
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Editor Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-slate-950">
          {!selectedFilePath ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
              <div className="relative mb-8">
                <div className="absolute inset-0 bg-indigo-500 blur-3xl opacity-20"></div>
                <div className="relative p-8 bg-slate-900 rounded-[2.5rem] border border-slate-800 shadow-2xl">
                  <Zap className="w-16 h-16 text-indigo-500 mb-4 mx-auto" />
                  <h2 className="text-2xl font-bold text-white mb-2">Project Loaded</h2>
                  <p className="text-slate-400 max-w-md">Click "Convert Project" to start the intelligent migration using Gemini 3.</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="p-4 bg-slate-900/50 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`px-2 py-1 text-[10px] font-bold rounded-md uppercase tracking-wider ${
                    selectedFile?.status === 'error' ? 'bg-red-500/20 text-red-400' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {selectedFile?.status === 'error' ? 'Failed' : selectedFilePath.split('.').pop()}
                  </div>
                  <h3 className="text-sm font-medium text-slate-200 truncate max-w-xs">{selectedFilePath}</h3>
                </div>
                <div className="flex items-center gap-2">
                  {selectedFile?.status === 'error' && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 text-red-400 text-xs font-semibold rounded-lg border border-red-500/20">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Conversion Failed
                    </div>
                  )}
                  {selectedFile?.convertedContent && (
                    <button 
                      onClick={handleCopy}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 rounded-lg transition-all active:scale-95"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy PHP'}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 overflow-hidden">
                <div className="h-full border-r border-slate-800 overflow-hidden">
                  <CodeEditor 
                    label="Node.js Source"
                    language="javascript"
                    value={selectedFile?.originalContent || ''}
                    readOnly
                  />
                </div>
                <div className="h-full overflow-hidden relative">
                  {selectedFile?.status === 'error' ? (
                    <div className="absolute inset-0 z-10 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-8">
                      <div className="max-w-md w-full p-6 bg-slate-900 border border-red-500/30 rounded-2xl shadow-2xl flex flex-col gap-4 animate-in zoom-in-95 duration-200">
                        <div className="flex items-center gap-3 text-red-500">
                          <XCircle className="w-6 h-6" />
                          <h4 className="font-bold text-lg">Translation Error</h4>
                        </div>
                        <p className="text-slate-300 text-sm leading-relaxed">
                          Gemini was unable to translate this file. This usually happens if the file is too large or contains unsupported syntax.
                        </p>
                        <div className="p-3 bg-red-500/5 rounded-xl border border-red-500/10 text-xs font-mono text-red-400 break-words">
                          {selectedFile.error}
                        </div>
                        <button 
                          onClick={() => convertBatch()} 
                          className="mt-2 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold rounded-xl border border-slate-700 transition-colors"
                        >
                          Retry Conversion
                        </button>
                      </div>
                    </div>
                  ) : null}
                  <CodeEditor 
                    label="PHP Translated"
                    language="php"
                    value={selectedFile?.convertedContent || (selectedFile?.status === 'converting' ? '/* Translating... */' : '/* Awaiting translation... */')}
                    readOnly
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer Info */}
      <div className="h-10 border-t border-slate-800 bg-slate-900/80 flex items-center justify-between px-6">
        <div className="flex items-center gap-4 text-[10px] text-slate-500 uppercase font-bold tracking-widest">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-indigo-500" />
            Model: Gemini 3 Flash
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            PHP 8.2 Standard
          </div>
        </div>
        {stats.errors > 0 && !isProcessing && (
          <div className="flex items-center gap-2 text-red-400 text-xs animate-pulse">
            <Info className="w-3.5 h-3.5" />
            Attention: {stats.errors} file(s) failed during conversion
          </div>
        )}
      </div>

      {/* Global Progress Bar */}
      {isProcessing && (
        <div className="fixed bottom-0 left-0 right-0 h-1 bg-indigo-500/10 z-[100]">
          <div 
            className="h-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)] transition-all duration-500" 
            style={{ width: `${progress}%` }} 
          />
        </div>
      )}
    </div>
  );
};

// Simplified Lucide icon replacement since RotateCcw wasn't imported initially
const RotateCcw = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
);

export default App;
