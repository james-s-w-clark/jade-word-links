import { WORD_POOL } from "./words.js";

// Genuine Chinese connecting-clue generator & bilingual explainer for Jade Word Links (玉盘连词).
// Uses shared semantic tags and curated cross-theme bridges, always avoiding characters
// that already appear in either target word.

const TAG_CLUES = {
  festival: [
    { zh: "团圆", py: "tuán yuán", en: "Reunion", whyZh: "都让人联想到节日的团聚氛围", whyEn: "both evoke festive gathering and reunion" },
    { zh: "过节", py: "guò jié", en: "Celebrating a holiday", whyZh: "都是充满节日气息的元素", whyEn: "both are classic holiday symbols" },
    { zh: "年味", py: "nián wèi", en: "Festive spirit", whyZh: "都能瞬间勾起热闹喜庆的节日感", whyEn: "both carry a lively festive atmosphere" },
  ],
  night: [
    { zh: "夜色", py: "yè sè", en: "Nightscape", whyZh: "都活跃在夜晚或暗色氛围里", whyEn: "both belong to the night and evening atmosphere" },
    { zh: "深夜", py: "shēn yè", en: "Late night", whyZh: "都常在夜深人静时出现", whyEn: "both are closely tied to late-night scenes" },
  ],
  sky: [
    { zh: "天空", py: "tiān kōng", en: "Sky", whyZh: "都出现在抬头仰望的高空", whyEn: "both appear high up in the sky" },
    { zh: "仰望", py: "yǎng wàng", en: "Looking up", whyZh: "都需要抬起头去欣赏或寻找", whyEn: "both make you look up toward the heavens" },
  ],
  light: [
    { zh: "光芒", py: "guāng máng", en: "Radiance", whyZh: "都与发光、闪耀或光影紧密相关", whyEn: "both shine, glow, or play with light" },
    { zh: "点亮", py: "diǎn liàng", en: "Illuminate", whyZh: "都能带来明亮醒目的视觉焦点", whyEn: "both light up a scene" },
  ],
  water: [
    { zh: "水面", py: "shuǐ miàn", en: "Water surface", whyZh: "都与水景、流动的水息息相关", whyEn: "both are directly connected to water" },
    { zh: "清凉", py: "qīng liáng", en: "Cool & refreshing", whyZh: "都带有水润、清爽的体感", whyEn: "both feel watery and refreshing" },
  ],
  ocean: [
    { zh: "航海", py: "háng hǎi", en: "Voyage at sea", whyZh: "都属于辽阔的海洋世界", whyEn: "both belong to the open sea and maritime world" },
    { zh: "深蓝", py: "shēn lán", en: "Deep blue", whyZh: "都让人想到蔚蓝神秘的大海", whyEn: "both evoke the deep blue ocean" },
  ],
  fire: [
    { zh: "炽热", py: "chì rè", en: "Blazing hot", whyZh: "都带有火焰、滚烫的能量感", whyEn: "both carry fiery heat and intensity" },
    { zh: "烟火", py: "yān huǒ", en: "Sparks & flames", whyZh: "都离不开火光与热烈氛围", whyEn: "both involve fire, sparks, or heat" },
  ],
  food: [
    { zh: "美味", py: "měi wèi", en: "Delicious", whyZh: "都是让人垂涎的吃喝风味", whyEn: "both are tasty foods or drinks" },
    { zh: "舌尖", py: "shé jiān", en: "On the palate", whyZh: "都属于饮食文化与味觉体验", whyEn: "both belong to culinary flavors" },
  ],
  sweet: [
    { zh: "甜蜜", py: "tián mì", en: "Sweetness", whyZh: "都带有甜甜的味道或幸福感", whyEn: "both share a sweet flavor or warm sweetness" },
  ],
  warm: [
    { zh: "温暖", py: "wēn nuǎn", en: "Warmth", whyZh: "都能给人暖融融的舒适感觉", whyEn: "both bring cozy warmth and comfort" },
  ],
  cold: [
    { zh: "寒冬", py: "hán dōng", en: "Chilly winter", whyZh: "都与冰雪、低温的清冷感相连", whyEn: "both belong to icy, chilly settings" },
  ],
  winter: [
    { zh: "冬日", py: "dōng rì", en: "Wintertime", whyZh: "都是冬天最具代表性的画面", whyEn: "both are signature winter scenes" },
  ],
  summer: [
    { zh: "盛夏", py: "shèng xià", en: "Midsummer", whyZh: "都充满夏天的气息与记忆", whyEn: "both evoke lively summer days" },
  ],
  spring: [
    { zh: "春日", py: "chūn rì", en: "Springtime", whyZh: "都属于万物复苏的春天", whyEn: "both herald the arrival of spring" },
  ],
  ancient: [
    { zh: "古风", py: "gǔ fēng", en: "Classical style", whyZh: "都带有浓厚的历史与古典韵味", whyEn: "both carry a classic historical aura" },
    { zh: "岁月", py: "suì yuè", en: "Ages past", whyZh: "都沉淀着悠久的时间与故事", whyEn: "both reflect deep history and tradition" },
  ],
  chinese: [
    { zh: "国风", py: "guó fēng", en: "Chinese heritage", whyZh: "都是极具代表性的中华文化符号", whyEn: "both are iconic symbols of Chinese culture" },
    { zh: "东方", py: "dōng fāng", en: "Eastern", whyZh: "都散发着鲜明的东方意象", whyEn: "both carry distinct Eastern aesthetics" },
  ],
  royal: [
    { zh: "宫廷", py: "gōng tíng", en: "Imperial court", whyZh: "都带有尊贵华丽的皇室气派", whyEn: "both evoke regal, imperial grandeur" },
  ],
  martial: [
    { zh: "武侠", py: "wǔ xiá", en: "Wuxia", whyZh: "都让人立刻想到刀光剑影的武侠世界", whyEn: "both come straight out of a wuxia martial-arts world" },
  ],
  myth: [
    { zh: "传说", py: "chuán shuō", en: "Legend", whyZh: "都出自神话志怪或民间传说", whyEn: "both belong to myths and legends" },
  ],
  luck: [
    { zh: "吉祥", py: "jí xiáng", en: "Auspicious", whyZh: "都寄托着好运、祈福的美好寓意", whyEn: "both symbolize good fortune and blessings" },
  ],
  red: [
    { zh: "火红", py: "huǒ hóng", en: "Fiery red", whyZh: "在视觉上都以鲜明的红色为标志", whyEn: "both are visually defined by vibrant red" },
  ],
  gold: [
    { zh: "璀璨", py: "cuǐ càn", en: "Golden & gleaming", whyZh: "都带有耀眼尊贵的金色光泽", whyEn: "both gleam with golden brilliance" },
  ],
  white: [
    { zh: "纯白", py: "chún bái", en: "Pure white", whyZh: "都以洁净明亮的白色为主要印象", whyEn: "both share a crisp, pure-white image" },
  ],
  color: [
    { zh: "绚丽", py: "xuàn lì", en: "Colorful & vivid", whyZh: "都以丰富耀眼的色彩吸引目光", whyEn: "both stand out for vivid, rich colors" },
  ],
  flying: [
    { zh: "飞翔", py: "fēi xiáng", en: "Soaring", whyZh: "都能离开地面、在空中自由穿梭", whyEn: "both take flight through the air" },
  ],
  speed: [
    { zh: "疾速", py: "jí sù", en: "High speed", whyZh: "都给人风驰电掣的快节奏感", whyEn: "both convey swiftness and momentum" },
  ],
  sound: [
    { zh: "回响", py: "huí xiǎng", en: "Resonance", whyZh: "都靠独特的声音让人印象深刻", whyEn: "both are memorable for their sound" },
  ],
  music: [
    { zh: "旋律", py: "xuán lǜ", en: "Melody", whyZh: "都属于音乐与节奏的艺术", whyEn: "both belong to music and melody" },
  ],
  art: [
    { zh: "雅致", py: "yǎ zhì", en: "Artistic & refined", whyZh: "都充满审美意趣与艺术表现力", whyEn: "both express artistry and aesthetic craft" },
  ],
  craft: [
    { zh: "匠心", py: "jiàng xīn", en: "Craftsmanship", whyZh: "都讲究精巧细致的手艺与雕琢", whyEn: "both highlight skilled craftsmanship" },
  ],
  mystery: [
    { zh: "悬疑", py: "xuán yí", en: "Suspense", whyZh: "都笼罩着未知与耐人寻味的神秘感", whyEn: "both carry an air of mystery and intrigue" },
  ],
  secret: [
    { zh: "机密", py: "jī mì", en: "Confidential", whyZh: "都围绕着隐藏线索与不为人知的秘密", whyEn: "both revolve around hidden secrets" },
  ],
  magic: [
    { zh: "奇幻", py: "qí huàn", en: "Fantasy", whyZh: "都带有超越现实的奇幻色彩", whyEn: "both belong to a magical fantasy realm" },
  ],
  dream: [
    { zh: "梦幻", py: "mèng huàn", en: "Dreamlike", whyZh: "都像梦里一样浪漫又充满想象力", whyEn: "both feel dreamy and imaginative" },
  ],
  romantic: [
    { zh: "浪漫", py: "làng màn", en: "Romance", whyZh: "都自带温柔动人的浪漫氛围", whyEn: "both carry a gentle, romantic mood" },
  ],
  journey: [
    { zh: "远行", py: "yuǎn xíng", en: "Journey", whyZh: "都指向出发、旅行与探索远方", whyEn: "both evoke travel and setting off afar" },
  ],
  adventure: [
    { zh: "探险", py: "tàn xiǎn", en: "Expedition", whyZh: "都充满未知挑战与冒险精神", whyEn: "both spark a spirit of adventure" },
  ],
  treasure: [
    { zh: "珍宝", py: "zhēn bǎo", en: "Precious gem", whyZh: "都是稀缺珍贵、令人向往的宝物", whyEn: "both are rare and prized treasures" },
  ],
  space: [
    { zh: "星际", py: "xīng jì", en: "Interstellar", whyZh: "都属于浩瀚宇宙与太空探索", whyEn: "both belong to outer space and the cosmos" },
  ],
  tech: [
    { zh: "科幻", py: "kē huàn", en: "Sci-fi", whyZh: "都代表前沿科技与未来想象", whyEn: "both point to technology and sci-fi" },
  ],
  science: [
    { zh: "探索", py: "tàn suǒ", en: "Discovery", whyZh: "都体现人类探索自然规律的智慧", whyEn: "both connect to scientific discovery" },
  ],
  wisdom: [
    { zh: "智慧", py: "zhì huì", en: "Wisdom", whyZh: "都离不开思考、学识与头脑", whyEn: "both represent intellect and wisdom" },
  ],
  game: [
    { zh: "博弈", py: "bó yì", en: "Strategy & play", whyZh: "都是斗智斗勇的趣味游戏", whyEn: "both involve playful strategy and competition" },
  ],
  party: [
    { zh: "热闹", py: "rè nao", en: "Lively & bustling", whyZh: "都最适合大家聚在一起狂欢", whyEn: "both thrive in lively social gatherings" },
  ],
  celebration: [
    { zh: "欢庆", py: "huān qìng", en: "Celebration", whyZh: "都出现在值得举杯庆祝的时刻", whyEn: "both mark joyous celebrations" },
  ],
  childhood: [
    { zh: "童年", py: "tóng nián", en: "Childhood", whyZh: "都能瞬间勾起无忧无虑的儿时回忆", whyEn: "both bring back nostalgic childhood memories" },
  ],
  home: [
    { zh: "居家", py: "jū jiā", en: "Homey", whyZh: "都充满日常生活的烟火与归属感", whyEn: "both feel warm, familiar, and homey" },
  ],
  street: [
    { zh: "市井", py: "shì jǐng", en: "Street life", whyZh: "都透着接地气的街头巷尾烟火气", whyEn: "both capture lively everyday street culture" },
  ],
  city: [
    { zh: "都市", py: "dū shì", en: "Metropolis", whyZh: "都是现代城市生活的典型切片", whyEn: "both belong to modern city life" },
  ],
  calm: [
    { zh: "宁静", py: "níng jìng", en: "Serenity", whyZh: "都能让人放慢脚步、内心平静", whyEn: "both invite calm and quiet reflection" },
  ],
  nature: [
    { zh: "山野", py: "shān yě", en: "Wilderness", whyZh: "都属于生机勃勃的大自然", whyEn: "both belong to the natural world" },
  ],
  animal: [
    { zh: "生灵", py: "shēng líng", en: "Creatures", whyZh: "都是充满灵气的动物形象", whyEn: "both are vivid living creatures" },
  ],
  mountain: [
    { zh: "登高", py: "dēng gāo", en: "Climbing high", whyZh: "都与巍峨山峰和俯瞰视野相连", whyEn: "both connect to mountains and high peaks" },
  ],
  power: [
    { zh: "震撼", py: "zhèn hàn", en: "Awe-inspiring", whyZh: "都蕴含着强烈磅礴的力量感", whyEn: "both project raw power and impact" },
  ],
  danger: [
    { zh: "惊险", py: "jīng xiǎn", en: "Thrilling", whyZh: "都带有紧张刺激的冒险张力", whyEn: "both bring thrilling tension and risk" },
  ],
  brave: [
    { zh: "无畏", py: "wú wèi", en: "Fearless", whyZh: "都彰显勇敢迎难而上的气魄", whyEn: "both embody courage and boldness" },
  ],
  hero: [
    { zh: "英雄", py: "yīng xióng", en: "Heroism", whyZh: "都带有挺身而出的侠义或英雄气概", whyEn: "both embody heroic spirit" },
  ],
  story: [
    { zh: "传奇", py: "chuán qí", en: "Epic tale", whyZh: "都像一段引人入胜的好故事", whyEn: "both belong to rich storytelling" },
  ],
  movie: [
    { zh: "大片", py: "dà piàn", en: "Blockbuster", whyZh: "都很有银幕戏剧张力和画面感", whyEn: "both feel straight out of a movie" },
  ],
  time: [
    { zh: "流年", py: "liú nián", en: "Passing time", whyZh: "都让人感受到时光流转的痕迹", whyEn: "both highlight the passage of time" },
  ],
  memory: [
    { zh: "怀旧", py: "huái jiù", en: "Nostalgia", whyZh: "都带着温暖的旧时光滤镜", whyEn: "both evoke warm nostalgia" },
  ],
  stage: [
    { zh: "登台", py: "dēng tái", en: "On stage", whyZh: "都属于聚光灯下的精彩表演", whyEn: "both belong in the spotlight of performance" },
  ],
  work: [
    { zh: "职场", py: "zhí chǎng", en: "Workday", whyZh: "都与日常忙碌的工作节奏有关", whyEn: "both tie into everyday work and hustle" },
  ],
  gift: [
    { zh: "心意", py: "xīn yì", en: "Thoughtful gift", whyZh: "都适合用来表达祝福与心意", whyEn: "both are meaningful ways to share affection" },
  ],
  round: [
    { zh: "圆满", py: "yuán mǎn", en: "Full & round", whyZh: "在外形或寓意上都指向圆润圆满", whyEn: "both share a round shape or sense of wholeness" },
  ],
  shadow: [
    { zh: "暗影", py: "àn yǐng", en: "Shadows", whyZh: "都藏在明暗交错的影子里", whyEn: "both move through light and shadow" },
  ],
  paper: [
    { zh: "纸墨", py: "zhǐ mò", en: "Paper & ink", whyZh: "都以纸张为载体记录美感或信息", whyEn: "both live on paper and print" },
  ],
  health: [
    { zh: "养生", py: "yǎng shēng", en: "Wellness", whyZh: "都关乎调养身心与健康活力", whyEn: "both focus on health and well-being" },
  ],
  balance: [
    { zh: "和谐", py: "hé xié", en: "Harmony", whyZh: "都追求恰到好处的稳态与协调", whyEn: "both embody harmony and equilibrium" },
  ],
};

