
import React, { useState, useRef, useEffect } from 'react';
import { geminiService } from '../services/geminiService';
import { DetailImageState, DetailImageTask, DetailMode } from '../types';

const DetailImageGenerator: React.FC = () => {
  const [state, setState] = useState<DetailImageState>({
    sourceImage: null,
    userText: '',
    aiInstruction: '',
    mode: 'full',
    tasks: [],
    isAnalyzing: false,
    isProcessing: false,
    error: null,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-analyze when relevant state changes (with debounce)
  useEffect(() => {
    if (!state.sourceImage) return;
    
    const timeoutId = setTimeout(() => {
      handleAnalyze();
    }, 800);

    return () => clearTimeout(timeoutId);
  }, [state.sourceImage, state.userText, state.mode]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setState(s => ({ ...s, sourceImage: reader.result as string, tasks: [], aiInstruction: '' }));
    };
    reader.readAsDataURL(file);
    if (e.target) e.target.value = '';
  };

  const handleAnalyze = async () => {
    if (!state.sourceImage || state.isAnalyzing) return;
    
    setState(s => ({ ...s, isAnalyzing: true }));
    try {
      const instruction = await geminiService.analyzeDetailRequirement(
        state.sourceImage, 
        state.userText, 
        state.mode
      );
      setState(s => ({ ...s, aiInstruction: instruction, isAnalyzing: false }));
    } catch (err: any) {
      setState(s => ({ ...s, isAnalyzing: false, error: err.message }));
    }
  };

  const addTask = () => {
    if (!state.sourceImage) return;
    
    const newTask: DetailImageTask = {
      id: Math.random().toString(36).substr(2, 9),
      sourceImage: state.sourceImage,
      userText: state.userText,
      aiInstruction: state.aiInstruction,
      mode: state.mode,
      status: 'pending',
    };
    
    setState(s => ({ ...s, tasks: [newTask, ...s.tasks] }));
  };

  const runTasks = async () => {
    if (state.isProcessing) return;
    
    setState(s => ({ ...s, isProcessing: true }));
    const pendingTasks = state.tasks.filter(t => t.status === 'pending');
    
    for (const task of pendingTasks) {
      setState(s => ({
        ...s,
        tasks: s.tasks.map(t => t.id === task.id ? { ...t, status: 'processing' } : t)
      }));

      try {
        const result = await geminiService.generateDetailImage(task.aiInstruction, task.sourceImage);
        setState(s => ({
          ...s,
          tasks: s.tasks.map(t => t.id === task.id ? { ...t, status: 'completed', result } : t)
        }));
      } catch (err: any) {
        setState(s => ({
          ...s,
          tasks: s.tasks.map(t => t.id === task.id ? { ...t, status: 'error', error: err.message } : t)
        }));
      }
    }
    
    setState(s => ({ ...s, isProcessing: false }));
  };

  const downloadImage = (url: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `flat-lay-${state.mode}-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in duration-700">
      {/* Configuration Column */}
      <div className="space-y-6">
        <section className="bg-slate-900/40 p-8 rounded-3xl border border-slate-800 shadow-xl space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-3">
              <span className="p-2 bg-blue-500/20 text-blue-400 rounded-xl">Det</span>
              <span>细节图生成配置</span>
            </h2>
            <div className="flex items-center gap-2">
               <span className="px-2 py-0.5 bg-green-500/10 text-green-500 text-[10px] font-black rounded border border-green-500/20 uppercase tracking-tighter">唯一参考源锁定</span>
            </div>
          </div>

          {/* Source Image */}
          <div className="space-y-3">
            <label className="text-xs font-black text-slate-500 uppercase tracking-widest">01. 原始真人模特参考图</label>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`aspect-[3/4] max-w-[280px] mx-auto rounded-2xl border-2 border-dashed transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center group ${
                state.sourceImage ? 'border-blue-500/50 bg-blue-500/5' : 'border-slate-800 hover:border-slate-700 hover:bg-slate-800/30'
              }`}
            >
              {state.sourceImage ? (
                <img src={state.sourceImage} className="w-full h-full object-cover" alt="Source" />
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-slate-700 group-hover:text-slate-500 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="text-[10px] font-bold text-slate-600 uppercase">点击上传真人图</span>
                </>
              )}
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleUpload} />
            </div>
          </div>

          <div className="w-full h-px bg-slate-800/50"></div>

          {/* Mode Selection */}
          <div className="space-y-3">
             <label className="text-xs font-black text-slate-500 uppercase tracking-widest">02. 生成模式</label>
             <div className="flex gap-4">
                <button 
                  onClick={() => setState(s => ({ ...s, mode: 'full', userText: '' }))}
                  className={`flex-1 py-4 rounded-xl font-bold text-xs transition-all border ${state.mode === 'full' ? 'bg-blue-600 border-blue-500 text-white shadow-lg' : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'}`}
                >
                  全身平铺图
                </button>
                <button 
                  onClick={() => setState(s => ({ ...s, mode: 'detail' }))}
                  className={`flex-1 py-4 rounded-xl font-bold text-xs transition-all border ${state.mode === 'detail' ? 'bg-blue-600 border-blue-500 text-white shadow-lg' : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'}`}
                >
                  细节特写图
                </button>
             </div>
          </div>

          {/* User Input */}
          <div className={`space-y-3 transition-all duration-500 ${state.mode === 'detail' ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">03. 展示部位及强调内容</label>
              <span className="text-[9px] text-slate-600 italic">选中“细节特写”时生效</span>
            </div>
            <textarea 
              className="w-full h-24 bg-slate-950/50 border border-slate-800 rounded-2xl p-4 text-sm text-slate-300 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder={state.mode === 'full' ? '全身平铺模式下，AI 将自动处理完整版型...' : '例如：胸部褶皱特写、金属扣细节、杯垫结构...'}
              value={state.userText}
              onChange={e => setState(s => ({ ...s, userText: e.target.value }))}
              readOnly={state.mode === 'full'}
            />
          </div>

          {/* AI Analysis Area */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">04. AI 镜头渲染指令 (可手动调整)</label>
              {state.isAnalyzing && (
                <div className="flex items-center gap-2 text-blue-400">
                  <div className="w-2 h-2 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-[10px] font-bold uppercase">分析中</span>
                </div>
              )}
            </div>
            <textarea 
              className="w-full h-32 bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-xs text-slate-400 leading-relaxed font-mono resize-none focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="AI 将根据图片与模式自动生成专业的镜头语言指令..."
              value={state.aiInstruction}
              onChange={e => setState(s => ({ ...s, aiInstruction: e.target.value }))}
            />
          </div>
        </section>

        <div className="flex gap-4">
          <button
            onClick={addTask}
            disabled={!state.sourceImage || state.isAnalyzing}
            className="flex-1 py-5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl font-bold transition-all disabled:opacity-50"
          >
            加入生图队列
          </button>
          <button
            onClick={async () => {
              addTask();
              setTimeout(() => runTasks(), 100);
            }}
            disabled={state.isProcessing || !state.sourceImage || state.isAnalyzing}
            className="flex-[2] py-5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-2xl font-black text-lg shadow-xl shadow-blue-500/20 transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {state.isProcessing ? '渲染进行中...' : '开始渲染平铺图'}
          </button>
        </div>
      </div>

      {/* Result Column */}
      <div className="flex flex-col h-full space-y-6">
        <div className="bg-slate-950/50 rounded-[40px] border border-slate-800/80 p-8 flex-1 flex flex-col shadow-inner min-h-[700px]">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-black italic bg-gradient-to-r from-blue-400 to-slate-500 bg-clip-text text-transparent uppercase tracking-tighter">Flat-Lay Output</h2>
            <div className="flex gap-2 text-[10px] font-bold text-slate-600">
               <span className="px-2 py-1 bg-slate-900 rounded border border-slate-800">No Human Mode</span>
               <span className="px-2 py-1 bg-white text-black rounded border border-white font-black">White BG</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {state.tasks.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 space-y-8 animate-in fade-in duration-1000">
                <div className="w-56 h-56 rounded-full bg-slate-900/40 border-2 border-slate-800/50 flex items-center justify-center relative shadow-2xl shadow-blue-500/5">
                  <div className="absolute inset-0 rounded-full border border-blue-500/10 animate-ping"></div>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-24 h-24 text-slate-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-slate-500 uppercase tracking-widest">Ready to Deconstruct</h3>
                  <p className="text-xs text-slate-600 max-w-[320px] leading-relaxed font-medium mx-auto italic">
                    上传您的款式主图。系统将锁定服装款式作为【唯一参考】，通过逆向渲染生成无模特的专业平铺/细节大片。
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {state.tasks.map(task => (
                  <div key={task.id} className="bg-slate-900/40 rounded-3xl border border-slate-800 overflow-hidden animate-in slide-in-from-right-4 duration-500">
                    <div className="p-4 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`text-[8px] font-black px-2 py-0.5 rounded uppercase ${task.mode === 'full' ? 'bg-orange-500/20 text-orange-400' : 'bg-blue-500/20 text-blue-400'}`}>
                          {task.mode === 'full' ? '全身平铺' : '细节特写'}
                        </span>
                        <span className="text-[10px] font-black text-slate-500 uppercase truncate max-w-[150px]">{task.userText || 'Auto Analysis'}</span>
                      </div>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                        task.status === 'completed' ? 'bg-green-500/10 text-green-500' :
                        task.status === 'processing' ? 'bg-blue-500/10 text-blue-500 animate-pulse' :
                        'bg-slate-800 text-slate-500'
                      }`}>{task.status}</span>
                    </div>
                    <div className="p-6 flex gap-6">
                      <div className="w-24 aspect-[3/4] rounded-xl overflow-hidden border border-slate-800 shrink-0">
                         <img src={task.sourceImage} className="w-full h-full object-cover grayscale opacity-30" />
                      </div>
                      <div className="flex-1 flex items-center justify-center">
                        {task.status === 'completed' && task.result ? (
                          <div className="relative group aspect-square w-full max-w-[280px] rounded-2xl overflow-hidden border border-white/10 bg-white">
                            <img src={task.result} className="w-full h-full object-contain p-2" />
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-4">
                              <button 
                                onClick={() => downloadImage(task.result!)}
                                className="w-full py-2 bg-white text-black rounded-lg text-[10px] font-black uppercase hover:bg-blue-50 transition-colors shadow-xl"
                              >
                                下载高清图
                              </button>
                            </div>
                          </div>
                        ) : task.status === 'processing' ? (
                          <div className="flex flex-col items-center gap-4">
                            <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
                            <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest text-center">款式提取中...</span>
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-700 italic">在左侧队列中点击立即生成</div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Banner */}
        <div className="bg-blue-500/5 border border-blue-500/10 p-4 rounded-2xl flex items-start gap-4">
          <div className="p-2 bg-blue-500/20 rounded-lg">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0116 0z" />
            </svg>
          </div>
          <div>
            <h5 className="text-xs font-bold text-blue-300 italic tracking-tight uppercase">Vision Capture System • v2.1</h5>
            <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
              当前生图任务已锁定「唯一参考源」模式。AI 将从模特图中精确剥离产品版型，不再添加外部噪声。若效果仍有偏差，建议手动调整渲染指令中的镜头（Shot）与特写（Focus）参数。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DetailImageGenerator;
