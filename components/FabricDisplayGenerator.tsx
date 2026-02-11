
import React, { useState, useRef } from 'react';
import { geminiService } from '../services/geminiService';
import { FabricDisplayState } from '../types';

const FabricDisplayGenerator: React.FC = () => {
  const [state, setState] = useState<FabricDisplayState>({
    refImage: null,
    productImage: null,
    userText: '',
    generatedImage: null,
    isGenerating: false,
    error: null,
  });

  const refInputRef = useRef<HTMLInputElement>(null);
  const productInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = (type: 'ref' | 'product') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setState(s => ({
        ...s,
        [type === 'ref' ? 'refImage' : 'productImage']: result,
        error: null
      }));
    };
    reader.readAsDataURL(file);
    if (e.target) e.target.value = '';
  };

  const handleGenerate = async () => {
    if (!state.refImage || !state.productImage) return;

    setState(s => ({ ...s, isGenerating: true, error: null }));
    try {
      const result = await geminiService.generateFabricDisplay(state.refImage, state.productImage, state.userText);
      setState(s => ({ ...s, generatedImage: result, isGenerating: false }));
    } catch (err: any) {
      setState(s => ({ ...s, isGenerating: false, error: err.message }));
    }
  };

  const downloadImage = () => {
    if (!state.generatedImage) return;
    const link = document.createElement('a');
    link.href = state.generatedImage;
    link.download = `fabric-display-${Date.now()}.png`;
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
              <span className="p-2 bg-teal-500/20 text-teal-400 rounded-xl">FB</span>
              <span>布料特性配置</span>
            </h2>
            <div className="flex items-center gap-2">
               <span className="px-2 py-0.5 bg-teal-500/10 text-teal-500 text-[10px] font-black rounded border border-teal-500/20 uppercase tracking-tighter">物理特性迁移 v1.0</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            <div className="space-y-3">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">01. 场景/姿势参考图</label>
              <div 
                onClick={() => refInputRef.current?.click()}
                className={`aspect-[3/4] rounded-2xl border-2 border-dashed transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center group ${
                  state.refImage ? 'border-indigo-500/50 bg-indigo-500/5' : 'border-slate-800 hover:border-slate-700 hover:bg-slate-800/30'
                }`}
              >
                {state.refImage ? (
                  <img src={state.refImage} className="w-full h-full object-cover" alt="Reference" />
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-slate-700 group-hover:text-slate-500 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-[10px] font-bold text-slate-600 uppercase text-center font-black px-4">上传参考图(定义姿势/环境)</span>
                  </>
                )}
                <input type="file" ref={refInputRef} className="hidden" accept="image/*" onChange={handleUpload('ref')} />
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">02. 本款产品/布料图</label>
              <div 
                onClick={() => productInputRef.current?.click()}
                className={`aspect-[3/4] rounded-2xl border-2 border-dashed transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center group ${
                  state.productImage ? 'border-teal-500/50 bg-teal-500/5' : 'border-slate-800 hover:border-slate-700 hover:bg-slate-800/30'
                }`}
              >
                {state.productImage ? (
                  <img src={state.productImage} className="w-full h-full object-cover" alt="Product" />
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-slate-700 group-hover:text-slate-500 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.183.394l-1.154.908a2 2 0 01-3.041-2.257l.09-.306a2 2 0 00-.103-1.588L.55 12.001a2 2 0 01.371-2.434l.271-.271a2 2 0 00.586-1.414V5.001a2 2 0 012-2h15a2 2 0 012 2v2.882a2 2 0 00.586 1.414l.271.271a2 2 0 01.371 2.434l-.091.366a2 2 0 00-.103 1.588l.09.306a2 2 0 01-3.041 2.257l-1.154-.908z" />
                    </svg>
                    <span className="text-[10px] font-bold text-slate-600 uppercase text-center font-black px-4">上传产品图(定义布料/细节)</span>
                  </>
                )}
                <input type="file" ref={productInputRef} className="hidden" accept="image/*" onChange={handleUpload('product')} />
              </div>
            </div>
          </div>

          <div className="space-y-3">
             <label className="text-xs font-black text-slate-500 uppercase tracking-widest">03. 文字需求与注意事项</label>
             <textarea 
               className="w-full h-32 bg-slate-950/50 border border-slate-800 rounded-2xl p-4 text-sm text-slate-300 resize-none focus:outline-none focus:ring-1 focus:ring-teal-500"
               placeholder="例如：强调面料的高光质感，增加真丝的垂坠感模拟，背景保持简约。或者说明布料的弹性特性..."
               value={state.userText}
               onChange={e => setState(s => ({ ...s, userText: e.target.value }))}
             />
          </div>

          <div className="bg-slate-900/60 p-6 rounded-2xl border border-slate-800/50 space-y-4">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">布料增强管线配置</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[10px] text-slate-400">
              <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-teal-500"></div> 织物密度检测与还原</div>
              <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-teal-500"></div> 动态垂坠重力模拟</div>
              <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-teal-500"></div> 表面粗糙度(Roughness)控制</div>
              <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-teal-500"></div> 宏观印花比例锁死</div>
            </div>
          </div>
        </section>

        <button
          onClick={handleGenerate}
          disabled={state.isGenerating || !state.refImage || !state.productImage}
          className="w-full py-6 bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-500 hover:to-indigo-500 text-white rounded-3xl font-black text-xl shadow-2xl shadow-teal-500/20 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-4"
        >
          {state.isGenerating ? (
            <>
              <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>正在计算布料物理特性...</span>
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
              </svg>
              <span>生成布料展示大片</span>
            </>
          )}
        </button>
      </div>

      {/* Result Column */}
      <div className="flex flex-col h-full space-y-6">
        <div className="bg-slate-950/50 rounded-[40px] border border-slate-800/80 p-10 flex-1 flex flex-col shadow-inner min-h-[700px]">
          <div className="flex items-center justify-between mb-10">
            <h2 className="text-2xl font-black italic bg-gradient-to-r from-teal-400 to-slate-500 bg-clip-text text-transparent uppercase tracking-tighter">Fabric Fidelity Render</h2>
            <div className="flex gap-2">
              <div className={`w-3 h-3 rounded-full transition-all duration-1000 ${state.isGenerating ? 'bg-teal-500 shadow-[0_0_15px_rgba(20,184,166,0.5)] animate-pulse' : 'bg-slate-800'}`}></div>
              <div className={`w-3 h-3 rounded-full transition-all duration-1000 ${state.generatedImage ? 'bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.5)]' : 'bg-slate-800'}`}></div>
            </div>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center">
            {state.generatedImage ? (
              <div className="group relative aspect-[3/4] w-full max-w-[420px] rounded-[32px] overflow-hidden shadow-2xl border border-white/5 animate-in zoom-in-95 duration-700">
                <img src={state.generatedImage} className="w-full h-full object-cover" alt="Fabric Render Result" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all flex flex-col justify-end p-10">
                  <div className="bg-white/10 backdrop-blur-xl p-6 rounded-2xl border border-white/10 space-y-4">
                    <p className="text-white font-bold text-center text-sm">面料特性映射已完成</p>
                    <button 
                      onClick={downloadImage}
                      className="w-full py-4 bg-white text-black rounded-xl font-black text-xs uppercase tracking-widest hover:bg-teal-50 transition-colors shadow-lg"
                    >
                      下载 8K 超清展示图
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-12 space-y-8 animate-in fade-in duration-1000">
                <div className="w-56 h-56 rounded-full bg-slate-900/40 border-2 border-slate-800/50 flex items-center justify-center relative shadow-2xl shadow-teal-500/5">
                  <div className="absolute inset-0 rounded-full border border-teal-500/10 animate-ping"></div>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-24 h-24 text-slate-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.183.394l-1.154.908a2 2 0 01-3.041-2.257l.09-.306a2 2 0 00-.103-1.588L.55 12.001a2 2 0 01.371-2.434l.271-.271a2 2 0 00.586-1.414V5.001a2 2 0 012-2h15a2 2 0 012 2v2.882a2 2 0 00.586 1.414l.271.271a2 2 0 01.371 2.434l-.091.366a2 2 0 00-.103 1.588l.09.306a2 2 0 01-3.041 2.257l-1.154-.908z" />
                  </svg>
                </div>
                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-slate-500 uppercase tracking-widest">Awaiting Fabric Analysis</h3>
                  <p className="text-xs text-slate-600 max-w-[320px] leading-relaxed font-medium mx-auto italic">
                    上传场景参考与布料原图。AI 将识别织物的微观物理特征，并根据参考图的骨架进行“布料级”重塑渲染。
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Warning Banner */}
        <div className="bg-teal-500/5 border border-teal-500/10 p-4 rounded-2xl flex items-start gap-4">
          <div className="p-2 bg-teal-500/20 rounded-lg text-teal-400">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0116 0z" />
            </svg>
          </div>
          <div>
            <h5 className="text-xs font-bold text-teal-300 italic tracking-tight uppercase">Physique & Fiber Tech • v1.1</h5>
            <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
              为了确保布料的高还原度，请务必在【布料图】中提供清晰、无遮挡、光线充足的样板。系统将以此图为最高物理基准，忽略场景参考图中的原始服装材质。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FabricDisplayGenerator;
