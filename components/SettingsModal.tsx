
import React, { useState, useEffect } from 'react';
import { GeminiService } from '../services/geminiService';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
    const [apiKey, setApiKey] = useState('');
    const [showKey, setShowKey] = useState(false);
    const [saved, setSaved] = useState(false);
    const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');

    useEffect(() => {
        if (isOpen) {
            const currentKey = GeminiService.getApiKey();
            const envKey = (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) || '';
            // Only show the key input if it's a user-provided key (not env)
            if (GeminiService.isUsingUserKey()) {
                setApiKey(currentKey);
            } else {
                setApiKey('');
            }
            setSaved(false);
            setTestStatus('idle');
        }
    }, [isOpen]);

    const handleSave = () => {
        GeminiService.setApiKey(apiKey);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    const handleClear = () => {
        setApiKey('');
        GeminiService.setApiKey('');
        setSaved(false);
        setTestStatus('idle');
    };

    const handleTest = async () => {
        if (!apiKey.trim() && !GeminiService.hasApiKey()) {
            setTestStatus('error');
            return;
        }

        // Temporarily save the key to test
        const originalKey = GeminiService.getApiKey();
        if (apiKey.trim()) {
            GeminiService.setApiKey(apiKey);
        }

        setTestStatus('testing');
        try {
            const ai = new (await import('@google/genai')).GoogleGenAI({ apiKey: GeminiService.getApiKey() });
            const response = await ai.models.generateContent({
                model: 'gemini-3-pro-preview',
                contents: 'Say "API connection successful" in Chinese. Keep it short.',
            });
            if (response.text) {
                setTestStatus('success');
            } else {
                setTestStatus('error');
            }
        } catch (err) {
            setTestStatus('error');
            // Restore the original key if test failed
            if (apiKey.trim()) {
                GeminiService.setApiKey(originalKey);
            }
        }
    };

    if (!isOpen) return null;

    const hasEnvKey = !!(typeof process !== 'undefined' && process.env?.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'PLACEHOLDER_API_KEY');
    const isUsingUserKey = GeminiService.isUsingUserKey();

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center modal-backdrop animate-in"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-lg mx-4 glass-strong rounded-3xl shadow-2xl shadow-indigo-500/10 overflow-hidden animate-zoom-in"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="relative px-8 pt-8 pb-6">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500"></div>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-white">API 设置</h2>
                                <p className="text-xs text-slate-400">配置您的 Google AI API Key</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 rounded-xl hover:bg-slate-800/50 text-slate-400 hover:text-white transition-all"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="px-8 pb-8 space-y-6">
                    {/* Status */}
                    <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800/50">
                        <div className={`w-3 h-3 rounded-full ${GeminiService.hasApiKey() ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]'}`}></div>
                        <div className="flex-1">
                            <span className="text-xs font-bold text-slate-300">
                                {GeminiService.hasApiKey()
                                    ? (isUsingUserKey ? '✅ 使用自定义 API Key' : '✅ 使用环境变量 API Key')
                                    : '⚠️ 未配置 API Key'}
                            </span>
                        </div>
                        <span className="text-[10px] px-2 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold">
                            Gemini 3.0 Pro
                        </span>
                    </div>

                    {/* API Key Input */}
                    <div className="space-y-3">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                            <span>Google AI API Key</span>
                            <a
                                href="https://aistudio.google.com/apikey"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-indigo-400 hover:text-indigo-300 transition-colors normal-case tracking-normal flex items-center gap-1"
                            >
                                <span>获取 API Key</span>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                            </a>
                        </label>
                        <div className="relative">
                            <input
                                type={showKey ? 'text' : 'password'}
                                className="api-key-input pr-20"
                                placeholder={hasEnvKey ? '已配置环境变量 (可覆盖)' : '输入您的 API Key...'}
                                value={apiKey}
                                onChange={e => { setApiKey(e.target.value); setSaved(false); setTestStatus('idle'); }}
                            />
                            <button
                                onClick={() => setShowKey(!showKey)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors p-1"
                            >
                                {showKey ? (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                    </svg>
                                ) : (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                )}
                            </button>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-relaxed">
                            您的 API Key 仅存储在本地浏览器中，不会发送到任何第三方服务器。支持 Gemini 3.0 Pro 和 Banana Pro 模型。
                        </p>
                    </div>

                    {/* Test Result */}
                    {testStatus === 'success' && (
                        <div className="flex items-center gap-2 p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-bold animate-slide-up">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            API Key 验证成功！连接正常。
                        </div>
                    )}
                    {testStatus === 'error' && (
                        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold animate-slide-up">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            API Key 无效或网络错误，请检查后重试。
                        </div>
                    )}

                    {/* Saved Indicator */}
                    {saved && (
                        <div className="flex items-center gap-2 p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold animate-slide-up">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            API Key 已保存到本地浏览器。
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-3">
                        <button
                            onClick={handleTest}
                            disabled={testStatus === 'testing'}
                            className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {testStatus === 'testing' ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-slate-500 border-t-white rounded-full animate-spin"></div>
                                    <span>测试中...</span>
                                </>
                            ) : (
                                <>
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                    </svg>
                                    <span>测试连接</span>
                                </>
                            )}
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={!apiKey.trim()}
                            className="flex-[2] py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                            </svg>
                            <span>保存 Key</span>
                        </button>
                    </div>

                    {/* Clear Button */}
                    {isUsingUserKey && (
                        <button
                            onClick={handleClear}
                            className="w-full py-2 text-xs text-slate-500 hover:text-red-400 font-bold transition-colors flex items-center justify-center gap-1"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            清除自定义 Key（恢复使用环境变量）
                        </button>
                    )}

                    {/* Info */}
                    <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/50 space-y-2">
                        <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">引擎信息</h4>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                                <span>文本分析: Gemini 3.0 Pro</span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                <div className="w-1.5 h-1.5 rounded-full bg-purple-500"></div>
                                <span>图像生成: Banana Pro</span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                                <span>深度推理: Thinking Mode</span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                                <span>最高分辨率: 4K</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SettingsModal;
