
import React, { useState, useRef } from 'react';
import { geminiService } from '../services/geminiService';
import { MainImageState, HistoryItem, AspectRatio, ImageSize } from '../types';

const RATIOS: { id: AspectRatio; label: string; class: string }[] = [
  { id: '1:1', label: '1:1', class: 'aspect-square' },
  { id: '3:4', label: '3:4', class: 'aspect-[3/4]' },
  { id: '4:3', label: '4:3', class: 'aspect-[4/3]' },
  { id: '9:16', label: '9:16', class: 'aspect-[9/16]' },
  { id: '16:9', label: '16:9', class: 'aspect-video' },
];

const RESOLUTIONS: { id: ImageSize; label: string }[] = [
  { id: '1K', label: '1K' },
  { id: '2K', label: '2K' },
  { id: '4K', label: '4K' },
];

const MainImageGenerator: React.FC = () => {
  const [state, setState] = useState<MainImageState>({
    uploadedImages: [],
    userFocus: '',
    aiDescription: '',
    currentConfig: { aspectRatio: '3:4', imageSize: '2K' },
    generatedImage: null,
    history: [],
    isAnalyzing: false,
    isGenerating: false,
    error: null,
  });

  const [previewItem, setPreviewItem] = useState<HistoryItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const fileList = Array.from(files) as File[];
    const readers = fileList.map(file => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
    });

    const results = await Promise.all(readers);
    setState(s => ({ ...s, uploadedImages: [...s.uploadedImages, ...results].slice(0, 4) }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (index: number) => {
    setState(s => ({
      ...s,
      uploadedImages: s.uploadedImages.filter((_, i) => i !== index)
    }));
  };

  const handleAnalyze = async () => {
    if (state.uploadedImages.length === 0) return;
    setState(s => ({ ...s, isAnalyzing: true, error: null }));
    try {
      const description = await geminiService.describeImage(state.uploadedImages);
      // 在分析报告前增加默认提示语
      const prefix = "以参考图片作为图生图生成基础，仅参考人物姿势与整体构图，不复制原模特外观。\n\n";
      setState(s => ({ ...s, aiDescription: prefix + description, isAnalyzing: false }));
    } catch (err: any) {
      setState(s => ({ ...s, isAnalyzing: false, error: err.message }));
    }
  };

  const handleGenerate = async () => {
    if (state.uploadedImages.length === 0) return;
    setState(s => ({ ...s, isGenerating: true, error: null }));
    try {
      // 核心对接：将原始上传的图片 (state.uploadedImages) 和 AI 报告 (state.aiDescription) 一起发送
      const result = await geminiService.generateMainImage(state.aiDescription, state.userFocus, state.uploadedImages, state.currentConfig);
      const newHistoryItem: HistoryItem = {
        id: Math.random().toString(36).substr(2, 9),
        url: result,
        description: state.aiDescription,
        userFocus: state.userFocus,
        config: { ...state.currentConfig },
        timestamp: Date.now()
      };
      
      setState(s => ({ 
        ...s, 
        generatedImage: result, 
        history: [newHistoryItem, ...s.history],
        isGenerating: false 
      }));
    } catch (err: any) {
      setState(s => ({ ...s, isGenerating: false, error: err.message }));
    }
  };

  const downloadImage = (url: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `swimwear-main-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const loadFromHistory = (item: HistoryItem) => {
    setState(s => ({
      ...s,
      generatedImage: item.url,
      aiDescription: item.description,
      userFocus: item.userFocus,
      currentConfig: item.config || { aspectRatio: '3:4', imageSize: '2K' }
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getAspectRatioClass = (ratio: AspectRatio) => {
    const found = RATIOS.find(r => r.id === ratio);
    return found ? found.class : 'aspect-[3/4]';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pb-20 relative">
      {/* 预览模态框 */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4" onClick={() => setPreviewItem(null)}>
          <div className="relative max-w-4xl w-full flex flex-col items-center gap-6" onClick={e => e.stopPropagation()}>
            <img src={previewItem.url} className="max-h-[80vh] object-contain rounded-2xl shadow-2xl border border-white/10" alt="Preview" />
            <div className="bg-slate-900/80 backdrop-blur-md p-6 rounded-2xl border border-slate-700 w-full max-w-2xl space-y-3">
              <h3 className="text-indigo-400 font-bold text-sm uppercase tracking-widest">AI 生成记录分析</h3>
              <p className="text-xs text-slate-300 leading-relaxed italic line-clamp-3">"{previewItem.description}"</p>
              <div className="flex gap-4 pt-2">
                <button 
                  onClick={() => downloadImage(previewItem.url)}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all shadow-lg"
                >
                  下载大图
                </button>
                <button 
                  onClick={() => {
                    loadFromHistory(previewItem);
                    setPreviewItem(null);
                  }}
                  className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold transition-all"
                >
                  应用此配置
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 左侧：输入与配置 */}
      <div className="space-y-6">
        <section className="bg-slate-900/40 p-8 rounded-3xl border border-slate-800 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold flex items-center gap-3">
              <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl">01</span>
              <span>素材上传</span>
            </h2>
            <span className="text-xs text-slate-500 font-medium">支持多图识别款式 (最多4张)</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            {state.uploadedImages.map((img, i) => (
              <div key={i} className="group relative aspect-square rounded-2xl overflow-hidden border border-slate-700 bg-slate-800">
                <img src={img} className="w-full h-full object-cover" alt="Source" />
                <button 
                  onClick={() => removeImage(i)}
                  className="absolute top-2 right-2 w-6 h-6 bg-red-500/80 rounded-full text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >×</button>
              </div>
            ))}
            {state.uploadedImages.length < 4 && (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="aspect-square rounded-2xl border-2 border-dashed border-slate-800 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-800/50 transition-all text-slate-600 hover:text-slate-400"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span className="text-[10px] font-bold uppercase">添加参考图</span>
              </div>
            )}
            <input type="file" ref={fileInputRef} onChange={handleUpload} accept="image/*" multiple className="hidden" />
          </div>

          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-bold flex items-center gap-3">
                  <span className="p-1.5 bg-indigo-500/20 text-indigo-400 rounded-lg">02</span>
                  <span>客户重点</span>
                </h2>
              </div>
              <textarea 
                className="w-full h-24 bg-slate-950/50 border border-slate-800 rounded-2xl p-4 text-sm text-slate-300 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                placeholder="例如：强调泳衣的高腰剪裁，侧边绑带细节需要清晰展示..."
                value={state.userFocus}
                onChange={e => setState(s => ({ ...s, userFocus: e.target.value }))}
              />
            </div>

            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-bold flex items-center gap-3">
                  <span className="p-1.5 bg-indigo-500/20 text-indigo-400 rounded-lg">03</span>
                  <span>AI 智能视觉分析报告 (可手动调整)</span>
                </h2>
                <button 
                  onClick={handleAnalyze} 
                  disabled={state.isAnalyzing || state.uploadedImages.length === 0}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1 disabled:opacity-50"
                >
                  {state.isAnalyzing ? (
                    <span className="flex items-center gap-1"><div className="w-2 h-2 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div> 分析中...</span>
                  ) : '重新分析识别'}
                </button>
              </div>
              <div className="relative group">
                <textarea 
                  className="w-full h-40 bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-xs text-slate-400 leading-relaxed font-medium italic resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all border-l-4 border-l-indigo-500/30"
                  placeholder="点击生成分析报告以获取图片细节，您可以修改这些细节来引导生成结果..."
                  value={state.aiDescription}
                  onChange={e => setState(s => ({ ...s, aiDescription: e.target.value }))}
                />
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-[9px] px-2 py-1 bg-slate-800/80 rounded border border-slate-700 text-slate-500 font-bold">手动编辑模式</span>
                </div>
              </div>
              {!state.aiDescription && !state.isAnalyzing && state.uploadedImages.length > 0 && (
                <button 
                  onClick={handleAnalyze}
                  className="mt-3 w-full py-3 border border-indigo-500/30 text-indigo-400 rounded-xl text-xs font-bold hover:bg-indigo-500/10 transition-all flex items-center justify-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>生成分析报告并以此为基础制作图片</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-8 bg-slate-900/60 p-5 rounded-2xl border border-slate-800/50">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4">输出配置</h4>
             <div className="grid grid-cols-2 gap-4 mb-4">
               <div className="space-y-2">
                  <span className="text-[10px] text-slate-400 font-bold">画面比例</span>
                  <div className="flex flex-wrap gap-2">
                    {RATIOS.map(ratio => (
                      <button
                        key={ratio.id}
                        onClick={() => setState(s => ({ ...s, currentConfig: { ...s.currentConfig, aspectRatio: ratio.id } }))}
                        className={`px-2 py-1.5 text-[10px] rounded-lg font-bold transition-all border ${
                          state.currentConfig.aspectRatio === ratio.id
                            ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                            : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        {ratio.label}
                      </button>
                    ))}
                  </div>
               </div>
               <div className="space-y-2">
                  <span className="text-[10px] text-slate-400 font-bold">画质分辨率</span>
                  <div className="flex gap-2">
                    {RESOLUTIONS.map(res => (
                      <button
                        key={res.id}
                        onClick={() => setState(s => ({ ...s, currentConfig: { ...s.currentConfig, imageSize: res.id } }))}
                        className={`px-3 py-1.5 text-[10px] rounded-lg font-bold transition-all border ${
                          state.currentConfig.imageSize === res.id
                            ? 'bg-green-600 border-green-500 text-white shadow-lg shadow-green-500/20'
                            : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        {res.label}
                      </button>
                    ))}
                  </div>
               </div>
             </div>
          </div>
        </section>

        <button
          onClick={handleGenerate}
          disabled={state.isGenerating || state.uploadedImages.length === 0}
          className="w-full py-6 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-400 text-white rounded-3xl font-black text-xl shadow-2xl shadow-indigo-500/30 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-4"
        >
          {state.isGenerating ? (
            <>
              <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>正在生成商业主图大片...</span>
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0116 0z" />
              </svg>
              <span>{state.generatedImage ? '调整并重新生成' : '立即生成大片'}</span>
            </>
          )}
        </button>
      </div>

      {/* 右侧：结果画廊 */}
      <div className="space-y-6 flex flex-col h-full">
        <div className="bg-slate-950/50 rounded-[40px] border border-slate-800/80 p-10 flex-1 flex flex-col shadow-inner">
          <div className="flex items-center justify-between mb-10">
            <h2 className="text-2xl font-black italic bg-gradient-to-r from-white to-slate-500 bg-clip-text text-transparent uppercase tracking-tighter">Rendered Output</h2>
            <div className="flex gap-2">
              <div className={`w-3 h-3 rounded-full transition-all duration-1000 ${state.isAnalyzing ? 'bg-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.5)] animate-pulse' : 'bg-slate-800'}`}></div>
              <div className={`w-3 h-3 rounded-full transition-all duration-1000 ${state.isGenerating ? 'bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.5)] animate-pulse' : 'bg-slate-800'}`}></div>
              <div className={`w-3 h-3 rounded-full transition-all duration-1000 ${state.generatedImage ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.5)]' : 'bg-slate-800'}`}></div>
            </div>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center">
            {state.generatedImage ? (
              <div className={`group relative w-full max-w-[380px] rounded-[32px] overflow-hidden shadow-2xl border border-white/5 animate-in zoom-in-95 duration-700 ${getAspectRatioClass(state.currentConfig.aspectRatio)}`}>
                <img src={state.generatedImage} className="w-full h-full object-cover cursor-zoom-in" alt="Final" onClick={() => setPreviewItem(state.history[0])} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all flex flex-col justify-end p-8">
                  <div className="bg-white/10 backdrop-blur-xl p-6 rounded-2xl border border-white/10 space-y-4">
                    <p className="text-white font-bold text-center text-sm">AI 已完成高审美容人渲染</p>
                    <button 
                      onClick={() => downloadImage(state.generatedImage!)}
                      className="w-full py-3 bg-white text-black rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-50 transition-colors shadow-lg"
                    >
                      保存至本地
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-12 space-y-8 animate-in fade-in duration-1000">
                <div className="w-48 h-48 rounded-full bg-slate-900/40 border-2 border-slate-800/50 flex items-center justify-center relative shadow-2xl shadow-indigo-500/5">
                  <div className="absolute inset-0 rounded-full border border-indigo-500/10 animate-ping"></div>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-20 h-20 text-slate-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-slate-500 uppercase tracking-widest">Awaiting Concept</h3>
                  <p className="text-xs text-slate-600 max-w-[280px] leading-relaxed font-medium mx-auto">
                    上传您的原始参考图，系统将自动识别并执行「防侵权模特重塑」任务，输出专属的商业主图。
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 历史浏览记录 */}
        {state.history.length > 0 && (
          <div className="bg-slate-900/40 rounded-3xl border border-slate-800 p-6 shadow-lg">
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center justify-between">
              <span>历史生成记录 ({state.history.length})</span>
              <button 
                onClick={() => { if(confirm('确定要清空所有生成记录吗？')) setState(s => ({ ...s, history: [] })); }} 
                className="text-slate-600 hover:text-red-400 font-bold uppercase text-[9px]"
              >
                清空记录
              </button>
            </h3>
            <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-5 gap-3 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
              {state.history.map((item, idx) => (
                <div 
                  key={item.id} 
                  className={`group relative ${item.config?.aspectRatio ? getAspectRatioClass(item.config.aspectRatio) : 'aspect-[3/4]'} rounded-lg overflow-hidden border transition-all cursor-pointer hover:scale-105 ${item.url === state.generatedImage ? 'border-indigo-500 ring-2 ring-indigo-500/30 ring-offset-2 ring-offset-slate-900' : 'border-slate-800 opacity-60 hover:opacity-100'}`}
                  onClick={() => setPreviewItem(item)}
                >
                  <img src={item.url} className="w-full h-full object-cover" alt={`History ${idx}`} />
                  <div className="absolute inset-0 bg-indigo-600/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MainImageGenerator;
