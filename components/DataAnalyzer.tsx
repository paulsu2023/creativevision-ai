
import React, { useState, useMemo } from 'react';
import { geminiService } from '../services/geminiService';
import { DataAnalysisState } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308'];

const DataAnalyzer: React.FC = () => {
  const [state, setState] = useState<DataAnalysisState>({
    rawData: '',
    parsedData: null,
    analysis: null,
    isAnalyzing: false,
    error: null,
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      try {
        let parsed = null;
        if (file.name.endsWith('.json')) {
          parsed = JSON.parse(content);
        } else {
          const lines = content.split('\n');
          const headers = lines[0].split(',');
          parsed = lines.slice(1).filter(l => l.trim()).map(line => {
            const values = line.split(',');
            return headers.reduce((obj: any, header, i) => {
              obj[header.trim()] = isNaN(Number(values[i])) ? values[i]?.trim() : Number(values[i]);
              return obj;
            }, {});
          });
        }
        setState(s => ({ ...s, rawData: content, parsedData: Array.isArray(parsed) ? parsed : [parsed], error: null }));
      } catch (err) {
        setState(s => ({ ...s, error: '文件解析失败。请确保文件是有效的 JSON 或 CSV 格式。', rawData: content }));
      }
    };
    reader.readAsText(file);
  };

  const handleAnalyze = async () => {
    if (!state.rawData) return;
    setState(s => ({ ...s, isAnalyzing: true, error: null }));
    try {
      const insight = await geminiService.analyzeData(state.rawData);
      setState(s => ({ ...s, analysis: insight, isAnalyzing: false }));
    } catch (err: any) {
      setState(s => ({ ...s, isAnalyzing: false, error: err.message }));
    }
  };

  const chartConfig = useMemo(() => {
    if (!state.parsedData || state.parsedData.length === 0) return null;
    const firstRow = state.parsedData[0];
    const keys = Object.keys(firstRow);
    const numericKeys = keys.filter(k => typeof firstRow[k] === 'number');
    const categoricalKeys = keys.filter(k => typeof firstRow[k] === 'string');

    if (numericKeys.length > 0 && categoricalKeys.length > 0) {
      return {
        xAxis: categoricalKeys[0],
        yAxis: numericKeys[0]
      };
    }
    return null;
  }, [state.parsedData]);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <section className="bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-4 flex items-center space-x-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              <span>导入数据集</span>
            </h3>
            <div className="border-2 border-dashed border-slate-800 rounded-xl p-8 flex flex-col items-center justify-center space-y-4 hover:border-slate-700 transition-colors bg-slate-950/40">
              <input 
                type="file" 
                className="hidden" 
                id="file-upload" 
                accept=".csv,.json"
                onChange={handleFileUpload}
              />
              <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center text-slate-500 mb-2 group-hover:text-slate-300">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <span className="text-sm font-medium text-slate-400">点击上传 CSV 或 JSON</span>
                <span className="text-xs text-slate-600 mt-1">支持最大 10MB</span>
              </label>
            </div>
            
            <div className="mt-6 space-y-4">
              <button
                onClick={handleAnalyze}
                disabled={state.isAnalyzing || !state.rawData}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl font-bold flex items-center justify-center space-x-2 transition-all shadow-lg shadow-indigo-500/20"
              >
                {state.isAnalyzing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></div>
                    <span>AI 正在挖掘深度洞察...</span>
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                    <span>生成深度分析报告</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {state.error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm">
              {state.error}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-8">
          {state.parsedData ? (
            <div className="space-y-8">
              <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                  <h3 className="font-bold text-slate-300">数据可视化图表</h3>
                  <div className="flex space-x-2">
                    <span className="text-xs bg-indigo-500/10 text-indigo-400 px-2 py-1 rounded border border-indigo-500/20">智能绘图</span>
                  </div>
                </div>
                <div className="p-8 h-[400px]">
                  {chartConfig ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={state.parsedData.slice(0, 15)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                        <XAxis 
                          dataKey={chartConfig.xAxis} 
                          stroke="#64748b" 
                          fontSize={12} 
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis 
                          stroke="#64748b" 
                          fontSize={12} 
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }}
                          itemStyle={{ color: '#818cf8' }}
                        />
                        <Bar 
                          dataKey={chartConfig.yAxis} 
                          radius={[4, 4, 0, 0]}
                        >
                          {state.parsedData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-600 italic">
                      数值类数据不足，无法自动生成可视化图表。
                    </div>
                  )}
                </div>
              </section>

              <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                 <div className="px-6 py-4 border-b border-slate-800">
                  <h3 className="font-bold text-slate-300">AI 叙事性分析</h3>
                </div>
                <div className="p-8 prose prose-invert max-w-none prose-slate">
                  {state.isAnalyzing ? (
                    <div className="space-y-4">
                      <div className="h-4 bg-slate-800 rounded-full w-3/4 animate-pulse"></div>
                      <div className="h-4 bg-slate-800 rounded-full w-full animate-pulse"></div>
                      <div className="h-4 bg-slate-800 rounded-full w-5/6 animate-pulse"></div>
                      <div className="h-4 bg-slate-800 rounded-full w-1/2 animate-pulse"></div>
                    </div>
                  ) : state.analysis ? (
                    <div className="text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {state.analysis}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-600 py-12 text-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-12 h-12 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0116 0z" />
                      </svg>
                      <p>点击“生成深度分析报告”，让 Gemini 扫描数据中的隐藏模式和洞察。</p>
                    </div>
                  )}
                </div>
              </section>
            </div>
          ) : (
            <div className="h-[600px] bg-slate-900/40 border-2 border-dashed border-slate-800 rounded-2xl flex flex-col items-center justify-center text-slate-500 text-center p-12">
               <div className="w-20 h-20 rounded-2xl bg-slate-900 flex items-center justify-center text-slate-700 mb-6">
                 <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-slate-400 mb-2">未加载任何数据</h3>
              <p className="max-w-md">在左侧上传 CSV 或 JSON 文件，开始通过交互式图表和 AI 驱动的洞察探索您的数据。</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DataAnalyzer;
