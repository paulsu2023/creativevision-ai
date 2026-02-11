
import React, { useState, useRef } from 'react';
import { geminiService } from '../services/geminiService';
import { SkinOptimizationState } from '../types';

const SKIN_TONES = [
  { id: 'sunkissed', label: '日晒感肤色', value: 'Sunkissed skin' },
  { id: 'bronzed', label: '古铜光泽', value: 'Bronzed glow' },
  { id: 'golden_tan', label: '黄金小麦色', value: 'Golden tan' },
  { id: 'warm_olive', label: '暖色橄榄调', value: 'Warm olive undertone' },
];

const LIGHT_OPTIONS = [
  { id: 'high_contrast', label: '高对比度', value: 'High contrast' },
  { id: 'harsh_sunlight', label: '烈日阳光', value: 'Harsh sunlight' },
  { id: 'top_lighting', label: '顶置直射光', value: 'Direct top lighting' },
  { id: 'rim_lighting', label: '边缘逆光', value: 'Rim lighting' },
];

const TEXTURE_OPTIONS = [
  { id: 'oiled', label: '抹油亮肤', value: 'Oiled skin' },
  { id: 'silky', label: '丝滑触感', value: 'Silky smooth texture' },
  { id: 'hyper_realistic', label: '超写实细节', value: 'Hyper-realistic skin details' },
];

const SHAPE_OPTIONS = [
  { id: 'chiseled', label: '精雕锁骨', value: 'Chiseled collarbone' },
  { id: 'defined', label: '形体勾勒', value: 'Defined physique' },
  { id: 'muscles', label: '肌肉轮廓', value: 'Contoured muscles' },
];

