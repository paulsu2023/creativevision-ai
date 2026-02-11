
import React, { useState, useRef } from 'react';
import { geminiService } from '../services/geminiService';
import { SpiralDetailState } from '../types';

const SpiralDetailGenerator: React.FC = () => {
  const [state, setState] = useState<SpiralDetailState>({
    personImage: null,
    materialImage: null,
    specialFabric: '',
    generatedImage: null,
    isGenerating: false,
    error: null,
  });

  const personInputRef = useRef<HTMLInputElement>(null);
  const materialInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (type: 'person' | 'material') => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setState(s => ({
        ...s,
        [type === 'person' ? 'personImage' : 'materialImage']: result
      }));
    };
    reader.readAsDataURL(file);
    if (e.target) e.target.value = '';
  };

  const handleGenerate = async () => {
    if (!state.personImage) return;

    setState(s => ({ ...s, isGenerating: true, error: null }));
    try {
      const result = await geminiService.generateSpiralDetail(state.personImage, state.materialImage, state.specialFabric);
      setState(s => ({ ...s, generatedImage: result, isGenerating: false }));
    } catch (err: any) {
      setState(s => ({ ...s, isGenerating: false, error: err.message }));
    }
  };

  const downloadImage = () => {
    if (!state.generatedImage) return;
    const link = document.createElement('a');
    link.href = state.generatedImage;
    link.download = `spiral-detail-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* 输入区域 */}
      <div className="space-y-6">
        <section className="bg-slate-900/40 p-8 rounded-3xl border border-slate-800 shadow-xl space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-3">
              <span className="p-2 bg-purple-500/20 text-purple-400 rounded-xl">In</span>
              <span>素材准备</span>
            </h2>
            <span className="text-xs text-slate-500 font-medium italic">融合真人着装与原始面料质感</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* 真人图上传 */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-500 uppercase tracking-[0.15em]">01. 原始真人图</label>
                <span className="text-[10px] bg-red-500/10 text-red-500 px-1.5 py-0.5 rounded font-bold uppercase">必填</span>
              </div>
              <div 
                onClick={() => personInputRef.current?.click()}
                className={`aspect-[3/4] rounded-2xl border-2 border-dashed transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center group ${
                  state.personImage ? 'border-indigo-500/50' : 'border-slate-800 hover:border-slate-700 hover:bg-slate-800/30'
                }`}
              >
                {state.personImage ? (
                  <img src={state.personImage} className="w-full h-full object-cover" alt="Person" />
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-slate-700 group-hover:text-slate-500 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <span className="text-[10px] font-bold text-slate-600 uppercase">点击上传真人效果图</span>
                  </>
                )}
                <input type="file" ref={personInputRef} className="hidden" accept="image/*" onChange={handleFileChange('person')} />
              </div>
            </div>

            {/* 材质图上传 */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-500 uppercase tracking-[0.15em]">02. 产品材质图</label>
                <span className="text-[10px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase">选填</span>
              </div>
              <div 
                onClick={() => materialInputRef.current?.click()}
                className={`aspect-[3/4] rounded-2xl border-2 border-dashed transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center group relative ${
                  state.materialImage ? 'border-purple-500/50' : 'border-slate-800 hover:border-slate-700 hover:bg-slate-800/30'
                }`}
              >
                {state.materialImage ? (
                  <>
                    <img src={state.materialImage} className="w-full h-full object-cover" alt="Material" />
                    <button 
                      onClick={(e) => { e.stopPropagation(); setState(s => ({ ...s, materialImage: null })); }}
                      className="absolute top-2 right-2 w-6 h-6 bg-red-500 rounded-full text-white text-xs flex items-center justify-center"
                    >×</button>
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-slate-700 group-hover:text-slate-500 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                    </svg>
                    <span className="text-[10px] font-bold text-slate-600 uppercase text-center px-4">点击上传面料细节图<br/>(可选)</span>
                  </>
                )}
                <input type="file" ref={materialInputRef} className="hidden" accept="image/*" onChange={handleFileChange('material')} />
              </div>
            </div>
          </div>

          {/* 特殊面料输入 */}
          <div className="space-y-3">
             <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-500 uppercase tracking-[0.15em]">03. 特殊面料描述</label>
                <span className="text-[10px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded font-bold uppercase">选填</span>
              </div>
              <textarea 
                className="w-full h-24 bg-slate-950/50 border border-slate-800 rounded-2xl p-4 text-sm text-slate-300 resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                placeholder="在此输入面料关键词，例如：高光泽丝绸、复古粗花呢、哑光尼龙、珠光珠片..."
                value={state.specialFabric}
                onChange={e => setState(s => ({ ...s, specialFabric: e.target.value }))}
              />
          </div>

          <div className="bg-slate-950/50 p-6 rounded-2xl border border-slate-800/50 space-y-4">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">渲染管线配置</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                <span>保持印花结构完整</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                <span>织物纹理微距渲染</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <div className="w-1.5 h-1.5 rounded-full bg-purple-500"></div>
                <span>动态螺旋褶皱模拟</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                <span>影棚柔和光影追踪</span>
              </div>
            </div>
          </div>
        </section>

        <button
          onClick={handleGenerate}
          disabled={state.isGenerating || !state.personImage}
          className="w-full py-6 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-3xl font-black text-xl shadow-2xl shadow-purple-500/20 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-4"
        >
          {state.isGenerating ? (
            <>
              <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>正在模拟螺旋动态渲染...</span>
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>立即生成螺旋细节大片</span>
            </>
          )}
        </button>

        {state.error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-2xl text-xs font-medium text-center">
            {state.error}
          </div>
        )}
      </div>

      {/* 结果显示 */}
      <div className="flex flex-col h-full">
        <div className="bg-slate-950/50 rounded-[40px] border border-slate-800/80 p-10 flex-1 flex flex-col shadow-inner min-h-[600px]">
          <div className="flex items-center justify-between mb-10">
            <h2 className="text-2xl font-black italic bg-gradient-to-r from-purple-400 to-slate-500 bg-clip-text text-transparent uppercase tracking-tighter">Spiral Detail Shot</h2>
            <div className="flex gap-2">
              <div className={`w-3 h-3 rounded-full transition-all duration-1000 ${state.isGenerating ? 'bg-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.5)] animate-pulse' : 'bg-slate-800'}`}></div>
              <div className={`w-3 h-3 rounded-full transition-all duration-1000 ${state.generatedImage ? 'bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.5)]' : 'bg-slate-800'}`}></div>
            </div>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center">
            {state.generatedImage ? (
              <div className="group relative aspect-square w-full max-w-[450px] rounded-[32px] overflow-hidden shadow-2xl border border-white/5 animate-in zoom-in-95 duration-700">
                <img src={state.generatedImage} className="w-full h-full object-cover" alt="Spiral Result" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all flex flex-col justify-end p-10">
                  <div className="bg-white/10 backdrop-blur-xl p-6 rounded-2xl border border-white/10 space-y-6">
                    <div className="space-y-1">
                      <p className="text-white font-bold text-sm">织物螺旋微距拍摄已完成</p>
                      <p className="text-[10px] text-white/50 italic">8K Resolution • Macro Engine • Soft Studio Light</p>
                    </div>
                    <button 
                      onClick={downloadImage}
                      className="w-full py-4 bg-white text-black rounded-xl font-black text-xs uppercase tracking-widest hover:bg-purple-50 transition-colors shadow-lg"
                    >
                      下载高清大片
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-12 space-y-8 animate-in fade-in duration-1000">
                <div className="w-56 h-56 rounded-full bg-slate-900/40 border-2 border-slate-800/50 flex items-center justify-center relative shadow-2xl shadow-purple-500/5">
                  <div className="absolute inset-0 rounded-full border border-purple-500/10 animate-spin-slow">
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-4 h-4 bg-purple-500 rounded-full shadow-[0_0_20px_rgba(168,85,247,1)]"></div>
                  </div>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-24 h-24 text-slate-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </div>
                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-slate-500 uppercase tracking-widest">Awaiting Simulation</h3>
                  <p className="text-xs text-slate-600 max-w-[320px] leading-relaxed font-medium mx-auto">
                    上传真人图与材质参考，AI 将模拟面料的高级旋转褶皱效果，并还原真实的微观纤维纹理。
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-10 border-t border-slate-800 pt-10 grid grid-cols-3 gap-8">
             <div className="text-center space-y-1">
               <span className="block text-[9px] font-black text-slate-600 uppercase">Aspect</span>
               <span className="block text-xs font-bold text-slate-400">1:1 Square</span>
             </div>
             <div className="text-center space-y-1">
               <span className="block text-[9px] font-black text-slate-600 uppercase">Engine</span>
               <span className="block text-xs font-bold text-slate-400">Nano Macro</span>
             </div>
             <div className="text-center space-y-1">
               <span className="block text-[9px] font-black text-slate-600 uppercase">Focus</span>
               <span className="block text-xs font-bold text-slate-400">Center Swirl</span>
             </div>
          </div>
        </div>
      </div>
      
      <style>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 8s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default SpiralDetailGenerator;