// Cross-tag bridges for when two words don't share an exact tag
const PAIR_BRIDGES = [
  { a: "food", b: "night", zh: "宵夜", py: "xiāo yè", en: "Late-night snack", whyZh: "夜晚配上美食，就是最治愈的宵夜场景", whyEn: "nighttime + food naturally add up to a late-night snack" },
  { a: "food", b: "street", zh: "烟火气", py: "yān huǒ qì", en: "Street-food warmth", whyZh: "街头与美食交织出热腾腾的市井烟火气", whyEn: "street life + food capture bustling local flavor" },
  { a: "food", b: "journey", zh: "特产", py: "tè chǎn", en: "Local specialty", whyZh: "旅途和风味结合，让人想到各地特色美食", whyEn: "travel + food point to regional specialties" },
  { a: "food", b: "art", zh: "摆盘", py: "bǎi pán", en: "Culinary art", whyZh: "食物与审美结合，讲究色香味俱全", whyEn: "food + artistry come together in fine presentation" },
  { a: "food", b: "science", zh: "分子料理", py: "fēn zǐ liào lǐ", en: "Food science", whyZh: "饮食遇上科技与科学，充满奇妙实验感", whyEn: "food + science blend into culinary experimentation" },
  { a: "animal", b: "royal", zh: "祥瑞", py: "xiáng ruì", en: "Auspicious emblem", whyZh: "生灵与皇室尊贵相配，自古便是吉祥瑞兽的象征", whyEn: "creatures + royalty recall auspicious imperial emblems" },
  { a: "animal", b: "story", zh: "寓言", py: "yù yán", en: "Fable", whyZh: "动物与故事结合，就像经典的民间寓言", whyEn: "animals + storytelling create classic fables" },
  { a: "animal", b: "art", zh: "花鸟画", py: "huā niǎo huà", en: "Bird-and-flower painting", whyZh: "灵动生物与艺术相映，很有传统画卷意境", whyEn: "creatures + art evoke traditional nature paintings" },
  { a: "nature", b: "art", zh: "写生", py: "xiě shēng", en: "Sketching nature", whyZh: "把自然风光与艺术灵感定格在画面里", whyEn: "nature + art meet in painting from life" },
  { a: "nature", b: "tech", zh: "未来感", py: "wèi lái gǎn", en: "Futuristic contrast", whyZh: "自然景象与现代科技碰撞出奇妙的未来想象", whyEn: "nature + tech create a striking futuristic vibe" },
  { a: "nature", b: "city", zh: "度假", py: "dù jià", en: "Getaway", whyZh: "从都市抽离奔向自然，正是理想度假画面", whyEn: "city + nature suggest escaping on a getaway" },
  { a: "ancient", b: "modern", zh: "穿越", py: "chuān yuè", en: "Time travel", whyZh: "古典与现代同框，充满跨越时空的穿越感", whyEn: "ancient + modern immediately evoke time travel" },
  { a: "ancient", b: "tech", zh: "国潮", py: "guó cháo", en: "Neo-Chinese trend", whyZh: "传统底蕴融合现代科技，就是当下流行的国潮", whyEn: "heritage + modern tech blend into neo-Chinese style" },
  { a: "place", b: "mystery", zh: "密室", py: "mì shì", en: "Escape room", whyZh: "特定空间加上神秘线索，很有密室解谜的味道", whyEn: "a location + mystery feel just like an escape room" },
  { a: "place", b: "journey", zh: "打卡", py: "dǎ kǎ", en: "Must-visit spot", whyZh: "旅途与地标相遇，让人忍不住去探索打卡", whyEn: "a landmark + travel make a classic must-visit spot" },
  { a: "role", b: "story", zh: "主角", py: "zhǔ jué", en: "Protagonist", whyZh: "人物身份配上剧情氛围，立刻有故事主角的既视感", whyEn: "a character role + story make a clear protagonist" },
  { a: "role", b: "movie", zh: "演艺", py: "yǎn yì", en: "Cinema role", whyZh: "角色形象与银幕感结合，很有影视剧张力", whyEn: "a distinct persona + cinema create a movie character" },
  { a: "role", b: "work", zh: "达人", py: "dá rén", en: "Expert / Pro", whyZh: "鲜明身份加上专业技能，凸显行家里手", whyEn: "a role + craft/work highlight a skilled pro" },
  { a: "music", b: "night", zh: "夜曲", py: "yè qǔ", en: "Nocturne", whyZh: "夜晚伴随乐声，自带温柔的夜曲意境", whyEn: "music + night create a classic nocturne mood" },
  { a: "water", b: "fire", zh: "冰火", py: "bīng huǒ", en: "Fire & water contrast", whyZh: "水与火的强烈反差，碰撞出戏剧性的张力", whyEn: "water + fire form a dramatic elemental contrast" },
  { a: "cold", b: "warm", zh: "反差", py: "fǎn chā", en: "Warm-cold contrast", whyZh: "一冷一暖相互映衬，最容易形成鲜明反差", whyEn: "cold + warm pair up through vivid contrast" },
  { a: "light", b: "shadow", zh: "光影", py: "guāng yǐng", en: "Light & shadow", whyZh: "明与暗相生相伴，构成极具层次的光影画面", whyEn: "light + shadow naturally compose a visual scene" },
  { a: "sky", b: "ocean", zh: "海天", py: "hǎi tiān", en: "Sea meets sky", whyZh: "高空与大海相连，呈现出辽阔的海天一色", whyEn: "sky + ocean meet on a vast horizon" },
  { a: "dream", b: "childhood", zh: "幻想", py: "huàn xiǎng", en: "Wonder & imagination", whyZh: "童心与梦境交汇，充满天马行空的幻想", whyEn: "childhood + dreams spark pure imagination" },
  { a: "festival", b: "gift", zh: "礼盒", py: "lǐ hé", en: "Gift box", whyZh: "佳节与赠礼相伴，传递满满的仪式感", whyEn: "festivals + gifts come together in holiday gifting" },
  { a: "chinese", b: "food", zh: "中华美食", py: "Zhōng huá měi shí", en: "Chinese cuisine", whyZh: "传统文化与饮食风味结合，满是地道中国味", whyEn: "Chinese heritage + food evoke classic Chinese flavors" },
  { a: "chinese", b: "art", zh: "非遗", py: "fēi yí", en: "Intangible heritage", whyZh: "传统中式意象与工艺结合，很有非遗传承感", whyEn: "Chinese tradition + craft recall cultural heritage" },
  { a: "play", b: "party", zh: "团建", py: "tuán jiàn", en: "Group fun", whyZh: "玩乐与聚会气氛相得益彰，适合多人同乐", whyEn: "play + party make for great group fun" },
];