const ModelSkinOptimizer: React.FC = () => {
  const [state, setState] = useState<SkinOptimizationState>({
    sourceImage: null,
    referenceImages: [],
    selectedTone: SKIN_TONES[0].value,
    selectedLight: LIGHT_OPTIONS[0].value,
    selectedTexture: TEXTURE_OPTIONS[0].value,
    selectedShape: SHAPE_OPTIONS[0].value,
    generatedImage: null,
    isProcessing: false,
    isAnalyzingRefs: false,
    error: null,
  });

  const sourceFileInputRef = useRef<HTMLInputElement>(null);
  const refFileInputRef = useRef<HTMLInputElement>(null);

  const handleSourceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setState(s => ({ ...s, sourceImage: reader.result as string, generatedImage: null }));
    };
    reader.readAsDataURL(file);
    if (e.target) e.target.value = '';
  };

  const handleReferenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
    setState(s => ({ 
      ...s, 
      referenceImages: [...s.referenceImages, ...results].slice(0, 2) 
    }));
    if (refFileInputRef.current) refFileInputRef.current.value = '';
  };

  const removeReference = (index: number) => {
    setState(s => ({
      ...s,
      referenceImages: s.referenceImages.filter((_, i) => i !== index)
    }));
  };

  const handleAnalyzeRefs = async () => {
    if (state.referenceImages.length === 0) return;
    
    setState(s => ({ ...s, isAnalyzingRefs: true, error: null }));
    try {
      const recommendation = await geminiService.analyzeSkinReferences(state.referenceImages);
      setState(s => ({
        ...s,
        selectedTone: recommendation.tone,
        selectedLight: recommendation.light,
        selectedTexture: recommendation.texture,
        selectedShape: recommendation.shape,
        isAnalyzingRefs: false
      }));
    } catch (err: any) {
      setState(s => ({ ...s, isAnalyzingRefs: false, error: err.message }));
    }
  };

  const handleOptimize = async () => {
    if (!state.sourceImage) return;

    setState(s => ({ ...s, isProcessing: true, error: null }));
    try {
      // 关键改进：将 referenceImages 一并传入，让 AI 看到真实的目标肤色
      const result = await geminiService.optimizeSkin(
        state.sourceImage,
        state.selectedTone,
        state.selectedLight,
        state.selectedTexture,
        state.selectedShape,
        state.referenceImages
      );
      setState(s => ({ ...s, generatedImage: result, isProcessing: false }));
    } catch (err: any) {
      setState(s => ({ ...s, isProcessing: false, error: err.message }));
    }
  };

  const downloadImage = () => {
    if (!state.generatedImage) return;
    const link = document.createElement('a');
    link.href = state.generatedImage;
    link.download = `skin-optimized-${Date.now()}.png`;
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
              <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl">Opt</span>
              <span>优化配置</span>
            </h2>
            <div className="flex items-center gap-2">
               <span className="px-2 py-0.5 bg-green-500/10 text-green-500 text-[10px] font-black rounded border border-green-500/20 uppercase">款式锁定</span>
               <span className="px-2 py-0.5 bg-blue-500/10 text-blue-500 text-[10px] font-black rounded border border-blue-500/20 uppercase">纯白底模式</span>
            </div>
          </div>

          {/* Reference Images Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">01. 肤色/光影参考 (上传 1-2 张)</label>
              {state.referenceImages.length > 0 && (
                <button 
                  onClick={handleAnalyzeRefs}
                  disabled={state.isAnalyzingRefs}
                  className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-1 rounded border border-indigo-500/20 hover:bg-indigo-500/20 transition-all font-bold flex items-center gap-2"
                >
                  {state.isAnalyzingRefs ? (
                    <><div className="w-2 h-2 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div> 分析中</>
                  ) : '智能提取配置'}
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {state.referenceImages.map((img, i) => (
                <div key={i} className="group relative aspect-square rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 shadow-lg">
                  <img src={img} className="w-full h-full object-cover" alt={`Reference ${i}`} />
                  <button 
                    onClick={() => removeReference(i)}
                    className="absolute top-2 right-2 w-6 h-6 bg-red-500/80 rounded-full text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >×</button>
                </div>
              ))}
              {state.referenceImages.length < 2 && (
                <div 
                  onClick={() => refFileInputRef.current?.click()}
                  className="aspect-square rounded-2xl border-2 border-dashed border-slate-800 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-800/50 transition-all text-slate-600 hover:text-slate-400"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span className="text-[10px] font-bold uppercase text-center">上传肤色参考图</span>
                </div>
              )}
            </div>
            <input type="file" ref={refFileInputRef} onChange={handleReferenceUpload} accept="image/*" multiple className="hidden" />
          </div>

          <div className="w-full h-px bg-slate-800/50"></div>

          {/* Source Image Section */}
          <div className="space-y-3">
            <label className="text-xs font-black text-slate-500 uppercase tracking-widest">02. 待处理商业原片 (将自动转换为白底)</label>
            <div 
              onClick={() => sourceFileInputRef.current?.click()}
              className={`aspect-[3/4] max-w-[280px] mx-auto rounded-2xl border-2 border-dashed transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center group ${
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
                  <span className="text-[10px] font-bold text-slate-600 uppercase">点击上传原始主图</span>
                </>
              )}
              <input type="file" ref={sourceFileInputRef} className="hidden" accept="image/*" onChange={handleSourceUpload} />
            </div>
          </div>

          {/* Controls */}
          <div className="space-y-8">
            {/* Skin Tone */}
            <div className="space-y-3">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">03. 肤色重塑 (Skin Tone)</label>
              <div className="grid grid-cols-2 gap-2">
                {SKIN_TONES.map(tone => (
                  <button
                    key={tone.id}
                    onClick={() => setState(s => ({ ...s, selectedTone: tone.value }))}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all border ${
                      state.selectedTone === tone.value 
                        ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20' 
                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    {tone.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Light Option */}
            <div className="space-y-3">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">04. 光影控制 (Lighting)</label>
              <div className="grid grid-cols-2 gap-2">
                {LIGHT_OPTIONS.map(light => (
                  <button
                    key={light.id}
                    onClick={() => setState(s => ({ ...s, selectedLight: light.value }))}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all border ${
                      state.selectedLight === light.value 
                        ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' 
                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    {light.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Texture Option */}
            <div className="space-y-3">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">05. 质感细节 (Texture)</label>
              <div className="grid grid-cols-1 gap-2">
                {TEXTURE_OPTIONS.map(texture => (
                  <button
                    key={texture.id}
                    onClick={() => setState(s => ({ ...s, selectedTexture: texture.value }))}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all border ${
                      state.selectedTexture === texture.value 
                        ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-600/20' 
                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    {texture.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Shape Option */}
            <div className="space-y-3">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">06. 形体增强 (Shape/Physique)</label>
              <div className="grid grid-cols-1 gap-2">
                {SHAPE_OPTIONS.map(shape => (
                  <button
                    key={shape.id}
                    onClick={() => setState(s => ({ ...s, selectedShape: shape.value }))}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all border ${
                      state.selectedShape === shape.value 
                        ? 'bg-orange-600 border-orange-500 text-white shadow-lg shadow-orange-600/20' 
                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    {shape.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <button
          onClick={handleOptimize}
          disabled={state.isProcessing || !state.sourceImage}
          className="w-full py-6 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-3xl font-black text-xl shadow-2xl shadow-indigo-500/30 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-4"
        >
          {state.isProcessing ? (
            <>
              <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>高端商业精修中...</span>
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-7.714 2.143L11 21l-2.286-6.857L1 12l7.714-2.143L11 3z" />
              </svg>
              <span>开始智能渲染优化</span>
            </>
          )}
        </button>
      </div>

      {/* Result Column */}
      <div className="flex flex-col h-full space-y-6">
        <div className="bg-slate-950/50 rounded-[40px] border border-slate-800/80 p-8 flex-1 flex flex-col shadow-inner min-h-[700px]">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-black italic bg-gradient-to-r from-indigo-400 to-slate-500 bg-clip-text text-transparent uppercase tracking-tighter">Retouched Masterpiece</h2>
            <div className="flex gap-2 text-[10px] font-bold text-slate-500">
               <span className="px-2 py-0.5 border border-slate-800 rounded bg-slate-900 uppercase">Pure White Background</span>
            </div>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center">
            {state.generatedImage ? (
              <div className="w-full h-full flex flex-col items-center space-y-6 animate-in zoom-in-95 duration-700">
                <div className="relative group aspect-[3/4] w-full max-w-[400px] rounded-[32px] overflow-hidden shadow-2xl border border-white/5 bg-white">
                  <img src={state.generatedImage} className="w-full h-full object-cover" alt="Optimized" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-8">
                    <button 
                      onClick={downloadImage}
                      className="w-full py-4 bg-white text-black rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-50 transition-colors shadow-lg"
                    >
                      保存高清白底图
                    </button>
                  </div>
                </div>
                
                <div className="bg-slate-900/60 p-6 rounded-2xl border border-slate-800/50 w-full max-w-[400px]">
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">商业精修报告</h4>
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
                    <li className="flex flex-col space-y-1">
                      <span className="text-[9px] text-slate-500 uppercase font-black">肤色 (Tone)</span>
                      <span className="text-xs text-indigo-400 font-bold truncate">{SKIN_TONES.find(t => t.value === state.selectedTone)?.label}</span>
                    </li>
                    <li className="flex flex-col space-y-1">
                      <span className="text-[9px] text-slate-500 uppercase font-black">光影 (Lighting)</span>
                      <span className="text-xs text-blue-400 font-bold truncate">{LIGHT_OPTIONS.find(t => t.value === state.selectedLight)?.label}</span>
                    </li>
                    <li className="flex flex-col space-y-1">
                      <span className="text-[9px] text-slate-500 uppercase font-black">质感 (Texture)</span>
                      <span className="text-xs text-purple-400 font-bold truncate">{TEXTURE_OPTIONS.find(t => t.value === state.selectedTexture)?.label}</span>
                    </li>
                    <li className="flex flex-col space-y-1">
                      <span className="text-[9px] text-slate-500 uppercase font-black">形体 (Shape)</span>
                      <span className="text-xs text-orange-400 font-bold truncate">{SHAPE_OPTIONS.find(t => t.value === state.selectedShape)?.label}</span>
                    </li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-12 space-y-8 animate-in fade-in duration-1000">
                <div className="w-56 h-56 rounded-full bg-slate-900/40 border-2 border-slate-800/50 flex items-center justify-center relative shadow-2xl shadow-indigo-500/5">
                  <div className="absolute inset-0 rounded-full border border-indigo-500/10 animate-ping"></div>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-24 h-24 text-slate-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0116 0z" />
                  </svg>
                </div>
                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-slate-500 uppercase tracking-widest">Awaiting Post-Production</h3>
                  <p className="text-xs text-slate-600 max-w-[320px] leading-relaxed font-medium mx-auto italic">
                    上传主图并配置专业摄影参数。系统将自动剥离背景并执行纯白底重塑，同时为您精修肤色与形体。
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-indigo-500/5 border border-indigo-500/10 p-4 rounded-2xl flex items-start gap-4">
          <div className="p-2 bg-indigo-500/20 rounded-lg">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0116 0z" />
            </svg>
          </div>
          <div>
            <h5 className="text-xs font-bold text-indigo-300 italic tracking-tight">AI 商业渲染引擎 • White Studio Mode</h5>
            <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
              当前已启用「强制纯白底锁定」。系统在执行肤色重塑时，会优先识别并擦除环境背景，将模特重置于标准商业白底影棚中，确保生成的图片无需抠图即可直接用于详情页。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModelSkinOptimizer;
