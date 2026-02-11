
import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { DetailMode, RoiSelection, ImageConfig } from "../types";

const API_KEY_STORAGE_KEY = 'creativevision_api_key';

export class GeminiService {
  constructor() {}

  /**
   * Get the API key from localStorage (user-provided) or fall back to env variable.
   */
  static getApiKey(): string {
    if (typeof window !== 'undefined') {
      const userKey = localStorage.getItem(API_KEY_STORAGE_KEY);
      if (userKey && userKey.trim()) return userKey.trim();
    }
    // Fallback to env variable (set in Vercel or .env.local)
    const envKey = (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) || '';
    return envKey;
  }

  /**
   * Save a user-provided API key to localStorage.
   */
  static setApiKey(key: string): void {
    if (typeof window !== 'undefined') {
      if (key && key.trim()) {
        localStorage.setItem(API_KEY_STORAGE_KEY, key.trim());
      } else {
        localStorage.removeItem(API_KEY_STORAGE_KEY);
      }
    }
  }

  /**
   * Check if an API key is configured (either user-provided or env).
   */
  static hasApiKey(): boolean {
    return !!GeminiService.getApiKey();
  }

  /**
   * Check if using user-provided key vs env key.
   */
  static isUsingUserKey(): boolean {
    if (typeof window !== 'undefined') {
      const userKey = localStorage.getItem(API_KEY_STORAGE_KEY);
      return !!(userKey && userKey.trim());
    }
    return false;
  }

  private getAI() {
    const apiKey = GeminiService.getApiKey();
    if (!apiKey) {
      throw new Error('请先在设置中配置您的 Google AI API Key');
    }
    return new GoogleGenAI({ apiKey });
  }

  /**
   * Special Feature: Fabric Characteristic Display
   */
  async generateFabricDisplay(refImg: string, productImg: string, userText: string): Promise<string> {
    const ai = this.getAI();
    const model = 'gemini-3-pro-image-preview';
    
    const systemInstruction = `
    你是一个世界级的纺织品面料摄影与数字渲染专家。你的任务是执行"面料物理特性迁移"。
    
    【核心目标】：
    将 Image 2（产品/布料图）中的具体材质、纹理、花色、厚度和光泽感，完美迁移到 Image 1（参考图）中的人物姿势与环境场景中。
    
    【物理渲染要求】：
    1. **质感至上 (Texture Over Style)**：生成的图片必须以展示布料的物理特性为主。包括微观织纹（Weave）、丝绸光泽（Luster）、或者是亚麻的粗糙度。
    2. **垂坠感模拟 (Drape Simulation)**：根据 Image 2 的面料厚度，模拟其在 Image 1 人物身上的自然褶皱与垂坠效果。
    3. **光影追踪**：布料的明暗变化必须符合其材质特性（如反光率、透光度）。
    4. **环境契合**：保留 Image 1 的构图与光影氛围。
    
    用户补充需求：${userText || '无'}
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          { text: `Generate a high-end fabric display image. Transfer texture from Image 2 to the scene of Image 1. Focus on material characteristics. Additional requirements: ${userText}` },
          {
            inlineData: {
              data: refImg.split(',')[1],
              mimeType: refImg.split(';')[0].split(':')[1]
            }
          },
          {
            inlineData: {
              data: productImg.split(',')[1],
              mimeType: productImg.split(';')[0].split(':')[1]
            }
          }
        ]
      },
      config: {
        systemInstruction,
        imageConfig: { aspectRatio: "3:4", imageSize: "2K" }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error('布料特性渲染失败。');
  }

  /**
   * Step 1: Convert pattern to 3D front-view floating garment.
   */
  async generateGarment3DView(patternImg: string): Promise<string> {
    const ai = this.getAI();
    const model = 'gemini-3-pro-image-preview';
    
    const systemInstruction = `
    你是一个顶级的电商 3D 服装建模专家。你的任务是将用户提供的【原始款式参考图】转化为一张极致真实的"正面 3D 悬浮资产图"。
    
    【核心生成规则】：
    1. **分体式处理**：如果是两件套，必须垂直分离渲染，上衣在上，底裤在下，中间留有清晰间隙。
    2. **视角锁定**：仅生成正面向前视角。禁止旋转。
    3. **色彩还原 (Vibrancy Logic)**：必须 100% 保留原始图片的色彩、明度、面料纹理。生成的图必须色彩鲜鲜、明亮。
    4. **环境锁定**：背景必须是绝对纯净的白色 (#FFFFFF)。
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          { text: "Render a high-fidelity 3D front-view garment. Ensure high color vibrancy and correct brightness. If it is a 2-piece set, separate them clearly. Pure white background." },
          {
            inlineData: {
              data: patternImg.split(',')[1],
              mimeType: patternImg.split(';')[0].split(':')[1]
            }
          }
        ]
      },
      config: {
        systemInstruction,
        imageConfig: { aspectRatio: "3:4", imageSize: "2K" }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error('3D 款式预渲染失败。');
  }

