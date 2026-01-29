
import React from 'react';

interface CodeEditorProps {
  value: string;
  onChange?: (val: string) => void;
  label: string;
  placeholder?: string;
  readOnly?: boolean;
  language: 'javascript' | 'php';
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  value,
  onChange,
  label,
  placeholder,
  readOnly = false,
  language
}) => {
  return (
    <div className="flex flex-col h-full bg-slate-900/50 rounded-xl border border-slate-700 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 bg-slate-800/80 border-b border-slate-700">
        <span className="text-sm font-medium text-slate-300 flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${language === 'javascript' ? 'bg-yellow-400' : 'bg-indigo-400'}`}></div>
          {label}
        </span>
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-500/30"></div>
          <div className="w-3 h-3 rounded-full bg-yellow-500/30"></div>
          <div className="w-3 h-3 rounded-full bg-green-500/30"></div>
        </div>
      </div>
      <textarea
        className="flex-1 w-full p-4 bg-transparent code-font text-slate-200 resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all text-sm leading-relaxed"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        readOnly={readOnly}
        spellCheck={false}
      />
    </div>
  );
};
