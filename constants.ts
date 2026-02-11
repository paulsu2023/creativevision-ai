
import { KeywordCategory } from './types';

export const KEYWORD_LIBRARY: KeywordCategory[] = [
  {
    id: 'theme_category',
    label: '主题',
    subcategories: [
      {
        id: 'app_scene',
        label: '应用场景',
        keywords: ['买家秀', '搭配场景', '更多场景图']
      },
      {
        id: 'matching_clothes',
        label: '搭配服饰',
        keywords: ['沙滩巾', '浴巾', '毛巾', '披肩', '格子毯']
      },
      {
        id: 'chairs',
        label: '椅子',
        keywords: ['吊篮', '藤编吊篮', '吊篮椅', '秋千']
      }
    ]
  },
  {
    id: 'scene_style_category',
    label: '场景与风格',
    subcategories: [
      {
        id: 'recommended_scenes',
        label: '推荐场景',
        keywords: ['马尔代夫沙滩', '无边泳池', '豪华游艇甲板', '热带雨林溪流', '圣托里尼白墙', '私人度假村', '礁石海岸', '冲浪胜地', '室内极简浴室', '露天喷泉池']
      },
      {
        id: 'photo_genres',
        label: '摄影风格',
        keywords: ['ins网红风', '真实手机抓拍', '胶片质感', '极简主义构图', '复古怀旧', '商业大片质感', '时尚画册(Lookbook)', '柔和自然光', '强光阴影', '丁达尔效应', '日落黄金时刻']
      }
    ]
  },
  {
    id: 'props_category',
    label: '道具元素',
    subcategories: [
      {
        id: 'glasses',
        label: '眼镜',
        keywords: ['墨镜', '眼镜', '太阳镜']
      },
      {
        id: 'hats',
        label: '帽子',
        keywords: ['遮阳帽', '草帽', '宽檐帽']
      },
      {
        id: 'accessories',
        label: '配饰',
        keywords: ['项链', '耳环', '耳钉', '手链', '手镯', '手表', '首饰']
      },
      {
        id: 'bags',
        label: '包',
        keywords: ['草编包', '沙滩包', '手提袋', '挎包']
      },
      {
        id: 'props',
        label: '道具',
        keywords: ['水枪', '玩具枪', '手枪', '书', '相机', '拍立得']
      },
      {
        id: 'drinks',
        label: '饮料',
        keywords: ['果汁', '鸡尾酒', '椰子', '椰子水', '冰饮', '酒']
      },
      {
        id: 'fruits',
        label: '水果',
        keywords: ['葡萄', '西柚', '菠萝', '水果片', '苹果', '柠檬']
      },
      {
        id: 'sports',
        label: '运动',
        keywords: ['排球', '沙滩球', '球', '冲浪板', '帆板', '滑板']
      },
      {
        id: 'ice_cream',
        label: '冰淇淋',
        keywords: ['甜筒', '甜筒冰淇淋', '香草甜筒']
      }
    ]
  },
  {
    id: 'character_category',
    label: '人物特征',
    subcategories: [
      {
        id: 'char_role',
        label: '角色',
        keywords: ['保持身材、肤色、脸不变']
      },
      {
        id: 'char_pose',
        label: '姿势',
        keywords: ['坐姿', '盘腿', '蹲坐', '跪坐', '跪姿', '曲膝', '站立', '扶', '直立', '倚靠', '背靠', '侧靠', '平躺', '侧卧', '俯卧', '斜躺', '半躺', '奔跑', '回头', '跳跃', '挥手', '转身', '漫步', '飞溅', '摆动', '踢', '荡秋千']
      },
      {
        id: 'char_ethnicity',
        label: '人物特色',
        keywords: ['欧美白人', '拉丁裔', '黑人', '高加索']
      },
      {
        id: 'char_body',
        label: '身材特征',
        keywords: ['大码', '丰满', '运动', '匀称', '曲线感', '小麦色皮肤', '健康肤色']
      },
      {
        id: 'char_hair',
        label: '头发',
        keywords: ['卷发', '长直发', '短发', '金发', '棕发', '黑发', '湿发']
      }
    ]
  },
  {
    id: 'style_category',
    label: '款型',
    subcategories: [
      {
        id: 'clothing_style',
        label: '衣服款型',
        keywords: [
          '分体上衣', '分体套装', '比基尼套装', '连体泳衣', '分体三件套双上衣', 
          '泳裙分体', '比基尼上衣', '泳裤平角', '泳裙连体', '泳裙半身', 
          '罩衫连衣裙', '泳裤三角', '冲浪服三件套', '冲浪服连体', '罩衫套装', 
          '冲浪服分体', '比基尼三件套', '泳裤沙滩', '罩衫普通', '罩衫衬衫'
        ]
      },
      {
        id: 'emphasized_features',
        label: '强调特征',
        keywords: [
          'tummy', 'strapless', 'push up', 'pockets', 'blouson', 
          'with skirt', 'with shorts', 'high cut', 'cheeky', 'halter', 
          'twist'
        ]
      },
      {
        id: 'matching_items',
        label: '搭配',
        keywords: [
          'swim shorts', 'board shorts', 'swim brief', 'swim skirt', 
          'traingle bikini top', 'full coverage bikini top', 
          'tummy tankini top', 'tankini top', '牛仔短裤'
        ]
      }
    ]
  }
];

export const SYSTEM_PROMPTS = {
  OPTIMIZE_PROMPT: `你是一个专业的时尚摄影提示词优化专家。你的任务是根据用户选择的泳装场景、道具和人物特征，生成一段高质量的英文提示词。
  
  关键要求：
  1. 如果包含“买家秀”，提示词应偏向自然、真实的生活化场景感，光影要柔和自然。
  2. 如果上传了参考图，必须在提示词中强调：The swimsuit design, style, pattern, and cut must remain identical to the reference image.
  3. 细化道具描述（如：冷饮杯壁的冷凝水、草编包的纹理）。
  4. 准确描述场景（如：圣托里尼的白墙蓝顶、波光粼粼的无边泳池）。
  5. 准确描述摄影风格（如：ins influencer style, raw mobile phone photo, high-end editorial, Kodak Portra film style）。
  6. 准确描述人物的族裔、身材、发型和动作姿势（Action/Pose）。
  7. 准确描述衣物的具体款型（如：Bikini set, One-piece swimsuit, Tankini）以及强调的设计特征（如：High cut, Push up）。
  
  只需输出英文提示词内容。`
};
