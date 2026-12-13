// Campus directory. The ten architectural studies supply their own camera coordinates.
// Views use [east, south, targetEast, targetSouth, eyeHeight, targetHeight] in metres.
import historic from './guide-historic.json' with {type:'json'}
import engineering from './guide-engineering.json' with {type:'json'}
import colleges from './guide-colleges.json' with {type:'json'}
import sports from './guide-sports.json' with {type:'json'}
const stories={...historic,...engineering,...colleges,...sports}

export const places = [
  {
    id:'all', en:'Campus overview', zh:'校园全景', aliases:'Nashville Vanderbilt University Vandy main campus arboretum Vanderbilt 范德比尔特大学 纳什维尔 鸟瞰',
  },
  {
    id:'kirkland', en:'Kirkland Hall', aliases:'Historic Core administration main building clock tower 老校区 行政楼 钟塔 钟楼',
  },
  {
    id:'sony', en:'17th & Horton (Sony Building)', aliases:'Sony Building 17th & Horton 17th and Horton 18th and Horton 1400 18th Ave S Sony Music BMG RCA DSI LIVE College of Connected Computing Data Science Institute Department of Computer Science CS CCC Peabody Little Sisters of the Poor 计算机系 数据科学 研究楼',
  },
  {
    id:'isis', en:'ISIS Building', aliases:'VUSE ISIS ICONS ISDE 1025 16th Ave S Institute for Convergent Software Integrated Systems Institute for Software Integrated Systems Music Row CS software 软件集成系统研究所 软件工程 计算机',
  },
  {
    id:'sony-steps', en:'17th & Horton · Horton Ave Entrance',aliases:'AI Fridays Sony Entrance Sony 入口 Sony 门口 Sony 台阶 front stairs entrance 门口台阶 入口',
  },
  {
    id:'kirkland-detail', en:'Kirkland Hall · Main Entrance',aliases:'Kirkland Entrance Kirkland 入口 Kirkland 门口 Kirkland 台阶 Kirkland portal doorway 入口 拱门',
  },
  {
    id:'stevenson-detail', en:'Stevenson Center · Courtyard',aliases:'Stevenson SC courtyard Stevenson 中庭 Stevenson 庭院 连接廊 庭院',
  },
  {
    id:'spire', en:'Above the clock tower',aliases:'Kirkland skyline aerial 全景 校园航拍 老校区',
    view:[53,-413,-86,-322,66,29]
  },
  {
    id:'court', en:'West End from above',aliases:'Zeppos tower Vanderbilt Place skyline 校园航拍 西区书院',
    view:[-635,-296,-473,-188,115,39]
  },
  {
    id:'mall', en:'Peabody Esplanade',aliases:'Wyatt skyline aerial 校园航拍 长廊',
    view:[319,266,280,468,81,8]
  },
  {
    id:'esb', en:'Engineering and Science Building', aliases:"ESB VINSE Wondry Wond'ry The Wond’ry 1212 25th Ave S Innovation Pavilion VUSE Central 创客空间 创新中心 工学院",
  },
  {
    id:'fgh', en:'Featheringill Hall', aliases:'FGH Adams Atrium Design Day CS Immersion Featheringill–Jacobs Hall Jacobs Hall VUSE engineering School of Engineering CS 工学院 计算机 Jacobs Hall',
  },
  {
    id:'stevenson', en:'Stevenson Center', aliases:'SC SC1 SC2 SC3 SC4 SC5 SC6 Stevenson Science and Engineering Math Mathematics Science Library Round Building NMR ACCRE 高性能计算 数学 理工楼 科学图书馆',
  },
  {
    id:'olin', en:'Olin Hall', aliases:'Olin Hall of Engineering OH 2400 Highland Ave engineering VUSE chemical materials 机械工程 化学工程',
    view:[-239.4,248,-294,227,1.73,12.5]
  },
  {
    id:'alumni-lawn', en:'Alumni Lawn', aliases:'Founders Walk Rites of Spring lawn historic core 古树 校友大草坪 音乐节',
    view:[-177.8,-208.5,-173,-273,1.73,4]
  },
  {
    id:'alumni', en:'Alumni Hall', aliases:'Alumni Hall historic core Collegiate Gothic student center 校友楼 哥特式',
    view:[-154.4,-300,-119,-327,1.72,6]
  },
  {
    id:'oldgym', en:'Historic Old Gym', aliases:'Historic Old Gym Undergraduate Admissions visitor center 本科招生办 招生办公室 访客中心',
    view:[-223.4,-355.9,-234,-376,1.73,4.5]
  },
  {
    id:'library', en:'Central Library', aliases:'Library Lawn Heard Libraries Central and Divinity Libraries Jean and Alexander Heard Library Tree of Learning Greg Wyatt bronze 大图书馆 Library Lawn  赫德图书馆 青铜树 知识之树',
    view:[68.6,-78.8,137,-82,1.71,7.2]
  },
  {
    id:'buttrick', en:'Buttrick Hall', aliases:'College of Arts and Science A&S humanities Historic Core 人文学科 文理学院',
    view:[8,-91.2,-50,-93,1.78,6.5]
  },
  {
    id:'sarratt', en:'Sarratt & Rand', aliases:'Sarratt Student Center Rand Hall Rand Dining Hall Sarratt Cinema Sarratt  兰德食堂 电影院',
    view:[-146.2,-223.4,-133,-173,1.74,5.4]
  },
  {
    id:'baker', en:'Baker Building', aliases:'Graduate Village Graduate and Professional Student Village Terrace Place Broadway 21st Avenue South 研究生区 研究生村',
    view:[93,-478.7,146,-545,42,20]
  },
  {
    id:'kissam', en:'Kissam Center', aliases:'Warren College Moore College Kissam Quad residential 沃伦书院 摩尔书院 宿舍',
    view:[-1.8,-401.4,10,-488,28,8]
  },
  {
    id:'ingram', en:'E. Bronson Ingram College', aliases:'EBI E Bronson Ingram residential college residence hall 宿舍 寄宿学院',
    view:[-204.7,-323.8,-149,-396,29,9]
  },
  {
    id:'zeppos', en:'Zeppos College & West End Tower', aliases:'Nicholas S. Zeppos Residential College West End Avenue tower dormitory 西区高塔 西端塔 住宿书院',
  },
  {
    id:'wyatt', en:'Wyatt Center', aliases:'Peabody College Peabody Lawn Esplanade Wyatt Center for Education 皮博迪 教育学院 大草坪',
  },
  {
    id:'peabody', en:'Peabody Library', aliases:'Peabody Education Library Iris Cafe terrace education Peabody College 图书馆 教育学院',
    view:[296.2,284.1,252,278,1.75,6]
  },
  {
    id:'commons', en:'The Commons Center', aliases:'Ingram Commons Martha Rivers Ingram Commons Campus Peabody first year dining hall freshmen 宿舍 新生食堂 新生社区',
    view:[376.8,327.1,438,357,1.72,7]
  },
  {
    id:'blair', en:'Blair School of Music', aliases:'Highland Martha Rivers Ingram Center for the Performing Arts Ingram Hall Turner Hall Choral Hall Performing Arts 高地区  Ingram Hall  演出',
    view:[-353,748,-374,734,1.72,6.3]
  },
  {
    id:'rec', en:'Recreation & Wellness Center', aliases:'The Rec David Williams II Recreation and Wellness Center athletics gym fitness swimming climbing 运动中心 游泳馆 健身房 攀岩',
    view:[-762.6,469.5,-611,508,16,3]
  },
  {
    id:'memorial', en:'Memorial Gymnasium', aliases:'Memorial Gym Memorial Magic basketball volleyball Commodores 篮球馆 排球馆',
    view:[-413.3,-60.8,-474,54,19,9]
  },
  {
    id:'hawkins', en:'Hawkins Field', aliases:'Charles Hawkins Field VandyBoys baseball ballpark Athletics 比赛 棒球',
  },
  {
    id:'stadium', en:'FirstBank Stadium', aliases:'Dudley Field Vanderbilt Stadium football Commodores Athletics 橄榄球场  Dudley Field  美式足球',
  },
  {
    id:'triangle', en:'Triangle Neighborhood', aliases:'Natchez Trace West End Avenue Vanderbilt Place 31st Avenue Innovation Neighborhood west side 西侧 创新区',
    view:[-870.6,113,-758,86,45,2]
  },
  {
   id:'isis-detail',en:'ISIS Building · 16th Ave Entrance',aliases:'ISIS Entrance ISIS 入口 ISIS 门口 ISIS 台阶 office 1025 Music Row ICONS steps 入口 台阶',
  },
  {id:'fallyn',en:'Fallyn Apartments',aliases:'Fallyn Apartment Midtown Hotel Fraye Broadway 110 19th Avenue S 公寓 住宅 酒店'},
  {id:'fallyn-entry',en:'Fallyn Apartments · 19th Avenue Entrance',aliases:'Fallyn entrance 门口 入口 公寓门口'},
  {
    id:'hattiebs',en:'Hattie B’s Hot Chicken · Midtown',
    aliases:'HattieB Hattie Bs Hattie B’s Midtown Hattie B Midtown Nashville hot chicken 112 19th Ave S 112 19th Avenue South Fallyn 楼下 HattieB 炸鸡 纳什维尔辣炸鸡 热鸡 辣鸡 餐厅'
  },
  {
    id:'hattiebs-detail',en:'Hattie B’s · 19th Avenue Entrance',
    aliases:'Hattie B’s entrance HattieB entrance HattieB 门口 HattieB 入口 Hattie B’s 门口 Hattie B’s 入口 Hattie B’s sign porch patio hearts mural 炸鸡店门口 招牌 爱心墙 露台'
  }
].map(p=>{
  const intro=stories[p.id]
  if(!intro)throw new Error('Missing introduction for '+p.id)
  return {...p,intro}
})

