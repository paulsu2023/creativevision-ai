
import React, { useState, useRef, useEffect } from 'react';
import { geminiService } from '../services/geminiService';
import { RecolorState, RecolorTask } from '../types';

const RecolorGenerator: React.FC = () => {
  const [state, setState] = useState<RecolorState>({
    sourceImage: null,
    patternImage: null,
    intermediate3DImage: null,
    aiInstruction: '',
    tasks: [],
    isGenerating3D: false,
    isAnalyzing: false,
    isProcessing: false,
    error: null,
  });

  const sourceInputRef = useRef<HTMLInputElement>(null);
  const patternInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = (type: 'source' | 'pattern') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setState(s => ({
        ...s,
        [type === 'source' ? 'sourceImage' : 'patternImage']: result,
        intermediate3DImage: null,
        aiInstruction: '',
        error: null
      }));
    };
    reader.readAsDataURL(file);
    if (e.target) e.target.value = '';
  };

  /**
   * Complete Analysis Workflow: Pattern -> 3D Asset -> Mapping Analysis
   */
  const handleStartAnalysis = async () => {
    if (!state.sourceImage || !state.patternImage || state.isGenerating3D || state.isAnalyzing) return;

    setState(s => ({ ...s, isGenerating3D: true, error: null, aiInstruction: '', intermediate3DImage: null }));
    
    try {
      // Step 1: Pattern to 3D Front View (Enabled Color Vibrancy Logic)
      const garment3D = await geminiService.generateGarment3DView(state.patternImage);
      
      setState(s => ({ ...s, isGenerating3D: false, intermediate3DImage: garment3D, isAnalyzing: true }));
      
      // Step 2: Mapping Analysis with Brightness Anchor
      const instruction = await geminiService.analyzeRecolorRequirement(state.sourceImage, garment3D);
      
      setState(s => ({ ...s, aiInstruction: instruction, isAnalyzing: false }));
    } catch (err: any) {
      setState(s => ({ ...s, isGenerating3D: false, isAnalyzing: false, error: err.message }));
    }
  };

  const addTask = () => {
    if (!state.sourceImage || !state.patternImage || !state.intermediate3DImage) return;

    const newTask: RecolorTask = {
      id: Math.random().toString(36).substr(2, 9),
      sourceImage: state.sourceImage,
      patternImage: state.patternImage,
      intermediate3DImage: state.intermediate3DImage,
      aiInstruction: state.aiInstruction,
      status: 'pending',
      timestamp: Date.now(),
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
        const result = await geminiService.recolorImage(task.sourceImage, task.intermediate3DImage, task.aiInstruction);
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
    link.download = `recolored-3d-asset-${Date.now()}.png`;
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
              <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl">RC</span>
              <span>套图调色重构</span>
            </h2>
            <div className="flex items-center gap-2">
               <span className="px-2 py-0.5 bg-yellow-500/10 text-yellow-500 text-[10px] font-black rounded border border-yellow-500/20 uppercase tracking-tighter">色彩亮度锚定 v2.0</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            <div className="space-y-3">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">01. 原始真人图</label>
              <div 
                onClick={() => sourceInputRef.current?.click()}
                className={`aspect-[3/4] rounded-2xl border-2 border-dashed transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center group ${
                  state.sourceImage ? 'border-indigo-500/50 bg-indigo-500/5' : 'border-slate-800 hover:border-slate-700 hover:bg-slate-800/30'
                }`}
              >
                {state.sourceImage ? (
                  <img src={state.sourceImage} className="w-full h-full object-cover" alt="Source" />
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-slate-700 group-hover:text-slate-500 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-[10px] font-bold text-slate-600 uppercase text-center font-black">点击上传真人模特</span>
                  </>
                )}
                <input type="file" ref={sourceInputRef} className="hidden" accept="image/*" onChange={handleUpload('source')} />
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">02. 花色/参考图</label>
              <div 
                onClick={() => patternInputRef.current?.click()}
                className={`aspect-[3/4] rounded-2xl border-2 border-dashed transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center group ${
                  state.patternImage ? 'border-purple-500/50 bg-purple-500/5' : 'border-slate-800 hover:border-slate-700 hover:bg-slate-800/30'
                }`}
              >
                {state.patternImage ? (
                  <img src={state.patternImage} className="w-full h-full object-cover" alt="Pattern" />
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-slate-700 group-hover:text-slate-500 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343" />
                    </svg>
                    <span className="text-[10px] font-bold text-slate-600 uppercase text-center font-black">点击上传款式/面料</span>
                  </>
                )}
                <input type="file" ref={patternInputRef} className="hidden" accept="image/*" onChange={handleUpload('pattern')} />
              </div>
            </div>
          </div>

          <button 
            onClick={handleStartAnalysis}
            disabled={!state.sourceImage || !state.patternImage || state.isGenerating3D || state.isAnalyzing}
            className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl font-black text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {state.isGenerating3D ? (
              <><div className="w-4 h-4 border-3 border-slate-500 border-t-indigo-500 rounded-full animate-spin"></div> 正在生成正面高亮 3D 资产...</>
            ) : state.isAnalyzing ? (
              <><div className="w-4 h-4 border-3 border-slate-500 border-t-indigo-500 rounded-full animate-spin"></div> 正在锁定色彩亮度并分析映射...</>
            ) : (
              <><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>第一步：AI 色彩映射分析</>
            )}
          </button>

          <div className="w-full h-px bg-slate-800/50"></div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
            <div className="space-y-3">
               <label className="text-xs font-black text-slate-500 uppercase tracking-widest">03. 3D 资产 (高明度色彩源)</label>
               <div className="aspect-[3/4] bg-slate-950/50 rounded-2xl border border-slate-800 overflow-hidden flex items-center justify-center">
                  {state.intermediate3DImage ? (
                    <img src={state.intermediate3DImage} className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-[10px] text-slate-700 uppercase italic">等待资产预生成...</span>
                  )}
               </div>
            </div>
            <div className="space-y-3">
               <label className="text-xs font-black text-slate-500 uppercase tracking-widest">AI 色彩保真映射指令</label>
               <textarea 
                 className="w-full h-44 bg-slate-950/50 border border-slate-800 rounded-2xl p-4 text-[10px] text-slate-400 leading-relaxed font-mono resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500"
                 placeholder="AI 将强制锁定 Image 2 的色彩明度，防止映射后变暗..."
                 value={state.aiInstruction}
                 onChange={e => setState(s => ({ ...s, aiInstruction: e.target.value }))}
               />
            </div>
          </div>

          <div className="bg-slate-900/60 p-6 rounded-2xl border border-slate-800/50 space-y-4">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">亮度锁死核心算法</h4>
            <div className="grid grid-cols-1 gap-2 text-[10px] text-slate-400">
              <div className="flex items-center gap-2 italic font-medium"><span className="text-yellow-500">✔</span> 色彩明度与饱和度 1:1 基于 03 图锁定</div>
              <div className="flex items-center gap-2 italic font-medium"><span className="text-yellow-500">✔</span> 严禁将 01 图的背景/暗部阴影叠加到衣服</div>
              <div className="flex items-center gap-2 italic font-medium"><span className="text-yellow-500">✔</span> 仅使用 01 图的物理褶皱，不使用其光照强度</div>
            </div>
          </div>
        </section>

        <button
          onClick={async () => {
            addTask();
            setTimeout(() => runTasks(), 100);
          }}
          disabled={state.isProcessing || !state.intermediate3DImage || state.isAnalyzing}
          className="w-full py-5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white rounded-2xl font-black text-lg shadow-xl shadow-indigo-500/20 transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {state.isProcessing ? '色彩保真渲染中...' : '第二步：开始保真映射 (锁定明度)'}
        </button>
      </div>

      <div className="flex flex-col h-full space-y-6">
        <div className="bg-slate-950/50 rounded-[40px] border border-slate-800/80 p-8 flex-1 flex flex-col shadow-inner min-h-[700px]">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-black italic bg-gradient-to-r from-indigo-400 to-slate-500 bg-clip-text text-transparent uppercase tracking-tighter text-right">High Vibrancy Output</h2>
            <div className="flex gap-2">
              <div className={`w-3 h-3 rounded-full transition-all duration-1000 ${state.isGenerating3D ? 'bg-orange-500 animate-pulse' : 'bg-slate-800'}`}></div>
              <div className={`w-3 h-3 rounded-full transition-all duration-1000 ${state.isProcessing ? 'bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)] animate-pulse' : 'bg-slate-800'}`}></div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {state.tasks.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 space-y-8 animate-in fade-in duration-1000">
                <div className="w-56 h-56 rounded-full bg-slate-900/40 border-2 border-slate-800/50 flex items-center justify-center relative shadow-2xl shadow-indigo-500/5">
                  <div className="absolute inset-0 rounded-full border border-indigo-500/10 animate-ping"></div>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-24 h-24 text-slate-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-slate-500 uppercase tracking-widest">Brightness Anchor Active</h3>
                  <p className="text-xs text-slate-600 max-w-[320px] leading-relaxed font-medium mx-auto italic">
                    上传素材并开始分析。系统将启用色彩保真算法，确保最终成品与 3D 资产具有完全一致的色彩亮度。
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {state.tasks.map(task => (
                  <div key={task.id} className="bg-slate-900/40 rounded-3xl border border-slate-800 overflow-hidden animate-in slide-in-from-right-4 duration-500">
                    <div className="p-4 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black px-2 py-0.5 rounded uppercase bg-yellow-500/20 text-yellow-500 tracking-tighter">色彩亮度 100% 锁死</span>
                      </div>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                        task.status === 'completed' ? 'bg-green-500/10 text-green-500' :
                        task.status === 'processing' ? 'bg-indigo-500/10 text-indigo-500 animate-pulse' :
                        task.status === 'error' ? 'bg-red-500/10 text-red-500' : 'bg-slate-800 text-slate-500'
                      }`}>{task.status}</span>
                    </div>
                    <div className="p-6 flex gap-6">
                      <div className="flex flex-col gap-2 w-24 shrink-0">
                         <div className="aspect-[3/4] rounded-lg overflow-hidden border border-slate-800 grayscale opacity-40">
                            <img src={task.sourceImage} className="w-full h-full object-cover" />
                         </div>
                         <div className="aspect-[3/4] rounded-lg overflow-hidden border border-slate-800 ring-1 ring-yellow-500/50">
                            <img src={task.intermediate3DImage} className="w-full h-full object-contain bg-white" />
                         </div>
                      </div>
                      <div className="flex-1 flex items-center justify-center">
                        {task.status === 'completed' && task.result ? (
                          <div className="relative group aspect-[3/4] w-full max-w-[320px] rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                            <img src={task.result} className="w-full h-full object-cover" />
                          </div>
                        ) : task.status === 'processing' ? (
                          <div className="flex flex-col items-center gap-4">
                            <div className="w-10 h-10 border-4 border-yellow-500/20 border-t-yellow-500 rounded-full animate-spin"></div>
                            <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest text-center">色彩保真计算中...</span>
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-700 italic">在左侧队列中点击开始</div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-yellow-500/5 border border-yellow-500/10 p-4 rounded-2xl flex items-start gap-4">
          <div className="p-2 bg-yellow-500/20 rounded-lg">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0116 0z" />
            </svg>
          </div>
          <div>
            <h5 className="text-xs font-bold text-yellow-300 italic tracking-tight uppercase">Brightness Anchor Tech • v2.0</h5>
            <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
              针对色彩发暗的问题，v2.0 强制将 Image 02 的颜色定义为“固有色”。系统在映射时会主动检测并抑制 Image 01 中的灰度干扰，确保成品颜色呈现出通透感。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecolorGenerator;
