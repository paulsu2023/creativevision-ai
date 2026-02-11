
import React, { useState, useRef, useEffect } from 'react';
import { geminiService } from '../services/geminiService';
import { ThreeDState, ThreeDTask, RoiSelection } from '../types';

const ANGLES = [
  { id: 'front', label: '正面视角', value: 'Front view' },
  { id: 'side', label: '侧面视角', value: 'Side view' },
  { id: 'back', label: '背面视角', value: 'Back view' },
];

const ThreeDGenerator: React.FC = () => {
  const [state, setState] = useState<ThreeDState>({
    uploadedImages: [], // 0: Front, 1: Side, 2: Back, 3: Ref
    roi: null,
    userText: '',
    selectedAngle: ANGLES[0].value,
    tasks: [],
    isProcessing: false,
    error: null,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const currentUploadIndex = useRef<number>(0);
  const roiCanvasRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });

  const handleUploadClick = (index: number) => {
    currentUploadIndex.current = index;
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setState(s => {
        const next = [...s.uploadedImages];
        next[currentUploadIndex.current] = result;
        return { ...s, uploadedImages: next, roi: currentUploadIndex.current === 3 ? null : s.roi };
      });
    };
    reader.readAsDataURL(file);
    if (e.target) e.target.value = '';
  };

  const removeImage = (index: number) => {
    setState(s => {
      const next = [...s.uploadedImages];
      next[index] = '';
      return { ...s, uploadedImages: next, roi: index === 3 ? null : s.roi };
    });
  };

  // ROI Selection Logic
  const handleMouseDown = (e: React.MouseEvent) => {
    if (currentUploadIndex.current !== 3 || !state.uploadedImages[3]) return;
    const rect = roiCanvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    setIsDrawing(true);
    setStartPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
    setState(s => ({ ...s, roi: null }));
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing) return;
    const rect = roiCanvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;

    setState(s => ({
      ...s,
      roi: {
        x: Math.min(startPos.x, currentX),
        y: Math.min(startPos.y, currentY),
        width: Math.abs(currentX - startPos.x),
        height: Math.abs(currentY - startPos.y),
      }
    }));
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
  };

  const addTask = () => {
    const validImages = state.uploadedImages.filter(img => img);
    if (validImages.length === 0) return;

    // Convert pixel ROI to percentages for the prompt
    let normalizedRoi: RoiSelection | undefined;
    if (state.roi && roiCanvasRef.current) {
        const rect = roiCanvasRef.current.getBoundingClientRect();
        normalizedRoi = {
            x: Math.round((state.roi.x / rect.width) * 100),
            y: Math.round((state.roi.y / rect.height) * 100),
            width: Math.round((state.roi.width / rect.width) * 100),
            height: Math.round((state.roi.height / rect.height) * 100),
        };
    }

    const newTask: ThreeDTask = {
      id: Math.random().toString(36).substr(2, 9),
      images: [...state.uploadedImages],
      roi: normalizedRoi,
      userText: state.userText,
      selectedAngle: state.selectedAngle,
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
        const result = await geminiService.generateThreeDImage(
          task.images.filter(img => img),
          task.userText,
          task.selectedAngle,
          task.roi
        );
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in duration-700">
      {/* Configuration Column */}
      <div className="space-y-6">
        <section className="bg-slate-900/40 p-8 rounded-3xl border border-slate-800 shadow-xl space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-3">
              <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl">3D</span>
              <span>3D 渲染配置</span>
            </h2>
            <div className="flex items-center gap-2">
               <span className="px-2 py-0.5 bg-blue-500/10 text-blue-500 text-[10px] font-black rounded border border-blue-500/20 uppercase tracking-tighter">悬浮 3D 实体模式</span>
            </div>
          </div>

          {/* Multi-Image Upload */}
          <div className="space-y-4">
            <label className="text-xs font-black text-slate-500 uppercase tracking-widest">01. 模特/人台参考素材 (主款式定义)</label>
            <div className="grid grid-cols-4 gap-3">
              {['正面', '侧面', '背面', '细节/深度参考'].map((label, idx) => (
                <div key={idx} className="space-y-2">
                  <div 
                    onClick={() => handleUploadClick(idx)}
                    className={`aspect-[3/4] rounded-xl border-2 border-dashed transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center group relative ${
                      state.uploadedImages[idx] ? 'border-indigo-500/50 bg-indigo-500/5' : 'border-slate-800 hover:border-slate-700 hover:bg-slate-800/30'
                    }`}
                  >
                    {state.uploadedImages[idx] ? (
                      <>
                        <img src={state.uploadedImages[idx]} className="w-full h-full object-cover" alt={label} />
                        <button 
                          onClick={(e) => { e.stopPropagation(); removeImage(idx); }}
                          className="absolute top-1 right-1 w-5 h-5 bg-red-500/80 rounded-full text-white text-[8px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >×</button>
                      </>
                    ) : (
                      <div className="text-center p-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-slate-700 mx-auto mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4v16m8-8H4" />
                        </svg>
                        <span className="text-[8px] font-bold text-slate-600 uppercase leading-tight">{label}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
          </div>

          {/* ROI Selection Area */}
          {state.uploadedImages[3] && (
            <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-500">
               <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">01.5 深度/厚度细节选框 (ROI Selection)</label>
                {state.roi && <span className="text-[10px] text-green-500 font-bold uppercase">结构区域已锁定</span>}
               </div>
               <div 
                 ref={roiCanvasRef}
                 onMouseDown={handleMouseDown}
                 onMouseMove={handleMouseMove}
                 onMouseUp={handleMouseUp}
                 onMouseLeave={handleMouseUp}
                 className="relative aspect-video w-full max-w-[400px] mx-auto bg-black rounded-2xl overflow-hidden cursor-crosshair border border-slate-800 select-none"
               >
                 <img src={state.uploadedImages[3]} className="w-full h-full object-contain pointer-events-none" />
                 {state.roi && (
                   <div 
                     className="absolute border-2 border-indigo-500 bg-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.5)]"
                     style={{
                       left: state.roi.x,
                       top: state.roi.y,
                       width: state.roi.width,
                       height: state.roi.height
                     }}
                   >
                     <div className="absolute -top-6 left-0 bg-indigo-500 text-white text-[8px] font-black px-1.5 py-0.5 rounded uppercase">参考此 3D 深度</div>
                   </div>
                 )}
                 {!state.roi && (
                   <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px] pointer-events-none text-center px-4">
                     <span className="text-[10px] text-white/70 font-bold uppercase tracking-widest bg-black/60 px-4 py-2 rounded-lg border border-white/10">绘制选框以提取参考图中的 3D 物理结构特征</span>
                   </div>
                 )}
               </div>
            </div>
          )}

          <div className="w-full h-px bg-slate-800/50"></div>

          {/* Angle Selection */}
          <div className="space-y-3">
             <label className="text-xs font-black text-slate-500 uppercase tracking-widest">02. 目标渲染视角</label>
             <div className="flex gap-4">
                {ANGLES.map(angle => (
                  <button 
                    key={angle.id}
                    onClick={() => setState(s => ({ ...s, selectedAngle: angle.value }))}
                    className={`flex-1 py-4 rounded-xl font-bold text-xs transition-all border ${state.selectedAngle === angle.value ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-500/20' : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'}`}
                  >
                    {angle.label}
                  </button>
                ))}
             </div>
          </div>

          {/* User Text */}
          <div className="space-y-3">
            <label className="text-xs font-black text-slate-500 uppercase tracking-widest">03. 渲染注意事项</label>
            <textarea 
              className="w-full h-24 bg-slate-950/50 border border-slate-800 rounded-2xl p-4 text-sm text-slate-300 resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="说明：AI 将执行 3D 实体化补全，在此可强调如“加强下摆厚度”、“展示内部支撑感”等要求..."
              value={state.userText}
              onChange={e => setState(s => ({ ...s, userText: e.target.value }))}
            />
          </div>
        </section>

        <div className="flex gap-4">
          <button
            onClick={addTask}
            disabled={state.uploadedImages.slice(0, 3).every(img => !img)}
            className="flex-1 py-5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl font-bold transition-all disabled:opacity-50"
          >
            加入队列
          </button>
          <button
            onClick={async () => {
              addTask();
              setTimeout(() => runTasks(), 100);
            }}
            disabled={state.isProcessing || state.uploadedImages.slice(0, 3).every(img => !img)}
            className="flex-[2] py-5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-2xl font-black text-lg shadow-xl shadow-indigo-500/20 transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {state.isProcessing ? '实体化重构中...' : '开始 3D 实体重构'}
          </button>
        </div>
      </div>

      {/* Result Column */}
      <div className="flex flex-col h-full space-y-6">
        <div className="bg-slate-950/50 rounded-[40px] border border-slate-800/80 p-8 flex-1 flex flex-col shadow-inner min-h-[700px]">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-black italic bg-gradient-to-r from-indigo-400 to-slate-500 bg-clip-text text-transparent uppercase tracking-tighter">3D Suspended View</h2>
            <div className="flex gap-2">
              <div className={`w-3 h-3 rounded-full transition-all duration-1000 ${state.isProcessing ? 'bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.5)] animate-pulse' : 'bg-slate-800'}`}></div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {state.tasks.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 space-y-8 animate-in fade-in duration-1000">
                <div className="w-56 h-56 rounded-full bg-slate-900/40 border-2 border-slate-800/50 flex items-center justify-center relative shadow-2xl shadow-indigo-500/5">
                  <div className="absolute inset-0 rounded-full border border-indigo-500/10 animate-ping"></div>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-24 h-24 text-slate-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5" />
                  </svg>
                </div>
                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-slate-500 uppercase tracking-widest">3D Identity Locked</h3>
                  <p className="text-xs text-slate-600 max-w-[320px] leading-relaxed font-medium mx-auto italic">
                    通过 正/侧/背 素材定义款式款式，AI 将自动推断并补全服装内里、侧边厚度与立体层次。
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {state.tasks.map(task => (
                  <div key={task.id} className="bg-slate-900/40 rounded-3xl border border-slate-800 overflow-hidden animate-in slide-in-from-right-4 duration-500">
                    <div className="p-4 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black px-2 py-0.5 rounded uppercase bg-indigo-500/20 text-indigo-400">视角: {task.selectedAngle}</span>
                        {task.roi && <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-green-500/20 text-green-500 uppercase tracking-tighter">3D 结构增强</span>}
                      </div>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                        task.status === 'completed' ? 'bg-green-500/10 text-green-500' :
                        task.status === 'processing' ? 'bg-indigo-500/10 text-indigo-500 animate-pulse' :
                        task.status === 'error' ? 'bg-red-500/10 text-red-500' : 'bg-slate-800 text-slate-500'
                      }`}>{task.status}</span>
                    </div>
                    <div className="p-6 flex gap-6">
                      <div className="grid grid-cols-2 gap-2 w-24 shrink-0">
                         {task.images.filter(img => img).slice(0, 4).map((img, i) => (
                           <div key={i} className="aspect-square rounded-lg overflow-hidden border border-slate-800 grayscale opacity-40">
                             <img src={img} className="w-full h-full object-cover" />
                           </div>
                         ))}
                      </div>
                      <div className="flex-1 flex items-center justify-center">
                        {task.status === 'completed' && task.result ? (
                          <div className="relative group aspect-square w-full max-w-[280px] rounded-2xl overflow-hidden border border-white/10 bg-white">
                            <img src={task.result} className="w-full h-full object-contain p-2" />
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-4">
                              <button 
                                onClick={() => {
                                  const link = document.createElement('a');
                                  link.href = task.result!;
                                  link.download = `3d-solid-render-${task.id}.png`;
                                  link.click();
                                }}
                                className="w-full py-2 bg-white text-black rounded-lg text-[10px] font-black uppercase hover:bg-indigo-50 transition-colors shadow-xl"
                              >
                                下载 3D 实体白底图
                              </button>
                            </div>
                          </div>
                        ) : task.status === 'processing' ? (
                          <div className="flex flex-col items-center gap-4">
                            <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
                            <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest text-center">正在执行 3D 实体补全...</span>
                          </div>
                        ) : task.status === 'error' ? (
                          <div className="text-[10px] text-red-500 font-bold uppercase">{task.error || '生成失败'}</div>
                        ) : (
                          <div className="text-[10px] text-slate-700 italic">在左侧点击立即渲染</div>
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
        <div className="bg-indigo-500/5 border border-indigo-500/10 p-4 rounded-2xl flex items-start gap-4">
          <div className="p-2 bg-indigo-500/20 rounded-lg">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0116 0z" />
            </svg>
          </div>
          <div>
            <h5 className="text-xs font-bold text-indigo-300 italic tracking-tight uppercase">AI 3D Reconstruction • Volumetric Fidelity</h5>
            <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
              当前启用「3D 实体化重构」引擎。AI 将为服装添加逼真的深度与厚度，推断并完成内里空间，拒绝扁平切片感。下摆处将展现清晰的前后层空间关系，生成适合电商展示的完整 3D 实体效果。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ThreeDGenerator;
