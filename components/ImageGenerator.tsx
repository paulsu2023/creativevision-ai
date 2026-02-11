
import React, { useState, useRef, useCallback } from 'react';
import { geminiService } from '../services/geminiService';
import { ImageGenerationState, GenerationTask, AspectRatio, ImageSize, ImageConfig } from '../types';
import KeywordSelector from './KeywordSelector';

const ANGLES = [
  { id: 'front', label: '正面', desc: 'full front view, facing camera' },
  { id: 'side_5', label: '5% 侧面', desc: 'slight side view, 5 degree angle turn' },
  { id: 'side_45', label: '45% 侧面', desc: 'medium side view, 45 degree angle turn' },
  { id: 'back', label: '背面', desc: 'full back view, showing back details' },
  { id: 'side_back', label: '侧背面', desc: 'side-back view, highlighting hip and waist curves' },
];

const RATIOS: { id: AspectRatio; label: string; class: string }[] = [
  { id: '1:1', label: '1:1 方形', class: 'aspect-square' },
  { id: '3:4', label: '3:4 竖屏', class: 'aspect-[3/4]' },
  { id: '4:3', label: '4:3 横屏', class: 'aspect-[4/3]' },
  { id: '9:16', label: '9:16 全屏', class: 'aspect-[9/16]' },
  { id: '16:9', label: '16:9 宽屏', class: 'aspect-video' },
];

const RESOLUTIONS: { id: ImageSize; label: string }[] = [
  { id: '1K', label: '1K 标准' },
  { id: '2K', label: '2K 超清' },
  { id: '4K', label: '4K 极致' },
];

