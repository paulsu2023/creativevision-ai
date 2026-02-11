
import React, { useState } from 'react';
import { KEYWORD_LIBRARY } from '../constants';

interface KeywordSelectorProps {
  onKeywordsChange: (keywords: string[]) => void;
  selectedKeywords: string[];
}

const KeywordSelector: React.FC<KeywordSelectorProps> = ({ onKeywordsChange, selectedKeywords }) => {
  const [activeCategoryId, setActiveCategoryId] = useState(KEYWORD_LIBRARY[0].id);

  const toggleKeyword = (keyword: string) => {
    const nextKeywords = selectedKeywords.includes(keyword)
      ? selectedKeywords.filter(k => k !== keyword)
      : [...selectedKeywords, keyword];
    onKeywordsChange(nextKeywords);
  };

  const activeCategory = KEYWORD_LIBRARY.find(c => c.id === activeCategoryId);

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
      <div className="flex border-b border-slate-800">
        {KEYWORD_LIBRARY.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategoryId(cat.id)}
            className={`px-6 py-4 text-sm font-medium transition-colors relative ${
              activeCategoryId === cat.id ? 'text-indigo-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {cat.label}
            {activeCategoryId === cat.id && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500"></div>
            )}
          </button>
        ))}
      </div>

      <div className="p-6 space-y-6">
        {activeCategory?.subcategories.map((sub) => (
          <div key={sub.id} className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">{sub.label}</h4>
            <div className="flex flex-wrap gap-2">
              {sub.keywords.map((kw) => {
                const isSelected = selectedKeywords.includes(kw);
                return (
                  <button
                    key={kw}
                    onClick={() => toggleKeyword(kw)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-200 border ${
                      isSelected
                        ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400'
                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    {kw}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {selectedKeywords.length > 0 && (
        <div className="p-4 bg-slate-950/50 border-t border-slate-800 flex flex-wrap gap-2 items-center">
          <span className="text-xs font-bold text-slate-500 uppercase mr-2">已选择:</span>
          {selectedKeywords.map(kw => (
            <span key={kw} className="inline-flex items-center space-x-1 px-2 py-1 bg-slate-800 rounded text-xs text-slate-300 border border-slate-700">
              <span>{kw}</span>
              <button onClick={() => toggleKeyword(kw)} className="text-slate-500 hover:text-red-400 ml-1">×</button>
            </span>
          ))}
          <button 
            onClick={() => onKeywordsChange([])}
            className="text-xs text-slate-500 hover:text-slate-300 ml-auto underline"
          >
            清空全部
          </button>
        </div>
      )}
    </div>
  );
};

export default KeywordSelector;