  /**
   * Step 2: Analyze mapping between Source Model and Generated 3D Garment.
   */
  async analyzeRecolorRequirement(sourceImg: string, garment3DImg: string): Promise<string> {
    const ai = this.getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          { text: `你是一个极度严谨的数字图像特征映射专家。请分析这两张图片，并合成一段引用图像索引（Image 1 和 Image 2）的强约束英文指令。

分析核心流程：
1. **真人底图锁定 (Image 1)**：锁定模特的姿势、身份、肤色。
2. **3D 资产提取 (Image 2)**：提取颜色、明度和饱和度。
3. **色彩亮度锚定 (Brightness Anchor)**：强制结果图衣服颜色必须与 Image 2 保持绝对一致的亮度。严禁让 Image 1 的阴影使 Image 2 的颜色变暗。

**输出 Prompt 结构要求**：
"Using Image 1 as the structural source and Image 2 as the absolute color and texture reference. 
MAPPING: Map Image 2 to the clothing in Image 1. 
COLOR FIDELITY: Maintain 100% of the brightness, vibrancy, and saturation of Image 2. DO NOT allow the shadows from Image 1 to darken the colors of Image 2.
POSE LOCK: Identity and pose from Image 1 MUST remain identical."` },
          {
            inlineData: {
              data: sourceImg.split(',')[1],
              mimeType: sourceImg.split(';')[0].split(':')[1]
            }
          },
          {
            inlineData: {
              data: garment3DImg.split(',')[1],
              mimeType: garment3DImg.split(';')[0].split(':')[1]
            }
          }
        ]
      },
      config: {
        systemInstruction: "你是一个极其精准的视觉特征描述员。只输出引用了 Image 1 和 Image 2 的强约束 Prompt 字符串。不要输出解释。",
        temperature: 0.1,
        thinkingConfig: { thinkingBudget: 2048 }
      }
    });
    return response.text || '';
  }

  /**
   * Step 3: Final Re-render with Anti-Dimming.
   */
  async recolorImage(sourceImg: string, garment3DImg: string, instruction?: string): Promise<string> {
    const ai = this.getAI();
    const model = 'gemini-3-pro-image-preview';

    const systemInstruction = `
    你是一个极其专业的数字调色师。
    1. **色彩亮度锚定 (Absolute Brightness)**：生成的衣服明度必须与 Image 2 完全一致。严禁因为 Image 1 的阴影而导致颜色发灰发暗。
    2. **纯净光影映射**：仅将 Image 1 的褶皱作为几何引导，不叠加其暗部光影。
    3. **身份锁定**：100% 沿用 Image 1 的人物姿势与背景。
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          { text: `Re-render with True Color Fidelity. Ensure the result is as bright as Image 2. Map Image 2 to Image 1. Instruction: ${instruction}` },
          {
            inlineData: {
              data: sourceImg.split(',')[1],
              mimeType: sourceImg.split(';')[0].split(':')[1]
            }
          },
          {
            inlineData: {
              data: garment3DImg.split(',')[1],
              mimeType: garment3DImg.split(';')[0].split(':')[1]
            }
          }
        ]
      },
      config: {
        systemInstruction,
        imageConfig: { aspectRatio: "3:4", imageSize: "2K" }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error('重绘失败。');
  }

  async generateThreeDImage(images: string[], userText: string, angle: string, roi?: RoiSelection): Promise<string> {
    const ai = this.getAI();
    const model = 'gemini-3-pro-image-preview';

    const systemInstruction = `
    你是一个世界顶级的电商 3D 服装建模与渲染专家。
    1. 真实厚度与深度。
    2. 内部空间补全。
    3. 悬浮形态，去除一切模特身材曲线。
    背景：纯白 (#FFFFFF)。
    视角：${angle}。
    `;

    const parts: any[] = [
      { text: `Create a realistic 3D floating garment. Angle: ${angle}.` }
    ];

    images.forEach(img => {
      parts.push({
        inlineData: {
          data: img.split(',')[1],
          mimeType: img.split(';')[0].split(':')[1]
        }
      });
    });

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: model,
      contents: { parts },
      config: {
        systemInstruction,
        imageConfig: { aspectRatio: "1:1", imageSize: "2K" }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error('3D 图像生成失败。');
  }

  async analyzeDetailRequirement(base64Image: string, userText: string, mode: DetailMode): Promise<string> {
    const ai = this.getAI();
    const modePrompt = mode === 'full' ? "全身平铺图" : `细节特写：${userText}`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          { text: `分析模特图生成电商生图 Prompt。目标：${modePrompt}。` },
          {
            inlineData: {
              data: base64Image.split(',')[1],
              mimeType: base64Image.split(';')[0].split(':')[1]
            }
          }
        ]
      },
      config: {
        thinkingConfig: { thinkingBudget: 1024 }
      }
    });
    return response.text || '';
  }

  async generateDetailImage(instruction: string, base64Image: string): Promise<string> {
    const ai = this.getAI();
    const model = 'gemini-3-pro-image-preview';
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { text: `Ghost mannequin photography. Instruction: ${instruction}` },
          { inlineData: { data: base64Image.split(',')[1], mimeType: base64Image.split(';')[0].split(':')[1] } }
        ]
      },
      config: { imageConfig: { aspectRatio: "1:1", imageSize: "2K" } }
    });
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
    throw new Error('生成失败');
  }

  async optimizePrompt(keywords: string[], hasImage: boolean): Promise<string> {
    const ai = this.getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `优化泳装摄影提示词：${keywords.join(', ')}。`,
      config: {
        thinkingConfig: { thinkingBudget: 1024 }
      }
    });
    return response.text || '';
  }

  async generateImage(prompt: string, angle: string, referenceImages: string[], config: Partial<ImageConfig> = {}): Promise<string> {
    const ai = this.getAI();
    const model = 'gemini-3-pro-image-preview';
    
    const finalConfig = {
        aspectRatio: config.aspectRatio || "3:4",
        imageSize: config.imageSize || "2K"
    };

    const parts: any[] = [{ text: `High-end fashion. Angle: ${angle}. Prompt: ${prompt}` }];
    referenceImages.forEach(img => {
      parts.push({ inlineData: { data: img.split(',')[1], mimeType: img.split(';')[0].split(':')[1] } });
    });

    const response = await ai.models.generateContent({
      model,
      contents: { parts },
      config: { imageConfig: finalConfig }
    });
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
    throw new Error('生成失败');
  }

  async describeImage(base64Images: string[]): Promise<string> {
    const ai = this.getAI();
    const parts = [{ text: "分析细节。" }, ...base64Images.map(img => ({ inlineData: { data: img.split(',')[1], mimeType: img.split(';')[0].split(':')[1] } }))];
    const response = await ai.models.generateContent({ 
        model: 'gemini-3-pro-preview', 
        contents: { parts },
        config: { thinkingConfig: { thinkingBudget: 1024 } }
    });
    return response.text || '';
  }

  async generateMainImage(description: string, userFocus: string, base64Images: string[], config: Partial<ImageConfig> = {}): Promise<string> {
    const ai = this.getAI();
    const model = 'gemini-3-pro-image-preview';
    
    const finalConfig = {
        aspectRatio: config.aspectRatio || "3:4",
        imageSize: config.imageSize || "2K"
    };

    const parts = [{ text: "Fashion photography." }, ...base64Images.map(img => ({ inlineData: { data: img.split(',')[1], mimeType: img.split(';')[0].split(':')[1] } }))];
    const response = await ai.models.generateContent({ 
        model, 
        contents: { parts }, 
        config: { imageConfig: finalConfig } 
    });
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
    throw new Error('生成失败');
  }

  async generateSpiralDetail(personImg: string, materialImg: string | null, specialFabric: string | null): Promise<string> {
    const ai = this.getAI();
    const model = 'gemini-3-pro-image-preview';
    const parts = [{ text: "Macro spiral fabric." }, { inlineData: { data: personImg.split(',')[1], mimeType: personImg.split(';')[0].split(':')[1] } }];
    const response = await ai.models.generateContent({ 
        model, 
        contents: { parts }, 
        config: { imageConfig: { aspectRatio: "1:1", imageSize: "2K" } }
    });
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
    throw new Error('生成失败');
  }

  async analyzeSkinReferences(base64Images: string[]): Promise<{ tone: string, light: string, texture: string, shape: string }> {
    const ai = this.getAI();
    const response = await ai.models.generateContent({ 
        model: 'gemini-3-pro-preview', 
        contents: { parts: [{ text: "分析肤色。" }] }, 
        config: { 
            responseMimeType: "application/json",
            thinkingConfig: { thinkingBudget: 1024 }
        } 
    });
    return JSON.parse(response.text || '{}');
  }

  async optimizeSkin(image: string, tone: string, light: string, texture: string, shape: string, references: string[]): Promise<string> {
    const ai = this.getAI();
    const model = 'gemini-3-pro-image-preview';
    const parts = [{ text: "Skin retouching." }, { inlineData: { data: image.split(',')[1], mimeType: image.split(';')[0].split(':')[1] } }];
    const response = await ai.models.generateContent({ 
        model, 
        contents: { parts }, 
        config: { imageConfig: { aspectRatio: "3:4", imageSize: "2K" } }
    });
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
    throw new Error('渲染失败');
  }

  async analyzeData(rawData: string): Promise<string> {
    const ai = this.getAI();
    const response = await ai.models.generateContent({ 
        model: 'gemini-3-pro-preview', 
        contents: `分析数据：${rawData}`,
        config: {
            thinkingConfig: { thinkingBudget: 4096 }
        }
    });
    return response.text || '';
  }
}

export const geminiService = new GeminiService();