const GENERAL_FALLBACKS = [
  { zh: "奇遇", py: "qí yù", en: "Unexpected encounter", whyZh: "两个看似毫不相干的意象放在一起，就像一段天马行空的奇遇", whyEn: "two unexpected concepts colliding feel like a whimsical encounter" },
  { zh: "跨界", py: "kuà jiè", en: "Crossover", whyZh: "把不同领域的元素混搭在一起，形成很有记忆点的跨界组合", whyEn: "blending two distinct worlds makes a memorable crossover" },
  { zh: "反差感", py: "fǎn chā gǎn", en: "Sharp contrast", whyZh: "当两个词风格迥异时，用「反差」把它们的强烈对比串起来", whyEn: "when two words feel worlds apart, their sharp contrast is the link" },
  { zh: "想象力", py: "xiǎng xiàng lì", en: "Imagination", whyZh: "把这两个毫不相干的画面拼进同一个脑洞故事里", whyEn: "combining two unrelated ideas into one imaginative scene" },
];

function sharesAnyChar(clueZh, wordA, wordB) {
  const forbidden = new Set([...(wordA?.zh || ""), ...(wordB?.zh || "")]);
  for (const ch of clueZh) {
    if (forbidden.has(ch)) return true;
  }
  return false;
}

/**
 * Returns an ordered array of genuine Chinese connecting clue ideas for (wordA, wordB).
 * Each item: { zh, py, en, whyZh, whyEn }
 */
