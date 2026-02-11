
import React, { useState } from 'react';
import { AppView } from './types';
import Sidebar from './components/Sidebar';
import SettingsModal from './components/SettingsModal';
import ImageGenerator from './components/ImageGenerator';
import MainImageGenerator from './components/MainImageGenerator';
import SpiralDetailGenerator from './components/SpiralDetailGenerator';
import ModelSkinOptimizer from './components/ModelSkinOptimizer';
import DetailImageGenerator from './components/DetailImageGenerator';
import ThreeDGenerator from './components/ThreeDGenerator';
import RecolorGenerator from './components/RecolorGenerator';
import FabricDisplayGenerator from './components/FabricDisplayGenerator';
import { GeminiService } from './services/geminiService';

const VIEW_TITLES: Record<AppView, string> = {
  [AppView.IMAGE_GENERATOR]: '场景图 · AI 创意工作室',
  [AppView.MAIN_IMAGE]: 'AI 主图 · 商业大片定制',
  [AppView.SPIRAL_DETAIL]: '螺旋细节 · 面料工艺展示',
  [AppView.SKIN_OPTIMIZER]: '模特肤色优化 · 商业精修',
  [AppView.DETAIL_IMAGE]: '平铺细节图 · 电商去模特',
  [AppView.THREE_D_GENERATOR]: '3D 悬浮图 · 电商去模特',
  [AppView.RECOLOR_IMAGE]: '套图&调色 · 视觉换装',
  [AppView.FABRIC_DISPLAY]: '特殊功能 · 布料特性展示',
  [AppView.DATA_ANALYZER]: '数据分析 · 智能洞察',
};

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.IMAGE_GENERATOR);
  const [showSettings, setShowSettings] = useState(false);

  const hasApiKey = GeminiService.hasApiKey();

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-950 text-slate-100">
      <Sidebar
        currentView={currentView}
        onViewChange={setCurrentView}
        onOpenSettings={() => setShowSettings(true)}
      />

      <main className="flex-1 overflow-y-auto relative bg-slate-900/50 custom-scrollbar">
        {/* Premium Header */}
        <header className="sticky top-0 z-10 flex items-center justify-between px-8 py-4 glass-strong border-b border-slate-800/50">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold tracking-tight gradient-text">
              {VIEW_TITLES[currentView] || ''}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            {/* Engine Status */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/60 border border-slate-800/50">
              <span className={`w-2 h-2 rounded-full ${hasApiKey ? 'bg-green-500 animate-pulse' : 'bg-amber-500'}`}></span>
              <span className={`text-xs font-semibold ${hasApiKey ? 'text-green-400' : 'text-amber-400'}`}>
                {hasApiKey ? 'Gemini 3.0 Pro · Ready' : '需要配置 API Key'}
              </span>
            </div>
            {/* Settings Button */}
            <button
              onClick={() => setShowSettings(true)}
              className="p-2.5 rounded-xl hover:bg-slate-800/50 text-slate-400 hover:text-white transition-all border border-transparent hover:border-slate-700"
              title="API 设置"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
        </header>

        {/* API Key Warning Banner */}
        {!hasApiKey && (
          <div className="mx-8 mt-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-4 animate-slide-up">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-amber-300">需要配置 API Key</p>
              <p className="text-xs text-amber-400/70 mt-0.5">请点击右上角设置按钮，输入您的 Google AI API Key 后即可开始使用所有功能。</p>
            </div>
            <button
              onClick={() => setShowSettings(true)}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold text-sm transition-all shrink-0"
            >
              立即配置
            </button>
          </div>
        )}

        <div className="max-w-7xl mx-auto p-8">
          {currentView === AppView.IMAGE_GENERATOR && <ImageGenerator />}
          {currentView === AppView.MAIN_IMAGE && <MainImageGenerator />}
          {currentView === AppView.SPIRAL_DETAIL && <SpiralDetailGenerator />}
          {currentView === AppView.SKIN_OPTIMIZER && <ModelSkinOptimizer />}
          {currentView === AppView.DETAIL_IMAGE && <DetailImageGenerator />}
          {currentView === AppView.THREE_D_GENERATOR && <ThreeDGenerator />}
          {currentView === AppView.RECOLOR_IMAGE && <RecolorGenerator />}
          {currentView === AppView.FABRIC_DISPLAY && <FabricDisplayGenerator />}
        </div>
      </main>

      {/* Settings Modal */}
      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />
    </div>
  );
};

export default App;
