// 运营演练，仅含合成流量。每行依次为曝光、精准点击、精准订单、泛词点击、泛词订单。
const sample=[
 [1230,21,1,11,1],[1420,30,3,14,0],[1280,25,2,12,0],[1640,34,3,17,0],
 [1390,27,2,13,0],[1430,28,2,15,1],[1610,35,3,18,0],
 [1450,24,2,24,0],[1690,32,3,31,1],[1530,27,2,28,1],[1850,34,3,43,0],
 [1620,31,2,33,1],[1880,36,3,46,1],[1980,41,3,50,2]
];
const product={
 F1:'旅行线材收纳包，橄榄绿，型号 PB-01。',
 F2:'上盖有 4 个独立弹力环，可分别固定卷好的线材。',
 F3:'底部有 1 个带拉链的网袋，用于分类收纳小配件。',
 F4:'闭合外尺寸 20 × 12 × 5 cm，约 7.9 × 4.7 × 2.0 in。没有实测内尺寸。',
 F5:'只售 1 个空包。线材、充电器和其他道具均不随附。'
};
const brands=[
 ['Thule','Subterra 2 PowerShuttle · Small','27.95 USD','将外尺寸、弹力环与口袋分开介绍。','在第二张图写清闭合外尺寸，提醒买家核对自己的配件。','https://www.thule.com/en-us/organizers/electronic-organizers/thule-subterra-2-powershuttle-_-3205037'],
 ['Bellroy','Tech Kit','价格未核实','用平摊取物和弹力理线解释收纳方式。','演示抽取单条线材。不借用对方的磁吸或平摊特性。','https://bellroy.com/products/tech-kit'],
 ['Peak Design','Tech Pouch · Small','$44.96（页面促销）','区分单包与带线材、充电器的不同套装。','主图只放空包，场景图用英文注明道具不随附。','https://www.peakdesign.com/products/tech-pouch']
];
const words=[
 ['travel cable organizer','旅行理线','标题','用途和旅行场景都明确，优先在标题 A 测试。','F1 + F2'],
 ['tech pouch','通用数码包','标题','覆盖多种配件，意图较宽。用标题 B 对照。','Peak Design 品类名称'],
 ['cable organizer','整理线材','正文','也可能指桌面理线器，搭配包和旅行语境。','F1'],
 ['olive green tech pouch','颜色筛选','正文','颜色与样品一致，宜自然融入要点。','F1'],
 ['elastic cable loops','固定结构','正文','清楚表达四个独立环的用途。','F2'],
 ['zippered mesh pocket','分区收纳','正文','对应真实设定的网袋和拉链。','F3'],
 ['cord organizer pouch','同义表达','备选','与核心词重复，预留给另一版短描述。','F1 同义扩展'],
 ['electronics organizer','跨品类收纳','备选','涵盖较大电子产品，继续核实买家预期。','品类扩展'],
 ['travel accessories bag','旅行杂物','备选','可能吸引洗漱用品客群，先单独观察。','场景扩展'],
 ['charger organizer','收纳充电头','备选','未实测具体型号，不能承诺兼容性。','F4 + 场景图'],
 ['USB cable pouch','收纳数据线','备选','避免暗示特定标准或随附数据线。','F2 + F5'],
 ['small tech bag','尺寸偏好','备选','小巧是相对判断，先展示尺寸。','F4'],
 ['waterproof electronics bag','防水保护','排除','没有防水测试或认证。','性能边界'],
 ['cable organizer with charger','寻找套装','排除','仅售空包，可能引发包装误解。','F5'],
 ['hard shell travel case','硬壳防护','排除','没有硬壳结构依据。','结构边界'],
 ['laptop sleeve','收纳电脑','排除','使用对象不同，外尺寸也不匹配。','F1 + F4'],
 ['shockproof tech case','防摔保护','排除','未做跌落或抗冲击测试。','性能边界'],
 ['magnetic tech pouch','磁吸结构','排除','其他商品的卖点，样品未设定磁吸。','Bellroy 对照']
];
const promptBase='请为 Amazon 美国站制作两条英文候选标题、五条英文卖点和一段英文描述。核心词 travel cable organizer 与 tech pouch。商品资料如下。\n'+Object.entries(product).map(([id,text])=>id+' '+text).join('\n');
const prompts=[promptBase,promptBase+'\n只用已知事实，两个标题仅改变关键词表达。标出每条对应的事实编号和中文理由。说明外尺寸以闭合状态为准。禁写未经核实的性能、兼容性和赠品。另列待确认项。'];
const draft={
 titles:['Olive Green Travel Cable Organizer with 4 Elastic Loops','Tech Pouch for Travel with Zippered Mesh Pocket'],
 bullets:['Give each cable its own loop.','See small items through the mesh pocket.','Use the zipper to close the pocket.','The olive organizer measures 20 × 12 × 5 cm.','Includes one empty pouch.'],
 detail:'Organize your cables for the next trip. Four loops separate cords, and a zippered mesh pocket holds small accessories. Cables and charger sold separately.'
};
const listing={
 titles:['Travel Cable Organizer with 4 Elastic Loops, Olive Green','Tech Pouch for Travel with 4 Elastic Loops, Olive Green'],
 bullets:['Four elastic cable loops give coiled cords separate spots.','Use the zippered mesh pocket for small accessories.','Look for the olive green pouch in your travel bag.','Closed exterior measures about 7.9 × 4.7 × 2.0 in (20 × 12 × 5 cm).','Includes one pouch only. Cables and charger are not included.'],
 detail:'Pack coiled cords in four separate loops and keep small accessories in the mesh pocket. Check the closed dimensions before choosing this travel organizer. Accessories shown are for illustration only.'
};
const reasons=[['F2','说明线材如何分开放，避免承诺永不打结。'],['F3','网袋用途可从结构直接解释。'],['F1','用颜色帮助识别，无需夸大便携性。'],['F4','标明闭合外尺寸，英寸保留一位小数。'],['F5','直接排除随附配件的误解。']];
const trendLink='https://trends.google.com/trends/explore?date=today%2012-m&geo=US&q=travel%20cable%20organizer,tech%20pouch,cable%20organizer';
if(typeof module!=='undefined')module.exports={sample,product,words,listing,draft,prompts,reasons,brands};