export function getClueSuggestions(wordA, wordB) {
  if (!wordA || !wordB) return [];

  const tagsA = new Set(wordA.tags || []);
  const tagsB = new Set(wordB.tags || []);
  const results = [];
  const seenZh = new Set();

  const pushUnique = (item) => {
    if (!item || seenZh.has(item.zh)) return;
    if (sharesAnyChar(item.zh, wordA, wordB)) return;
    seenZh.add(item.zh);
    results.push(item);
  };

  // 1. Direct shared tags (strongest semantic connections)
  for (const tag of tagsA) {
    if (tagsB.has(tag) && TAG_CLUES[tag]) {
      for (const candidate of TAG_CLUES[tag]) {
        pushUnique({
          ...candidate,
          whyZh: `「${wordA.zh}」和「${wordB.zh}」${candidate.whyZh}，用「${candidate.zh}」能自然串起两者。`,
          whyEn: `${wordA.en || wordA.zh} and ${wordB.en || wordB.zh}: ${candidate.whyEn}.`,
        });
      }
    }
  }

  // 2. Cross-tag bridges (e.g. food + night -> 宵夜)
  for (const bridge of PAIR_BRIDGES) {
    const matchForward = tagsA.has(bridge.a) && tagsB.has(bridge.b);
    const matchReverse = tagsA.has(bridge.b) && tagsB.has(bridge.a);
    if (matchForward || matchReverse) {
      pushUnique({
        zh: bridge.zh,
        py: bridge.py,
        en: bridge.en,
        whyZh: `「${wordA.zh}」+「${wordB.zh}」：${bridge.whyZh}。`,
        whyEn: `${wordA.en || wordA.zh} + ${wordB.en || wordB.zh}: ${bridge.whyEn}.`,
      });
    }
  }

  // 3. Creative fallback ideas if no direct tag overlap
  if (results.length < 2) {
    for (const fb of GENERAL_FALLBACKS) {
      pushUnique({
        ...fb,
        whyZh: `「${wordA.zh}」与「${wordB.zh}」没有直接同类标签：${fb.whyZh}。`,
        whyEn: `No direct category match—${fb.whyEn}.`,
      });
    }
  }

  return results;
}

// Lookup Pinyin & English gloss for any known clue word (from suggestions or word pool)
const CLUE_META_INDEX = (() => {
  const map = new Map();
  for (const list of Object.values(TAG_CLUES)) {
    for (const item of list) map.set(item.zh, { py: item.py, en: item.en });
  }
  for (const item of PAIR_BRIDGES) {
    map.set(item.zh, { py: item.py, en: item.en });
  }
  for (const item of GENERAL_FALLBACKS) {
    map.set(item.zh, { py: item.py, en: item.en });
  }
  for (const item of WORD_POOL) {
    if (!map.has(item.zh)) map.set(item.zh, { py: item.py, en: item.en });
  }
  return map;
})();

export function lookupClueMeta(zh) {
  if (!zh) return null;
  return CLUE_META_INDEX.get(zh.trim()) || null;
}
