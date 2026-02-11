
export enum AppView {
  IMAGE_GENERATOR = 'IMAGE_GENERATOR',
  MAIN_IMAGE = 'MAIN_IMAGE',
  SPIRAL_DETAIL = 'SPIRAL_DETAIL',
  SKIN_OPTIMIZER = 'SKIN_OPTIMIZER',
  DETAIL_IMAGE = 'DETAIL_IMAGE',
  THREE_D_GENERATOR = 'THREE_D_GENERATOR',
  RECOLOR_IMAGE = 'RECOLOR_IMAGE',
  FABRIC_DISPLAY = 'FABRIC_DISPLAY',
  DATA_ANALYZER = 'DATA_ANALYZER',
}

export type DetailMode = 'full' | 'detail';
export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
export type ImageSize = '1K' | '2K' | '4K';

export interface ImageConfig {
  aspectRatio: AspectRatio;
  imageSize: ImageSize;
}

export interface RoiSelection {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FabricDisplayState {
  refImage: string | null;
  productImage: string | null;
  userText: string;
  generatedImage: string | null;
  isGenerating: boolean;
  error: string | null;
}

export interface RecolorTask {
  id: string;
  sourceImage: string;
  patternImage: string;
  intermediate3DImage: string;
  aiInstruction: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  result?: string;
  error?: string;
  timestamp: number;
}

export interface RecolorState {
  sourceImage: string | null;
  patternImage: string | null;
  intermediate3DImage: string | null;
  aiInstruction: string;
  tasks: RecolorTask[];
  isGenerating3D: boolean;
  isAnalyzing: boolean;
  isProcessing: boolean;
  error: string | null;
}

export interface ThreeDTask {
  id: string;
  images: string[];
  roi?: RoiSelection;
  userText: string;
  selectedAngle: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  result?: string;
  error?: string;
  timestamp: number;
}

export interface ThreeDState {
  uploadedImages: string[];
  roi: RoiSelection | null;
  userText: string;
  selectedAngle: string;
  tasks: ThreeDTask[];
  isProcessing: boolean;
  error: string | null;
}

export interface KeywordCategory {
  id: string;
  label: string;
  subcategories: KeywordSubcategory[];
}

export interface KeywordSubcategory {
  id: string;
  label: string;
  keywords: string[];
}

export interface GenerationTask {
  id: string;
  uploadedImages: string[];
  keywords: string[];
  optimizedPrompt: string;
  config: ImageConfig;
  status: 'pending' | 'processing' | 'completed' | 'error';
  results: string[];
  error?: string;
  timestamp: number;
}

export interface DetailImageTask {
  id: string;
  sourceImage: string;
  userText: string;
  aiInstruction: string;
  mode: DetailMode;
  status: 'pending' | 'processing' | 'completed' | 'error';
  result?: string;
  error?: string;
}

export interface DetailImageState {
  sourceImage: string | null;
  userText: string;
  aiInstruction: string;
  mode: DetailMode;
  tasks: DetailImageTask[];
  isAnalyzing: boolean;
  isProcessing: boolean;
  error: string | null;
}

export interface ImageGenerationState {
  currentKeywords: string[];
  currentImages: string[];
  currentOptimizedPrompt: string;
  currentConfig: ImageConfig;
  tasks: GenerationTask[];
  isProcessingBatch: boolean;
  isOptimizing: boolean;
  error: string | null;
}

export interface HistoryItem {
  id: string;
  url: string;
  description: string;
  userFocus: string;
  config: ImageConfig;
  timestamp: number;
}

export interface MainImageState {
  uploadedImages: string[];
  userFocus: string;
  aiDescription: string;
  currentConfig: ImageConfig;
  generatedImage: string | null;
  history: HistoryItem[];
  isAnalyzing: boolean;
  isGenerating: boolean;
  error: string | null;
}

export interface SpiralDetailState {
  personImage: string | null;
  materialImage: string | null;
  specialFabric: string;
  generatedImage: string | null;
  isGenerating: boolean;
  error: string | null;
}

export interface SkinOptimizationState {
  sourceImage: string | null;
  referenceImages: string[];
  selectedTone: string;
  selectedLight: string;
  selectedTexture: string;
  selectedShape: string;
  generatedImage: string | null;
  isProcessing: boolean;
  isAnalyzingRefs: boolean;
  error: string | null;
}

export interface DataAnalysisState {
  rawData: string;
  parsedData: any[] | null;
  analysis: string | null;
  isAnalyzing: boolean;
  error: string | null;
}
