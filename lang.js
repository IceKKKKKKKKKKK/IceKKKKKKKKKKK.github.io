// The page in Chinese, and the switch in the top left corner that chooses between the two.
// The page itself is written in English. Here each piece of its text has a Chinese counterpart,
// looked up by the English wording and not by where it sits, so a sentence that is later edited
// or moved in index.html simply stays in English until its new wording is added below.
// Names, paper titles, authors, venues, numbers and terms of art are left as they are.
// Self-contained: it builds its own button. It runs before home.js, so that the introduction is
// typed in the language that was chosen last time.
(() => {
  const ZH = {
    // Introduction
    'MSCV @ Carnegie Mellon Robotics Institute': 'MSCV @ 卡内基梅隆大学机器人研究所',
    'Resume': '简历',
    'Email': '邮箱',
    'swipe to discover more of me.': '左右滑动，看看更多的我。',
    'hold to compare': '按住对比',
    'L · original photo': 'L · 原图',
    'R · generated view': 'R · 生成视图',
    'Back ×': '返回 ×',
    'Reset ×': '复原 ×',

    // Research: what every project shares
    'Research': '研究',
    'Paper': '论文',
    'Code': '代码',
    'Dataset': '数据集',
    'Project': '项目主页',
    'How it works': '工作原理',
    'Architecture': '架构',
    'Components': '组成',
    'What’s new': '创新点',
    'Results': '结果',

    // UniGenStereo: the viewer
    'City (CG)': '城市（CG）',
    'Hall': '大厅',
    'Lake (real)': '湖边（实拍）',
    'Scene': '场景',
    'Baseline': '基线',
    'Left input': '左目输入',
    'Generated': '生成结果',
    'Right GT': '右目真值',

    // UniGenStereo: how it works
    'One model with one set of weights turns a monocular video into stereo, whether it is given dense disparity, a calibrated camera baseline, or nothing but the clip.':
      '同一个模型、同一套权重，就能把单目视频变成立体视频：无论给它的是稠密视差、标定好的相机基线，还是只有视频本身。',
    'Left video': '左目视频',
    'monocular input': '单目输入',
    'Geometry head': '几何头',
    'predicts g = f/Z': '预测 g = f/Z',
    'Disparity': '视差',
    'D = B × g, or supplied': 'D = B × g，或直接给定',
    'Forward warp': '前向映射',
    'latent, coords, mask': '潜变量、坐标、掩码',
    'denoises the right view': '去噪得到右目',
    'Right video': '右目视频',
    'at baseline B': '基线为 B',
    'One model, three inputs': '一个模型，三种输入',
    'Dense disparity is given': '给定稠密视差',
    'used as it is; the geometry head is never invoked': '直接使用，不调用几何头',
    'Only the baseline B is known': '只知道基线 B',
    'D = B × predicted g': 'D = B × 预测的 g',
    'Nothing but the video': '只有视频',
    'a standard interpupillary baseline stands in for B': '用标准瞳距充当基线 B',
    'Backbone: Wan2.1-1.3B. Left and right latents share one frame axis, so 3D self-attention runs within and across views.':
      '主干：Wan2.1-1.3B。左右目的潜变量共用同一条帧轴，因此 3D 自注意力既在视图内、也在视图间进行。',
    'Geometry head: 9.5M parameters reading DiT blocks 8, 14, 20 and 26, with DPT-style fusion and two 3×3×3 temporal convolutions.':
      '几何头：950 万参数，读取 DiT 的第 8、14、20、26 个 block，采用 DPT 式融合和两个 3×3×3 时序卷积。',
    'Conditioning: every disparity source yields the same 27 channels (warped latent 16, coordinates 10, mask 1), so no setting needs its own module.':
      '条件输入：任何来源的视差都得到相同的 27 个通道（映射后的潜变量 16、坐标 10、掩码 1），因此没有哪种设置需要专门的模块。',
    'Predict f/Z, not depth.': '预测 f/Z，而不是深度。',
    'The ratio is independent of the baseline: one prediction serves every rig, and changing B alone steers the disparity.':
      '这个比值与基线无关：一次预测适用于任何相机组，只改 B 就能控制视差。',
    'Geometry from the generator.': '几何来自生成器本身。',
    'The head reads the video backbone itself instead of calling a separate depth network.':
      '几何头直接读取视频主干的特征，而不是调用单独的深度网络。',
    'Two-stage training.': '两阶段训练。',
    'Dense ground truth supervises the head first. Then the generation loss reaches it through a differentiable warp, while 14 external stereo datasets supervise geometry only.':
      '先用稠密真值监督几何头；随后生成损失通过可微的映射回传到它，同时 14 个外部立体数据集只监督几何。',
    'input settings led on PSNR, SSIM, LPIPS, FID and FVD (StereoGenBench)':
      '种输入设置在 PSNR、SSIM、LPIPS、FID 和 FVD 上全部领先（StereoGenBench）',
    'PSNR lead with monocular input alone': '仅用单目输入时的 PSNR 领先幅度',
    'generated disparity follows the requested baseline, median per scene': '生成视差随指定基线变化的拟合度，各场景中位数',
    'PSNR over Eye2Eye on real head-mounted capture': '在真实头戴设备拍摄的数据上，PSNR 高出 Eye2Eye',

    // StereoGenBench
    'Camera': '相机',
    'A benchmark that makes the camera baseline a controlled variable: every scene is rendered by six calibrated cameras, so the same content exists at many baselines.':
      '一个把相机基线变成受控变量的基准：每个场景都由六台标定相机渲染，因此同样的内容有多种基线的版本。',
    'How it is built': '构建流程',
    'Sample': '采样',
    'scene, lens, rig, camera path': '场景、镜头、相机组、相机轨迹',
    'Filter': '筛选',
    'visibility, collisions, continuity': '可见性、碰撞、连续性',
    'Render': '渲染',
    'six cameras: RGB and metric depth': '六台相机：RGB 与度量深度',
    'Validate': '校验',
    'automatic checks, then a manual pass': '先自动检查，再人工复核',
    'Export': '导出',
    'baselines, intrinsics,': '基线、内参、',
    'per-frame': '逐帧',
    'poses': '位姿',
    'Three evaluation tiers': '三个评测层级',
    'Target-view geometry is given': '给定目标视图的几何',
    'tests synthesis and inpainting under known geometry': '在几何已知的条件下考察合成与补全',
    'Target camera is given': '给定目标相机',
    'baseline and intrinsics, but no depth or disparity': '有基线和内参，但没有深度或视差',
    'Left view only': '只有左目视图',
    'the method relies on its own implicit geometry': '方法只能依靠自身隐含的几何',
    'Design': '设计',
    'Scenes: an Unreal Engine pipeline proposes a map, character, animation, spawn point and camera path, and renders only the proposals that pass validation.':
      '场景：基于 Unreal Engine 的流程先提出地图、角色、动画、出生点和相机轨迹的组合，只渲染通过校验的方案。',
    'Rig: six cameras on a rectified lateral array, giving up to 15 calibrated pairs of the same scene.':
      '相机组：六台相机排成经过校正的横向阵列，同一场景最多可得到 15 组标定好的视图对。',
    'Baselines: IPD_Gaussian around 6.38 cm, Uniform over 1–150 cm, and a train-only Pairwise_Uniform family.':
      '基线：IPD_Gaussian 集中在 6.38 cm 附近，Uniform 覆盖 1–150 cm，另有仅用于训练的 Pairwise_Uniform 系列。',
    'Per scene: focal length sampled from 18–85 mm; 1280×1280 video, 81 frames at 15 fps.':
      '每个场景：焦距在 18–85 mm 之间采样；1280×1280 视频，81 帧，15 fps。',
    'Baseline as a variable.': '把基线当作变量。',
    'Most stereo datasets fix the rig at capture time. Here matched content is rendered across calibrated baselines.':
      '多数立体数据集在采集时就固定了相机组；这里同一内容会在多种标定基线下渲染。',
    'Results by input.': '按输入分组报告结果。',
    'Methods are grouped by what they receive, not ranked on a single leaderboard.':
      '方法按它们得到的输入分组，而不是排在同一张榜单上。',
    'Geometry diagnostics.': '几何诊断指标。',
    'A match error tracks how stereo-matchable structure changes; a disparity-scale error measures drift from the target camera.':
      '匹配误差反映可供立体匹配的结构如何变化；视差尺度误差衡量相对目标相机的偏移。',
    'Open pipeline.': '流程公开。',
    'Dataset, evaluation code, reference results and the generation pipeline are released.':
      '数据集、评测代码、参考结果和生成流程均已发布。',
    'At a glance': '数据一览',
    'scenes from 25 maps: 7,754 train, 739 evaluation': '个场景，来自 25 张地图：训练 7,754，评测 739',
    'calibrated view pairs per scene': '每个场景的标定视图对',
    'adjacent camera spacing': '相邻相机的间距',
    'public methods in the reference results': '参考结果涵盖的公开方法',

    // Genesis
    'Zoom': '缩放',
    'Seed': '种子',
    'Filled': '补全',
    'From a few seed tiles at any zoom level and position, Genesis completes the whole map pyramid, consistent across scales and seamless between neighbours.':
      '只需任意缩放层级、任意位置的几张种子瓦片，Genesis 就能补全整座地图金字塔，跨尺度一致，相邻瓦片之间无缝。',
    'Seeds': '种子',
    'any zoom, any position': '任意层级、任意位置',
    'Align': '对齐',
    'to one working level': '到同一个工作层级',
    'Outpaint': '外扩',
    'complete that level': '补全这一层级',
    'Super-resolve': '超分辨率',
    '×2 down to the leaves': '逐级 ×2，直到叶子层',
    'Repair': '修复',
    're-outpaint worst seams': '重新外扩最差的接缝',
    'Downsample': '下采样',
    'fill coarser levels': '填充更粗的层级',
    'Three operators on the quadtree': '四叉树上的三种算子',
    'Vertical, generative': '纵向，生成式',
    'one 256×256 parent → 512×512 mosaic of its four children': '一张 256×256 父瓦片 → 四张子瓦片拼成的 512×512 图',
    'Horizontal, generative': '横向，生成式',
    'completes a tile from any subset of its known quadrants': '根据任意几个已知象限补全整张瓦片',
    'Vertical, deterministic': '纵向，确定性',
    'bicubic downsampling, so parents equal their children': '双三次下采样，保证父瓦片与子瓦片一致',
    'Both generators are JiT flow-matching transformers that work directly in pixel space, with no VAE.':
      '两个生成器都是 JiT 流匹配 Transformer，直接在像素空间工作，不用 VAE。',
    'SR cross-attends to parent pixel tokens and frozen satellite-pretrained DINOv3 tokens; the zoom level enters through AdaLN.':
      'SR 对父瓦片的像素 token 和冻结的卫星预训练 DINOv3 token 做交叉注意力；缩放层级通过 AdaLN 注入。',
    'OP attends only to known patches and restores known pixels after every sampling step, so seeds are preserved exactly.':
      'OP 只关注已知的 patch，并在每个采样步之后恢复已知像素，因此种子被原样保留。',
    'The engine outpaints the most-constrained windows first, then super-resolves the stitched mosaic in one seam-free pass.':
      '引擎先外扩约束最多的窗口，再对拼好的整图一次性做无接缝的超分辨率。',
    'A new task.': '一个新任务。',
    'Multi-scale tile completion: fill a whole quadtree from sparse seeds, consistent vertically and horizontally.':
      '多尺度瓦片补全：从稀疏的种子填满整棵四叉树，纵向和横向都保持一致。',
    'One engine, two directions.': '一个引擎，两个方向。',
    'Earlier models extend imagery across space or refine it across scale. Composing both lets any seed reach any other tile.':
      '以往的模型要么在空间上扩展影像，要么在尺度上细化影像；把两者组合起来，任何种子都能到达任何其他瓦片。',
    'Built for satellite tiles.': '为卫星瓦片而设计。',
    'Parent pixels and DINOv3 semantics anchor each refinement; zoom-conditioned AdaLN sets the scale.':
      '父瓦片的像素和 DINOv3 语义为每次细化提供锚点；以缩放层级为条件的 AdaLN 决定尺度。',
    'dense500.': 'dense500。',
    '500 fully observed depth-4 quadtrees of 85 tiles each, with pyramid-level metrics.':
      '500 棵完整观测的 4 层四叉树，每棵 85 张瓦片，并配有金字塔级的指标。',
    'mean FID, super-resolution (': '平均 FID，超分辨率（',
    '); next-best baseline 28.70': '）；次优基线为 28.70',
    'mean FID, outpainting (': '平均 FID，外扩（',
    '); next-best baseline 10.48': '）；次优基线为 10.48',
    'ground resolution spanned by dense500': 'dense500 覆盖的地面分辨率',

    // Education
    'Education': '教育经历',
    'Aug 2026': '2026 年 8 月',
    'Dec 2027': '2027 年 12 月',
    '(expected)': '（预计）',
    'Aug 2022': '2022 年 8 月',
    'Dec 2025': '2025 年 12 月',
    'Carnegie Mellon University': '卡内基梅隆大学',
    'M.S. in Computer Vision': '计算机视觉硕士',
    'Robotics Institute': '机器人研究所',
    'Washington University in St. Louis': '圣路易斯华盛顿大学',
    'B.S. in Computer Science': '计算机科学学士',
    'Minor in Mathematics': '辅修数学',
    'Magna Cum Laude': 'Magna Cum Laude（极优等荣誉）',
    'Dean’s List': '院长嘉许名单',
    'Albums': '相册',
    'Time': '时间',
    'Coordinates': '坐标',
    // The albums' pixel maps
    'PITTSBURGH, PA': '匹兹堡',
    'ST. LOUIS, MO': '圣路易斯',
    'DOWNTOWN': '市中心',
    'OAKLAND': '奥克兰',
    'SOUTH SIDE': '南区',
    'ALLEGHENY': '阿勒格尼河',
    'MONONGAHELA': '莫农加希拉河',
    'OHIO': '俄亥俄河',
    'FOREST PARK': '森林公园',
    'GATEWAY ARCH': '大拱门',
    'Gateway Arch': '大拱门',
    'MISSISSIPPI': '密西西比河',
    // The albums: places and captions (the English is Yangzhi's; work/edu-captions.json)
    'Pittsburgh · Oakland': '匹兹堡 · 奥克兰区',
    'Pittsburgh · Station Square': '匹兹堡 · 车站广场',
    'Pittsburgh · South Side': '匹兹堡 · 南区',
    'WashU · Brookings Hall': 'WashU · Brookings 楼',
    'WashU · Danforth Campus': 'WashU · Danforth 校区',
    'WashU · East End': 'WashU · 东区',
    'WashU · Field House': 'WashU · 体育馆',
    'WashU · Mudd Field': 'WashU · Mudd 草坪',
    'WashU · Olin Library': 'WashU · Olin 图书馆',
    'WashU · Campus walk': 'WashU · 校园小路',
    'WashU · Forsyth Boulevard': 'WashU · Forsyth 大道',
    'WashU · South 40': 'WashU · South 40 宿舍区',
    'St. Louis · Downtown': '圣路易斯 · 市中心',
    'St. Louis · Art Museum': '圣路易斯 · 美术馆',
    'St. Louis · Skinker DeBaliviere': '圣路易斯 · Skinker DeBaliviere 街区',
    'Forest Park · Golf Course': 'Forest Park · 高尔夫球场',
    'Forest Park · Kennedy Forest': 'Forest Park · 肯尼迪森林',
    'Outside Gates, under the CMU banner': 'Gates 楼外，CMU 的旗子下',
    'The Cathedral of Learning from the steps': '从台阶上看学习大教堂',
    'Walking to Gates': '走去 Gates',
    'Gates from below': '从楼下看 Gates',
    'A walkway to a side door on campus': '校园里通往侧门的步道',
    'Gates windows and blue sky': 'Gates 的窗和蓝天',
    'Downtown Pittsburgh from the car': '车里看匹兹堡市中心',
    'Fall trees on the South Side': '南区的秋天',
    'Steps down to the river': '去河边的台阶',
    'A gray November afternoon': '十一月，阴天的下午',
    'In the sun, graduation week': '毕业周，阳光下',
    'May 2026': '2026 年 5 月',
    'Mar 2023': '2023 年 3 月',
    'Aug 2023': '2023 年 8 月',
    // "Discussion on GENESIS with lab mates": GENESIS is a link, so the words around it are two pieces.
    'Discussion on': '讨论 ',
    'with lab mates': '，和实验室同学一起',
    'In my gown under the Brookings arch': '穿着学位袍，在 Brookings 拱门下',
    'With a friend, graduation week': '毕业周，和朋友一起',
    'The ceremony from the stands': '在看台上看典礼',
    'Sunrise over campus': '校园日出',
    'On the lawn at sunrise': '日出时的草坪',
    'Dawn behind the trees': '树后的晨光',
    'A path in early spring': '早春的小路',
    'A daffodil on the last day of March': '三月最后一天的水仙',
    'Sunset on Shepley Drive': 'Shepley Drive 的日落',
    'The first week of fall term': '秋季学期第一周',
    'The Arch from Market Street': '从市场街看大拱门',
    'Assyrian statues at the art museum': '美术馆里的亚述石像',
    'After the tornado, from my window': '龙卷风过后，我窗外',
    'The art museum in the fog at night': '夜雾里的美术馆',
    'Snow in Kennedy Forest, by the zoo': '动物园旁的肯尼迪森林，下雪了',
    'Edited': '修图版',
    'Original': '原图',

    // Personal life
    'Personal Life': '个人生活',
    'Chess': '国际象棋',
    'Max Verstappen · Red Bull Racing': '马克斯·维斯塔潘 · 红牛车队',
    'Formula 1': 'F1',
    'Circuit': '赛道',
    'Barcelona · 2016': '巴塞罗那 · 2016',
    'His first win, at eighteen, in his first race for Red Bull.': '首胜：十八岁，代表红牛出战的第一场比赛。',
    'Spielberg · Red Bull Ring': '斯皮尔伯格 · 红牛环',
    'The team’s home race, which he won in 2018 and 2019.': '车队的主场，他在 2018 和 2019 年在这里夺冠。',
    'Zandvoort · 2021–2023': '赞德沃特 · 2021–2023',
    'His home race. It came back in 2021 and he won it three years running.': '他的主场。2021 年重返赛历后，他连赢三年。',
    'Suzuka · 2022': '铃鹿 · 2022',
    'Where he sealed his second title.': '在这里锁定第二个世界冠军。',
    'Yas Marina · 2021': '亚斯码头 · 2021',
    'Yas Marina · 2026': '亚斯码头 · 2026',
    'His best comeback, and a farewell to GP.': '最精彩的一次逆转，也是和 GP 的告别。',
    'His first title, won on the last lap of the season.': '第一个世界冠军，在赛季最后一圈拿下。',
    'League of Legends': '英雄联盟',
    'Red Bull Racing': '红牛车队',
    'Max Verstappen': '马克斯·维斯塔潘',
    'Peak': '巅峰段位',
    'Diamond': '钻石',
    'Lane': '位置',
    'Top': '上单',
    'Favorite Team': '最喜欢的战队',
    'Camille': '卡蜜尔',
    'Fiora': '菲奥娜',
    'Gwen': '格温',
    'Aatrox': '亚托克斯',
    'Your move': '该你走了',
    'Thinking…': '思考中…',
    'Check. Your move.': '将军，该你走了。',
    'Checkmate. You win.': '将死，你赢了。',
    'Checkmate. The engine wins.': '将死，引擎获胜。',
    'Draw by stalemate': '逼和',
    'Draw: not enough material to mate': '和棋：子力不足以将死',
    'Draw by the fifty-move rule': '和棋：五十回合规则',
    'Draw by repetition': '和棋：三次重复局面',
    'New game': '新对局',
    'Undo': '悔棋',
    'Swap sides': '交换先后手',
  };
  // The introduction has its own line breaks in each language, so it is swapped whole.
  const INTRO_ZH = '你好，我是 Ice。<br class="wide">我对视觉感知、多模态学习和生成模型感兴趣。';

  const root = document.documentElement;
  const intro = document.querySelector('.interests');
  const introEn = intro ? intro.innerHTML : '';
  const stored = () => { try { return localStorage.getItem('lang'); } catch { return null; } };
  const keep = value => { try { localStorage.setItem('lang', value); } catch {} };
  const wording = text => text.replace(/\s+/g, ' ').trim();

  // The English a piece of text had, by the node that holds it; and by its Chinese, for a copy of
  // that node made since (the links in the bottom strip are copies of the ones under the name).
  const written = new WeakMap(), back = new Map();
  // Not the introduction (swapped whole), this switch, or the Ask strip apart from its links.
  function mine(node) {
    const el = node.parentElement;
    if (!el || el.closest('script,style,noscript,.interests,#lang,#ask-void')) return false;
    return !el.closest('#ask') || !!el.closest('.ask-links');
  }
  function toChinese(node) {
    const zh = ZH[wording(node.data)];
    if (!zh || !mine(node)) return;
    written.set(node, node.data);
    if (!back.has(zh)) back.set(zh, node.data);
    node.data = zh;
  }
  function toEnglish(node) {
    const en = written.get(node) ?? back.get(node.data);
    if (en !== undefined && ZH[wording(en)] === node.data) node.data = en;
  }
  function each(scope, change) {
    if (scope.nodeType === Node.TEXT_NODE) return change(scope);
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(change);
  }
  // The page writes some of its labels as it is used ("Back ×", the eye that is open, a school's
  // name over its photo). In Chinese those are caught here as they appear.
  const watcher = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') toChinese(record.target);
      else record.addedNodes.forEach(node => { if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.ELEMENT_NODE) each(node, toChinese); });
    }
  });

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'lang';
  button.innerHTML = '<span lang="en">EN</span><i aria-hidden="true">/</i><span lang="zh-Hans">中文</span>';
  const [en, , zh] = button.children;

  // The name itself is drawn in pixels and stays as it is. In Chinese the Chinese name is set
  // under it, and leads the title of the tab.
  const NAME_ZH = '崔仰之', TITLE_ZH = '崔仰之 · 卡内基梅隆大学';
  const titleEn = document.title;
  const zhName = document.createElement('p');
  zhName.className = 'zh-name';
  zhName.lang = 'zh-Hans';
  zhName.textContent = NAME_ZH;
  zhName.hidden = true;
  document.querySelector('.signature')?.after(zhName);

  let lang = 'en';
  // home.js listens for this: before the change it settles the typed introduction, after it
  // types the new one.
  const tell = phase => document.dispatchEvent(new CustomEvent('pagelanguage', { detail: { lang, phase } }));
  function speak(next, first) {
    if (!first) tell('before');
    lang = next;
    const chinese = lang === 'zh';
    root.lang = chinese ? 'zh-Hans' : 'en';
    zhName.hidden = !chinese;
    document.title = chinese ? TITLE_ZH : titleEn;
    if (intro && (chinese || !first)) intro.innerHTML = chinese ? INTRO_ZH : introEn;
    if (chinese) {
      each(document.body, toChinese);
      watcher.observe(document.body, { subtree: true, childList: true, characterData: true });
    } else {
      watcher.disconnect();
      each(document.body, toEnglish);
    }
    en.classList.toggle('on', !chinese);
    zh.classList.toggle('on', chinese);
    // The label is in the language it switches to, for the reader who needs it.
    button.lang = chinese ? 'en' : 'zh-Hans';
    button.setAttribute('aria-label', chinese ? 'Switch to English' : '切换到中文');
    button.title = chinese ? 'English' : '中文';
    if (!first) { keep(lang); tell('after'); }
  }
  button.addEventListener('click', () => speak(lang === 'zh' ? 'en' : 'zh'));
  document.body.prepend(button);
  speak(stored() === 'zh' ? 'zh' : 'en', true);
  // The head of the page holds it back while a Chinese reader's choice is applied.
  root.classList.remove('zh-pending');
})();