export const routes = [
  {zh:'老校园与西区书院',en:'Historic core & West End',ids:['baker','kissam','kirkland','alumni','alumni-lawn','ingram','oldgym','zeppos']},
  {zh:'从工程楼到 Music Row',en:'Engineering to Music Row',ids:['esb','olin','fgh','stevenson','buttrick','library','peabody','wyatt','commons','sony','isis']},
  {zh:'比赛日与音乐厅',en:'Game day & the concert hall',ids:['sarratt','memorial','hawkins','stadium','triangle','rec','blair']},
  {zh:'从校园到 Hattie B’s',en:'Campus to Hattie B’s',ids:['kirkland','kissam','baker','fallyn','hattiebs']}
];

// Match short abbreviations as tokens so they cannot bridge two words.
const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[’'.]/g,'').replace(/[-\s]+/g,' ').trim()
const directory=places.map(place=>{
  const {en,zh='',aliases='',intro}=place
  return {place,name:clean(en),names:clean(aliases+' '+zh),
    copy:[...intro.zh,...intro.en].map(clean),near:/-steps$|-detail$/.test(place.id)}
})
export function searchPlaces(input){
  const q=clean(input)
  if(!q)return places
  const compact=q.replaceAll(' ','')
  const short=/^[a-z]{1,3}$/.test(q)
  const hasWord=s=>s.split(/[^a-z0-9]+/).includes(q)
  return directory.map(({place,name,names,copy,near})=>{
    const rank=name===q?0:name.startsWith(q)?1:hasWord(names)?2:
      (hasWord(name)||(!short&&name.replaceAll(' ','').includes(compact)))?3:
      (!short&&names.replaceAll(' ','').includes(compact))?4:
      copy.some(s=>short?hasWord(s):s.includes(q))?6:10
    return {place,score:rank+(near ? .45 : 0)}
  }).filter(x=>x.score<10).sort((a,b)=>a.score-b.score).map(x=>x.place)
}