const ImageGenerator: React.FC = () => {
  const [state, setState] = useState<ImageGenerationState>({
    currentKeywords: [],
    currentImages: [],
    currentOptimizedPrompt: '',
    currentConfig: { aspectRatio: '3:4', imageSize: '2K' },
    tasks: [],
    isProcessingBatch: false,
    isOptimizing: false,
    error: null,
  });

  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [compareSelection, setCompareSelection] = useState<string[]>([]);
  const [isCompareMode, setIsCompareMode] = useState(false);
  const [sliderPos, setSliderPos] = useState(50);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
    
    setState(s => {
      const updatedImages = [...s.currentImages, ...results].slice(0, 2);
      return { ...s, currentImages: updatedImages };
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeCurrentImage = (index: number) => {
    setState(s => ({
      ...s,
      currentImages: s.currentImages.filter((_, i) => i !== index)
    }));
  };

  const addTask = (images: string[], keywords: string[], prompt: string, config: ImageConfig) => {
    const newTask: GenerationTask = {
      id: Math.random().toString(36).substr(2, 9),
      uploadedImages: [...images],
      keywords: [...keywords],
      optimizedPrompt: prompt,
      config: { ...config },
      status: 'pending',
      results: [],
      timestamp: Date.now(),
    };
    setState(s => ({ ...s, tasks: [...s.tasks, newTask] }));
  };

  const removeTask = (id: string) => {
    setState(s => ({ ...s, tasks: s.tasks.filter(t => t.id !== id) }));
  };

  const handleOptimize = async () => {
    if (state.currentKeywords.length === 0) return;
    setState(s => ({ ...s, isOptimizing: true, error: null }));
    try {
      const optimized = await geminiService.optimizePrompt(state.currentKeywords, state.currentImages.length > 0);
      setState(s => ({ ...s, currentOptimizedPrompt: optimized, isOptimizing: false }));
    } catch (err: any) {
      setState(s => ({ ...s, isOptimizing: false, error: err.message }));
    }
  };

  const runBatch = async () => {
    let currentTasks = [...state.tasks];
    if (currentTasks.length === 0 && (state.currentImages.length > 0 || state.currentKeywords.length > 0)) {
      const tempId = Math.random().toString(36).substr(2, 9);
      const tempTask: GenerationTask = {
        id: tempId,
        uploadedImages: [...state.currentImages],
        keywords: [...state.currentKeywords],
        optimizedPrompt: state.currentOptimizedPrompt,
        config: { ...state.currentConfig },
        status: 'pending',
        results: [],
        timestamp: Date.now(),
      };
      currentTasks = [tempTask];
      setState(s => ({ ...s, tasks: currentTasks }));
    }

    if (currentTasks.every(t => t.status === 'completed')) return;

    setState(s => ({ ...s, isProcessingBatch: true }));

    for (const task of currentTasks) {
      if (task.status === 'completed') continue;

      setState(s => ({
        ...s,
        tasks: s.tasks.map(t => t.id === task.id ? { ...t, status: 'processing' } : t)
      }));

      try {
        const promptBase = task.optimizedPrompt || task.keywords.join(', ');
        const generationPromises = ANGLES.map(angle => 
          geminiService.generateImage(promptBase, angle.desc, task.uploadedImages, task.config)
        );
        const results = await Promise.all(generationPromises);

        setState(s => ({
          ...s,
          tasks: s.tasks.map(t => t.id === task.id ? { ...t, status: 'completed', results } : t)
        }));
      } catch (err: any) {
        setState(s => ({
          ...s,
          tasks: s.tasks.map(t => t.id === task.id ? { ...t, status: 'error', error: err.message } : t)
        }));
      }
    }

    setState(s => ({ ...s, isProcessingBatch: false }));
  };

  const downloadImage = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const toggleCompare = (url: string) => {
    setCompareSelection(prev => {
      if (prev.includes(url)) return prev.filter(u => u !== url);
      if (prev.length >= 2) return [prev[1], url];
      return [...prev, url];
    });
  };

  const getAspectRatioClass = (ratio: AspectRatio) => {
    const found = RATIOS.find(r => r.id === ratio);
    return found ? found.class : 'aspect-[3/4]';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pb-20 relative">
      {/* 放大预览模态框 */}
      {previewImage && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-in fade-in duration-300"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-4xl w-full max-h-screen flex flex-col items-center gap-4" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => setPreviewImage(null)}
              className="absolute -top-12 right-0 p-2 text-white/70 hover:text-white transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <img 
              src={previewImage} 
              className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl border border-white/10 shadow-indigo-500/20" 
              alt="Preview" 
            />
            <div className="flex gap-4">
              <button 
                onClick={() => downloadImage(previewImage, `swimwear-preview-${Date.now()}.png`)}
                className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4-4m0 0L8 8m4-4v12" />
                </svg>
                下载此大图
              </button>
              <button 
                onClick={() => setPreviewImage(null)}
                className="px-8 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold transition-all"
              >
                返回
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 比较模态框 */}
      {isCompareMode && compareSelection.length === 2 && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-4 animate-in zoom-in duration-300"
          onClick={() => setIsCompareMode(false)}
        >
          <div className="relative max-w-4xl w-full flex flex-col items-center gap-6" onClick={e => e.stopPropagation()}>
            <div className="w-full flex justify-between items-center text-white px-2">
              <h3 className="font-black italic tracking-tighter text-xl uppercase">Differential Comparison</h3>
              <button onClick={() => setIsCompareMode(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="relative aspect-[3/4] w-full max-w-[500px] bg-slate-900 rounded-[32px] overflow-hidden shadow-2xl border border-white/10 group select-none">
              <img src={compareSelection[1]} className="absolute inset-0 w-full h-full object-cover" alt="Compare 2" />
              <div 
                className="absolute inset-y-0 left-0 overflow-hidden border-r-2 border-white/50" 
                style={{ width: `${sliderPos}%` }}
              >
                <img 
                  src={compareSelection[0]} 
                  className="absolute inset-0 object-cover h-full" 
                  style={{ width: '500px', maxWidth: 'none' }}
                  alt="Compare 1" 
                />
              </div>
              <input 
                type="range" 
                min="0" max="100" 
                value={sliderPos} 
                onChange={(e) => setSliderPos(Number(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
              />
              <div className="absolute top-0 bottom-0 pointer-events-none z-10" style={{ left: `${sliderPos}%` }}>
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h8M8 12h8m-8 5h8" />
                  </svg>
                </div>
              </div>
              <div className="absolute bottom-4 left-4 z-10 px-3 py-1 bg-black/60 backdrop-blur-md rounded-lg text-[10px] font-black text-white uppercase border border-white/10">Version A</div>
              <div className="absolute bottom-4 right-4 z-10 px-3 py-1 bg-black/60 backdrop-blur-md rounded-lg text-[10px] font-black text-white uppercase border border-white/10">Version B</div>
            </div>

            <div className="flex gap-4">
              <button onClick={() => setIsCompareMode(false)} className="px-10 py-3 bg-white text-black rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-slate-100 transition-all shadow-xl">
                关闭对比
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 左侧：配置与队列管理 */}
      <div className="space-y-6">
        <section className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold flex items-center space-x-2">
              <span className="p-1.5 bg-blue-500/20 text-blue-400 rounded-lg text-sm">款式配置</span>
              <span>单品视角与场景设置</span>
            </h2>
            <button 
              onClick={() => addTask(state.currentImages, state.currentKeywords, state.currentOptimizedPrompt, state.currentConfig)}
              disabled={state.currentImages.length === 0 && state.currentKeywords.length === 0}
              className="px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-xs font-bold rounded-lg border border-indigo-500/30 transition-all flex items-center space-x-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <span>添加到批量队列</span>
            </button>
          </div>

          {/* 画幅与画质配置 */}
          <div className="mb-6 p-4 bg-slate-950/50 rounded-xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">输出配置</label>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="text-[10px] text-slate-400 font-bold">画面比例</span>
                <div className="flex flex-wrap gap-2">
                  {RATIOS.map(ratio => (
                    <button
                      key={ratio.id}
                      onClick={() => setState(s => ({ ...s, currentConfig: { ...s.currentConfig, aspectRatio: ratio.id } }))}
                      className={`px-3 py-1.5 text-[10px] rounded-lg font-bold transition-all border ${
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

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="col-span-1 grid grid-cols-1 gap-2">
              <div 
                onClick={() => state.currentImages.length < 2 && fileInputRef.current?.click()}
                className={`relative aspect-square border-2 border-dashed border-slate-800 rounded-xl flex items-center justify-center cursor-pointer hover:bg-slate-800/50 transition-all overflow-hidden ${state.currentImages[0] ? 'border-none' : ''}`}
              >
                {state.currentImages[0] ? (
                  <>
                    <img src={state.currentImages[0]} className="w-full h-full object-cover" alt="View 1" />
                    <button 
                      onClick={(e) => { e.stopPropagation(); removeCurrentImage(0); }}
                      className="absolute top-1 right-1 w-5 h-5 bg-red-500/80 rounded-full text-white text-[10px] flex items-center justify-center hover:bg-red-600"
                    >×</button>
                  </>
                ) : (
                  <div className="text-center p-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-600 mx-auto mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-[10px] text-slate-500 font-bold uppercase">主图</span>
                  </div>
                )}
              </div>
              
              <div 
                onClick={() => state.currentImages.length < 2 && fileInputRef.current?.click()}
                className={`relative aspect-square border-2 border-dashed border-slate-800 rounded-xl flex items-center justify-center cursor-pointer hover:bg-slate-800/50 transition-all overflow-hidden ${state.currentImages[1] ? 'border-none' : ''}`}
              >
                {state.currentImages[1] ? (
                  <>
                    <img src={state.currentImages[1]} className="w-full h-full object-cover" alt="View 2" />
                    <button 
                      onClick={(e) => { e.stopPropagation(); removeCurrentImage(1); }}
                      className="absolute top-1 right-1 w-5 h-5 bg-red-500/80 rounded-full text-white text-[10px] flex items-center justify-center hover:bg-red-600"
                    >×</button>
                  </>
                ) : (
                  <div className="text-center p-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-700 mx-auto mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <span className="text-[9px] text-slate-600 font-bold uppercase">副图(如背面)</span>
                  </div>
                )}
              </div>
              <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" multiple className="hidden" />
            </div>

            <div className="col-span-2 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">智能优化器</span>
                <button onClick={handleOptimize} disabled={state.isOptimizing} className="text-[10px] text-indigo-400 font-bold hover:underline">根据关键词生成描述</button>
              </div>
              <textarea 
                className="w-full h-[142px] bg-slate-950/50 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="在此输入或优化描述。提示：同时提供正反面参考图能极大提升生成款式的准确度。"
                value={state.currentOptimizedPrompt}
                onChange={e => setState(s => ({ ...s, currentOptimizedPrompt: e.target.value }))}
              />
            </div>
          </div>

          <KeywordSelector 
            selectedKeywords={state.currentKeywords} 
            onKeywordsChange={kw => setState(s => ({ ...s, currentKeywords: kw }))} 
          />
        </section>

        {/* 任务队列显示 */}
        <section className="bg-slate-900/20 rounded-2xl border border-slate-800/50 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/40">
            <h3 className="text-sm font-bold text-slate-300 flex items-center space-x-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              <span>待处理队列 ({state.tasks.filter(t => t.status === 'pending').length})</span>
            </h3>
            {state.tasks.length > 0 && (
              <button onClick={() => setState(s => ({ ...s, tasks: [] }))} className="text-[10px] text-slate-500 hover:text-red-400 font-bold uppercase">清空队列</button>
            )}
          </div>
          
          <div className="max-h-[300px] overflow-y-auto p-4 space-y-2">
            {state.tasks.length === 0 ? (
              <div className="text-center py-10 text-slate-600 text-xs italic">队列为空，添加任务或直接点击生成</div>
            ) : (
              state.tasks.map(task => (
                <div key={task.id} className="flex items-center space-x-4 bg-slate-900/60 p-3 rounded-xl border border-slate-800 group">
                  <div className="flex -space-x-4 flex-shrink-0">
                    {task.uploadedImages.length > 0 ? (
                      task.uploadedImages.map((img, i) => (
                        <div key={i} className="w-10 h-10 rounded-lg bg-slate-950 overflow-hidden border border-slate-800 shadow-lg">
                          <img src={img} className="w-full h-full object-cover" />
                        </div>
                      ))
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-slate-950 flex items-center justify-center text-slate-800 text-lg border border-slate-800">?</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] text-slate-300 font-medium truncate">
                      {task.optimizedPrompt || task.keywords.join(', ') || '无关键词描述'}
                    </p>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                        task.status === 'completed' ? 'bg-green-500/10 text-green-500' :
                        task.status === 'processing' ? 'bg-blue-500/10 text-blue-500 animate-pulse' :
                        task.status === 'error' ? 'bg-red-500/10 text-red-500' : 'bg-slate-800 text-slate-500'
                      }`}>
                        {task.status}
                      </span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-bold">{task.config.aspectRatio} @ {task.config.imageSize}</span>
                    </div>
                  </div>
                  <button onClick={() => removeTask(task.id)} className="opacity-0 group-hover:opacity-100 p-2 text-slate-500 hover:text-red-400 transition-opacity">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <button
          onClick={runBatch}
          disabled={state.isProcessingBatch || (state.tasks.length === 0 && state.currentImages.length === 0 && state.currentKeywords.length === 0)}
          className="w-full py-5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-400 text-white rounded-2xl font-black text-lg shadow-2xl shadow-indigo-500/20 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center space-x-3"
        >
          {state.isProcessingBatch ? (
            <>
              <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>批量处理中...</span>
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span>{state.tasks.length > 0 ? `开始批量生成 (${state.tasks.length})` : '生成全角度大片'}</span>
            </>
          )}
        </button>
      </div>

      {/* 右侧：结果画廊 */}
      <div className="space-y-8 min-h-screen relative">
        <div className="bg-slate-950/50 rounded-3xl border border-slate-800/80 p-8 shadow-inner min-h-[800px]">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent italic">OUTPUT GALLERY</h2>
            
            {/* 对比状态指示 */}
            <div className="flex items-center gap-4">
               {compareSelection.length > 0 && (
                 <div className="flex items-center gap-3 bg-indigo-500/10 px-4 py-2 rounded-xl border border-indigo-500/20 animate-in fade-in slide-in-from-top-2">
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">已选择 {compareSelection.length}/2</span>
                    {compareSelection.length === 2 && (
                      <button 
                        onClick={() => setIsCompareMode(true)}
                        className="bg-indigo-500 hover:bg-indigo-400 text-white text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-tighter transition-all shadow-lg shadow-indigo-500/20"
                      >
                        开启对比
                      </button>
                    )}
                    <button onClick={() => setCompareSelection([])} className="text-slate-500 hover:text-white transition-colors">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                 </div>
               )}
               <div className="flex space-x-2">
                <div className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]"></div>
                <div className="w-2 h-2 rounded-full bg-slate-800"></div>
                <div className="w-2 h-2 rounded-full bg-slate-800"></div>
              </div>
            </div>
          </div>

          <div className="space-y-12">
            {state.tasks.filter(t => t.status !== 'pending' || t.results.length > 0).length === 0 && !state.isProcessingBatch ? (
              <div className="flex flex-col items-center justify-center py-32 text-slate-700 text-center space-y-6 animate-in fade-in zoom-in duration-1000">
                <div className="w-32 h-32 rounded-full bg-slate-900/50 flex items-center justify-center border border-slate-800/50">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="space-y-2">
                  <p className="text-xl font-black tracking-tighter text-slate-500 uppercase">Awaiting Rendering</p>
                  <p className="text-xs max-w-xs mx-auto leading-relaxed text-slate-600 font-medium">配置完成后点击生成，全视角时尚大片将按任务组在此呈现</p>
                </div>
              </div>
            ) : (
              state.tasks.filter(t => t.status !== 'pending').map((task, taskIdx) => (
                <div key={task.id} className="space-y-6 animate-in slide-in-from-right-8 duration-500">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div className="flex items-center space-x-4">
                      <span className="text-2xl font-black text-slate-800 italic">#{taskIdx + 1}</span>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Task Group</span>
                        <span className="text-[10px] text-slate-600 truncate max-w-[200px]">{task.optimizedPrompt || task.keywords.join(', ')}</span>
                      </div>
                    </div>
                    {task.status === 'processing' && (
                      <div className="flex items-center space-x-3 text-indigo-400 animate-pulse">
                        <div className="w-3 h-3 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-[10px] font-black uppercase">Rendering Angles...</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                       <span className="text-[9px] font-bold bg-slate-800 px-2 py-0.5 rounded text-slate-400">{task.config.aspectRatio}</span>
                       <span className="text-[9px] font-bold bg-slate-800 px-2 py-0.5 rounded text-slate-400">{task.config.imageSize}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    {task.status === 'processing' && task.results.length === 0 ? (
                      ANGLES.map(a => (
                        <div key={a.id} className={`${getAspectRatioClass(task.config.aspectRatio)} bg-slate-900 rounded-2xl border border-slate-800 flex flex-col items-center justify-center space-y-3 animate-pulse`}>
                          <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center">
                            <div className="w-3 h-3 border-2 border-slate-600 border-t-indigo-500 rounded-full animate-spin"></div>
                          </div>
                          <span className="text-[9px] font-bold text-slate-700 uppercase tracking-widest">{a.label}</span>
                        </div>
                      ))
                    ) : (
                      task.results.map((img, idx) => {
                        const isSelectedForCompare = compareSelection.includes(img);
                        return (
                          <div 
                            key={idx} 
                            className={`group relative ${getAspectRatioClass(task.config.aspectRatio)} rounded-2xl overflow-hidden border transition-all cursor-zoom-in ${
                              isSelectedForCompare ? 'border-indigo-500 ring-2 ring-indigo-500 shadow-lg shadow-indigo-500/20' : 'border-slate-800 shadow-xl'
                            }`}
                            onClick={() => setPreviewImage(img)}
                          >
                            <img src={img} className="w-full h-full object-cover" alt={ANGLES[idx].label} />
                            
                            {/* 对比选择按钮 */}
                            <button 
                              onClick={(e) => { e.stopPropagation(); toggleCompare(img); }}
                              className={`absolute top-2 right-2 p-1.5 rounded-lg border backdrop-blur-md transition-all z-10 ${
                                isSelectedForCompare 
                                  ? 'bg-indigo-500 border-indigo-400 text-white' 
                                  : 'bg-black/40 border-white/10 text-white opacity-0 group-hover:opacity-100'
                              }`}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                              </svg>
                            </button>

                            <div className="absolute top-3 left-3 px-2 py-0.5 bg-black/70 backdrop-blur-md rounded border border-white/10 text-[9px] font-black text-white uppercase tracking-tighter">
                              {ANGLES[idx].label}
                            </div>
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  downloadImage(img, `swimwear-${task.id}-${ANGLES[idx].id}.png`);
                                }}
                                className="w-full py-2 bg-white text-black rounded-lg text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-indigo-50"
                              >
                                Download
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 技术参数底栏 */}
        <div className="bg-slate-900/40 rounded-3xl border border-slate-800 p-8 flex flex-col md:flex-row md:items-center justify-between space-y-6 md:space-y-0">
          <div className="flex items-center space-x-6">
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-1">Engine</span>
              <span className="text-sm font-bold text-indigo-400">Nano Banana Pro (Gemini 3.0)</span>
            </div>
            <div className="w-px h-10 bg-slate-800"></div>
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-1">Dual-Vector Sync</span>
              <span className="text-sm font-bold text-green-400">Style Consistency Locked</span>
            </div>
          </div>
          <div className="text-[10px] text-slate-600 max-w-sm font-medium leading-relaxed italic">
            * 启用多参考图模式。系统将综合分析主图与副图的纹理、版型与细节，确保在所有商业视角中实现 100% 的款式还原。
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageGenerator;
