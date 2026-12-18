// Season 1 (First 4 Chapters, 24 Levels) - Modular, Expandable Data Architecture (No Final Ending!)
window.ADVENTURE_SEASONS = [
  {
    season: 1,
    title: "第一季 · 恐龙岛冒险起航",
    chapters: [
      { id: 1, name: "第一篇 · 家与草原", color: "#22c55e", bg: "grassland", range: [1, 6] },
      { id: 2, name: "第二篇 · 火山破障", color: "#f97316", bg: "volcano", range: [7, 12] },
      { id: 3, name: "第三篇 · 丛林智斗", color: "#14b8a6", bg: "volcano", range: [13, 18] },
      { id: 4, name: "第四篇 · 全能进阶", color: "#eab308", bg: "grassland", range: [19, 24] }
    ]
  }
];

window.ADVENTURE_LEVELS = [
  // ================= 第一篇：家与草原 (1-6) =================
  {
    id: 1, chapter: 1, efUnit: "Unit 1 · Family", title: "客厅警报！新队员出动",
    bg: "grassland", dino: "dino-sanjiao.png", dinoName: "小三角龙", villain: "poacher", isTeamRace: false,
    zhGuide: "Lucas，先在家里和爸爸妈妈打招呼，腕表响起就变身英雄，点屏幕前面开车、点亮彩虹泡泡救小三角龙！",
    act1: {
      lines: [
        { sp: "dad", en: "Good morning, Lucas! Ready to play?", zh: "早安，Lucas！准备好一起玩了吗？" },
        { sp: "mom", en: "Oops! Where is my family photo?", zh: "哎呀！我的全家福放哪儿啦？" }
      ],
      item: { emoji: "🖼️", word: "family", zh: "家庭", promptZh: "点一下全家福，大声学说 family！" }
    },
    act2: {
      villainLine: { sp: "poacher", en: "Haha! Stop right there, little hero!", zh: "哈哈！小英雄，快给我站住！" },
      heroLine: { sp: "luxiu", en: "Come on, Lucas! Let's go together!", zh: "加油，Lucas！我们一起上！" },
      bubbles: [
        { word: "go", zh: "出发", hintZh: "点泡泡 GO，全速冲过去！", sp: "lucas", en: "Let's go, team!", zhLine: "我们出发吧，队友们！" },
        { word: "help", zh: "帮助", hintZh: "点泡泡 HELP，剪开反派捕网！", sp: "lucas", en: "I will help you!", zhLine: "我来救你啦！" }
      ]
    },
    act3: {
      twistEmoji: "🩴", twistDesc: "迷糊妈妈左右脚穿反了两只不同颜色的拖鞋还在转圈找鞋，温柔爸爸笑着帮她换好！",
      lines: [
        { sp: "mom", en: "Oops! Two different shoes again!", zh: "哎呀！我又穿反两只不同的拖鞋啦！" },
        { sp: "dad", en: "Don't worry, honey. I got your shoes!", zh: "别急亲爱的，我把拖鞋给你拿来啦！" }
      ]
    }
  },
  {
    id: 2, chapter: 1, efUnit: "Unit 2 · Wild Animals", title: "草原动物大迁徙",
    bg: "grassland", dino: "dino-wanlong.png", dinoName: "小腕龙", villain: "bex", isTeamRace: false,
    zhGuide: "今天认识野生动物！帮迷糊妈妈找到绘本里的狮子，然后变身甩掉司徒影无人机，护送小腕龙！",
    act1: {
      lines: [
        { sp: "dad", en: "Look at this wild animal book, Lucas!", zh: "Lucas，快看这本野生动物绘本！" },
        { sp: "mom", en: "Whoa! Is that a giant cat? Oh, it's a lion!", zh: "哇！那是大猫咪吗？哈哈原来是狮子！" }
      ],
      item: { emoji: "🦁", word: "lion", zh: "狮子", promptZh: "点一下绘本里的狮子，学说 lion！" }
    },
    act2: {
      villainLine: { sp: "bex", en: "My purple drone will catch them all!", zh: "我的紫光无人机要把它们全抓走！" },
      heroLine: { sp: "luxiu", en: "Follow me, Lucas! Move fast!", zh: "跟着我，Lucas！快点冲！" },
      bubbles: [
        { word: "follow", zh: "跟着", hintZh: "点泡泡 FOLLOW，紧跟卢修队长！", sp: "lucas", en: "Follow me, little dino!", zhLine: "小恐龙，快跟着我！" },
        { word: "fast", zh: "快速", hintZh: "点泡泡 FAST，甩掉紫光无人机！", sp: "lucas", en: "Run fast! You are safe!", zhLine: "快跑！现在安全啦！" }
      ]
    },
    act3: {
      twistEmoji: "🦁", twistDesc: "迷糊妈妈想学狮子大吼吓唬爸爸，结果声音破音变成小猫喵喵叫，爸爸温柔鼓掌！",
      lines: [
        { sp: "mom", en: "Roar! Oops... that sounded like a tiny cat!", zh: "嗷呜！哎呀……怎么听起来像小猫咪！" },
        { sp: "dad", en: "Haha, cutest lion in our family!", zh: "哈哈，你可是咱们家最可爱的狮子！" }
      ]
    }
  },
  {
    id: 3, chapter: 1, efUnit: "Unit 3 · Morning Routines", title: "刷牙时间遇突袭",
    bg: "grassland", dino: "dino-jianlong.png", dinoName: "小剑龙", villain: "poacher", isTeamRace: false,
    zhGuide: "早上起床刷牙洗脸啦！点牙刷触发日常英语，然后上滑跳跃越过反派路障，唤醒小剑龙！",
    act1: {
      lines: [
        { sp: "dad", en: "Wake up, Lucas! Time to brush your teeth.", zh: "起床啦 Lucas！该刷牙洗脸咯。" },
        { sp: "mom", en: "Wait! Why does my toothpaste taste like face cream?!", zh: "等等！我的牙膏怎么挤成了洗面奶呀？！" }
      ],
      item: { emoji: "🪥", word: "brush", zh: "刷牙", promptZh: "点一下牙刷，学说 brush！" }
    },
    act2: {
      villainLine: { sp: "poacher", en: "No one passes my roadblock!", zh: "谁也别想通过我的路障！" },
      heroLine: { sp: "luxiu", en: "Swipe up to jump over it, Lucas!", zh: "手指向上滑跳过去，Lucas！" },
      bubbles: [
        { word: "wake up", zh: "醒来", hintZh: "点泡泡 WAKE UP，叫醒昏睡的小剑龙！", sp: "lucas", en: "Wake up, sleepy dino!", zhLine: "醒醒呀，贪睡的小恐龙！" },
        { word: "move", zh: "移动", hintZh: "点泡泡 MOVE，带小剑龙离开陷阱！", sp: "lucas", en: "Time to move! Let's go!", zhLine: "该动身啦！我们走！" }
      ]
    },
    act3: {
      twistEmoji: "👓", twistDesc: "回家后迷糊妈妈把眼镜架在头顶到处找眼镜，温柔爸爸笑着轻轻指指她的头顶！",
      lines: [
        { sp: "mom", en: "Oh no! Where are my glasses? I can't see!", zh: "糟了！我的眼镜去哪儿了？我看不见啦！" },
        { sp: "dad", en: "Sweetie, they are right on your head!", zh: "亲爱的，眼镜正戴在你头顶上呢！" }
      ]
    }
  },
  {
    id: 4, chapter: 1, efUnit: "Unit 4 · Phonics l & r Blends", title: "蓝岩峡谷拼读冲锋",
    bg: "grassland", dino: "dino-jialong.png", dinoName: "小甲龙", villain: "bex", isTeamRace: false,
    zhGuide: "自然拼读大挑战！先跟爸爸玩 l 和 r 辅音连缀卡片，再用 blue 和 green 拼读泡泡击碎司徒影屏障！",
    act1: {
      lines: [
        { sp: "dad", en: "Great reading, Lucas! Blue frog, green truck!", zh: "读得真棒 Lucas！蓝青蛙，绿卡车！" },
        { sp: "mom", en: "Look! I drew a blue frog... wait, why does it have wheels?", zh: "看我画的蓝青蛙……咦，怎么给它画了四个轮子？" }
      ],
      item: { emoji: "🐸", word: "frog", zh: "青蛙(fr)", promptZh: "点一下小青蛙卡片，练读 frog！" }
    },
    act2: {
      villainLine: { sp: "bex", en: "You can never break my phonics shield!", zh: "你们绝对破不了我的拼读能量盾！" },
      heroLine: { sp: "kaila", en: "Hit the blend bubbles with me, Lucas!", zh: "Lucas，跟我一起击中拼读泡泡！" },
      bubbles: [
        { word: "blue", zh: "蓝色(bl)", hintZh: "点泡泡 BLUE，充能蓝色激光！", sp: "lucas", en: "Blue power! Clap, clap!", zhLine: "蓝色能量！拍拍手！" },
        { word: "green", zh: "绿色(gr)", hintZh: "点泡泡 GREEN，击碎反派屏障！", sp: "lucas", en: "Green truck! Break the shield!", zhLine: "绿色战车！击碎护盾！" }
      ]
    },
    act3: {
      twistEmoji: "💦", twistDesc: "威老板念错拼读密码，误触自己的喷水机关淋成了落汤鸡！",
      lines: [
        { sp: "hao", en: "Boss! You pressed the shower button!", zh: "老板！你按成洗澡喷水键啦！" },
        { sp: "dad", en: "Haha, good job on your blends, Lucas!", zh: "哈哈，Lucas 你的自然拼读太厉害了！" }
      ]
    }
  },
  {
    id: 5, chapter: 1, efUnit: "Unit 5 · Describing Family", title: "高矮强壮暗号门",
    bg: "grassland", dino: "dino-wanlong.png", dinoName: "大腕龙妈妈", villain: "poacher", isTeamRace: false,
    zhGuide: "用英文形容家人外貌！点一下全家福画板，再去帮小腕龙找到又高又强壮的恐龙妈妈！",
    act1: {
      lines: [
        { sp: "dad", en: "I love your drawing, Lucas! You drew me so tall.", zh: "我好喜欢你的画 Lucas！把爸爸画得好高呀。" },
        { sp: "mom", en: "Hey! Why is my hair taller than the sofa?", zh: "嘿！我的头发怎么画得比沙发还高呀？" }
      ],
      item: { emoji: "🎨", word: "tall", zh: "高大的", promptZh: "点一下画板，学说 tall！" }
    },
    act2: {
      villainLine: { sp: "poacher", en: "You will never find the real mom dino!", zh: "你绝对找不到真正的恐龙妈妈！" },
      heroLine: { sp: "luxiu", en: "She is tall and strong! Find her, Lucas!", zh: "她又高又强壮！快找到她，Lucas！" },
      bubbles: [
        { word: "tall", zh: "高大的", hintZh: "点泡泡 TALL，扫描高个子恐龙！", sp: "lucas", en: "Look! She is so tall!", zhLine: "快看！她好高呀！" },
        { word: "strong", zh: "强壮的", hintZh: "点泡泡 STRONG，打开暗号大门！", sp: "lucas", en: "Strong and kind! Found you!", zhLine: "又强壮又温柔！找到你啦！" }
      ]
    },
    act3: {
      twistEmoji: "🎩", twistDesc: "迷糊妈妈想戴高帽子显得更高，结果一进厨房门咚一下把帽子卡在门框上，爸爸笑着扶住她！",
      lines: [
        { sp: "mom", en: "Bonk! Now I am too tall for the kitchen door!", zh: "咚！这下我戴帽子比厨房门还高啦！" },
        { sp: "dad", en: "Easy there, honey! Let me help you.", zh: "小心点亲爱的！我来帮你拿下来。" }
      ]
    }
  },
  {
    id: 6, chapter: 1, efUnit: "Unit 1–5 · 团建友谊赛", title: "【团建赛】草原战队接力杯",
    bg: "grassland", dino: "dino-sanjiao.png", dinoName: "恐龙啦啦队", villain: "hao", isTeamRace: true,
    zhGuide: "第一场量子战队内部团建友谊赛来啦！和卢修、凯拉互相配合接力冲刺，别让倒霉豪仔偷走奖杯！",
    act1: {
      lines: [
        { sp: "dad", en: "Have fun with your team today, Lucas!", zh: "Lucas，今天和队友们玩得开心点！" },
        { sp: "mom", en: "Go team! Wait... I cheered for the wrong side!", zh: "战队加油！咦……我好像拿反加油旗啦！" }
      ],
      item: { emoji: "🏆", word: "team", zh: "团队", promptZh: "点一下加油旗，喊出 team！" }
    },
    act2: {
      villainLine: { sp: "hao", en: "Hehe, I'll grab the shiny trophy!", zh: "嘿嘿，我要偷偷抱走闪亮奖杯！" },
      heroLine: { sp: "kaila", en: "Teamwork time! Pass the boost, Lucas!", zh: "团建时刻！Lucas，接力加速吧！" },
      bubbles: [
        { word: "together", zh: "一起", hintZh: "点泡泡 TOGETHER，三车同步涡轮冲刺！", sp: "lucas", en: "Let's race together!", zhLine: "我们一起并肩冲刺！" },
        { word: "cheer", zh: "欢呼", hintZh: "点泡泡 CHEER，全队冲线拿团建金杯！", sp: "lucas", en: "Great teamwork! Cheer!", zhLine: "配合太棒啦！欢呼！" }
      ]
    },
    act3: {
      twistEmoji: "🎉", twistDesc: "领奖回家时，迷糊妈妈把庆祝礼花筒拿反，嘭一声满头五彩纸屑像圣诞树，爸爸温柔帮她摘纸屑！",
      lines: [
        { sp: "mom", en: "Pop! Oops, I pointed the confetti at myself!", zh: "嘭！哎呀，我把礼花筒口对着自己啦！" },
        { sp: "dad", en: "Haha, you look so festive, honey!", zh: "哈哈，亲爱的你现在超有节日气氛！" }
      ]
    }
  },

  // ================= 第二篇：火山破障 (7-12) =================
  {
    id: 7, chapter: 2, efUnit: "Unit 6 · Pets & Numbers", title: "首次变形！五只小宠救援",
    bg: "volcano", dino: "dino-bawang.png", dinoName: "小霸王龙", villain: "bex", isTeamRace: false,
    zhGuide: "高光时刻！今天解锁黄金雷龙侠机甲变形！先数家里的小宠贴纸，再变身用 control 和 tight 稳稳救出小恐龙！",
    act1: {
      lines: [
        { sp: "dad", en: "Let's count your pet stickers, Lucas! One to five!", zh: "Lucas 我们来数数宠物贴纸吧！一到五！" },
        { sp: "mom", en: "One dog, two cats... oops, I stuck a rabbit on my nose!", zh: "一只小狗，两只小猫……哎呀小兔子贴我鼻子上了！" }
      ],
      item: { emoji: "🐶", word: "dog", zh: "小狗", promptZh: "点一下小狗贴纸，学说 dog！" }
    },
    act2: {
      villainLine: { sp: "bex", en: "My mechanical claw has five pets trapped!", zh: "我的机械巨爪困住了五只小家伙！" },
      heroLine: { sp: "luxiu", en: "Transform into Thunder Rex now, Lucas!", zh: "Lucas，快变身黄金雷龙侠！" },
      bubbles: [
        { word: "transform", zh: "变形", hintZh: "点泡泡 TRANSFORM，触发黄金雷龙侠变身！", sp: "lucas", en: "Thunder Rex, transform!", zhLine: "黄金雷龙侠，变形！" },
        { word: "control", zh: "控制", hintZh: "点泡泡 CONTROL，稳稳抓住救援绳索！", sp: "lucas", en: "I'll control it!", zhLine: "我会控制它！" },
        { word: "tight", zh: "紧紧地", hintZh: "绳子快滑了！连点 TIGHT 抓紧往回拽！", sp: "lucas", en: "Hold it tight! Pull back!", zhLine: "抓紧它！往回拉！" }
      ]
    },
    act3: {
      twistEmoji: "🐰", twistDesc: "回家后迷糊妈妈忘了鼻尖还贴着小兔子贴纸，认真照镜子大叫「哪来的小兔子」，爸爸和 Lucas 笑趴！",
      lines: [
        { sp: "mom", en: "Aha! Why is there a rabbit in the mirror?", zh: "呀！镜子里怎么蹦出一只小兔子？！" },
        { sp: "dad", en: "It's right on your nose, sweetie!", zh: "就在你鼻尖上粘着呢，亲爱的！" }
      ]
    }
  },
  {
    id: 8, chapter: 2, efUnit: "Unit 7 · Rooms & Items", title: "基地房间寻宝破阵",
    bg: "volcano", dino: "dino-yilong.png", dinoName: "小翼龙", villain: "poacher", isTeamRace: false,
    zhGuide: "熟悉家里的房间和家具英文！帮妈妈找客厅沙发下的遥控器，再去恐龙基地按英文提示找出量子钥匙！",
    act1: {
      lines: [
        { sp: "dad", en: "Let's tidy up the living room together, Lucas.", zh: "Lucas，咱们一起把客厅收拾整齐吧。" },
        { sp: "mom", en: "I put my phone in the bedroom... no, the kitchen fridge!", zh: "我手机放卧室了……不对，怎么在厨房冰箱里！" }
      ],
      item: { emoji: "🛋️", word: "sofa", zh: "沙发", promptZh: "点一下沙发，学说 sofa！" }
    },
    act2: {
      villainLine: { sp: "poacher", en: "I hid the key! You'll never find it!", zh: "钥匙被我藏起来啦！你绝对找不到！" },
      heroLine: { sp: "luxiu", en: "Check under the table, Lucas!", zh: "Lucas，快检查桌子下面！" },
      bubbles: [
        { word: "table", zh: "桌子", hintZh: "点泡泡 TABLE，翻找桌子下面的钥匙！", sp: "lucas", en: "Look under the table!", zhLine: "快看桌子下面！" },
        { word: "open", zh: "打开", hintZh: "点泡泡 OPEN，解锁牢笼放出小翼龙！", sp: "lucas", en: "Open the door! Fly free!", zhLine: "打开大门！自由飞吧！" }
      ]
    },
    act3: {
      twistEmoji: "📱", twistDesc: "迷糊妈妈在冰箱里找到冰冰凉的手机，居然顺手想拿去微波炉热一下，温柔爸爸赶紧一把拦住笑个不停！",
      lines: [
        { sp: "mom", en: "Brrr, my phone is cold! Should I warm it up?", zh: "嘶，手机好冰呀！要不要暖一暖？" },
        { sp: "dad", en: "No microwave for phones, honey! Give it to me!", zh: "手机可不能加热呀亲爱的，给我捂捂吧！" }
      ]
    }
  },
  {
    id: 9, chapter: 2, efUnit: "Unit 8 · Phonics s Blends", title: "极速滑行！火山星光道",
    bg: "volcano", dino: "dino-xunmeng.png", dinoName: "小迅猛龙", villain: "bex", isTeamRace: false,
    zhGuide: "挑战 s 开头辅音连缀（stop, star, speed, slide）！上滑跳跃躲开岩浆，点亮星光拼读泡泡冲过火山！",
    act1: {
      lines: [
        { sp: "dad", en: "Listen to the S blends, Lucas: star, stop, smile!", zh: "听听 S 辅音连缀，Lucas：星星、停止、微笑！" },
        { sp: "mom", en: "Watch my super speed slide... whoa, slippery socks!", zh: "看妈妈表演极速滑行……哇啊袜子太滑啦！" }
      ],
      item: { emoji: "⭐", word: "star", zh: "星星(st)", promptZh: "点一下星星卡片，练读 star！" }
    },
    act2: {
      villainLine: { sp: "bex", en: "Lava traps ahead! You cannot stop in time!", zh: "前面全是岩浆陷阱！你们刹不住车的！" },
      heroLine: { sp: "luxiu", en: "Hit stop at the star, then jump!", zh: "在星星处点停，然后起跳！" },
      bubbles: [
        { word: "stop", zh: "停止(st)", hintZh: "点泡泡 STOP，岩浆前精准漂移刹车！", sp: "lucas", en: "Stop at the star!", zhLine: "在星星处稳稳停住！" },
        { word: "speed", zh: "极速(sp)", hintZh: "点泡泡 SPEED，全速飞跃岩浆断崖！", sp: "lucas", en: "Super speed! Jump high!", zhLine: "超级极速！高高跃起！" }
      ]
    },
    act3: {
      twistEmoji: "🧦", twistDesc: "回家后迷糊妈妈穿着毛绒袜想展示优雅转身，一脚滑进软绵绵的抱枕堆里，温柔爸爸笑着拉她起来！",
      lines: [
        { sp: "mom", en: "Whoosh! That was a super pillow slide!", zh: "咻！我完成了超级抱枕大滑行！" },
        { sp: "dad", en: "Are you okay? Soft landing, honey!", zh: "没事吧？还好软着陆啦亲爱的！" }
      ]
    }
  },
  {
    id: 10, chapter: 2, efUnit: "Unit 9 · Fruits & Vegetables", title: "恐龙宝宝的蔬果补给站",
    bg: "volcano", dino: "dino-sanjiao.png", dinoName: "饿肚子三角龙", villain: "poacher", isTeamRace: false,
    zhGuide: "餐桌蔬果大作战！点苹果触发英语，再去追回被威烈抢走的恐龙蔬果补给箱，和恐龙宝宝一起分享！",
    act1: {
      lines: [
        { sp: "dad", en: "Fresh apples and carrots for our snack, Lucas!", zh: "Lucas，爸爸洗好了新鲜苹果和胡萝卜！" },
        { sp: "mom", en: "I made fruit salad! Oops, I put salt instead of sugar!", zh: "我做了水果沙拉！哎呀，我把盐当成糖撒进去啦！" }
      ],
      item: { emoji: "🍎", word: "apple", zh: "苹果", promptZh: "点一下红苹果，学说 apple！" }
    },
    act2: {
      villainLine: { sp: "poacher", en: "All these yummy carrots are mine now!", zh: "这些好吃的胡萝卜现在全归我啦！" },
      heroLine: { sp: "kaila", en: "Grab the basket back, Lucas!", zh: "Lucas，把蔬果篮抢回来！" },
      bubbles: [
        { word: "carrot", zh: "胡萝卜", hintZh: "点泡泡 CARROT，截回胡萝卜补给箱！", sp: "lucas", en: "Give back the carrots!", zhLine: "把胡萝卜还回来！" },
        { word: "share", zh: "分享", hintZh: "点泡泡 SHARE，给饿肚子的小恐龙喂苹果！", sp: "lucas", en: "Let's share the apples!", zhLine: "我们来分享苹果吧！" }
      ]
    },
    act3: {
      twistEmoji: "🍋", twistDesc: "迷糊妈妈为了弥补咸沙拉，切了一大口黄黄的“甜橙子”送进嘴里，结果是超级酸柠檬，酸成表情包！",
      lines: [
        { sp: "mom", en: "Whoa! That orange is super sour... it's a lemon!", zh: "哇啊！这橙子怎么酸掉牙……原来是柠檬！" },
        { sp: "dad", en: "Here, drink some sweet water, honey!", zh: "快喝口温水漱漱口，亲爱的！" }
      ]
    }
  },
  {
    id: 11, chapter: 2, efUnit: "Unit 10 · Actions", title: "合力推岩！双黄机甲连招",
    bg: "volcano", dino: "dino-jialong.png", dinoName: "小甲龙", villain: "bex", isTeamRace: false,
    zhGuide: "动作大爆发！跟凯拉组成双黄机甲小队，连点 push 和 pull 泡泡，合力搬开司徒影滚落的火山巨石！",
    act1: {
      lines: [
        { sp: "dad", en: "Let's stretch and jump! Strong body, Lucas!", zh: "我们来伸伸懒腰跳一跳！身体棒棒的 Lucas！" },
        { sp: "mom", en: "I can lift this big toy box... oof, it's empty and I flew back!", zh: "看我大力举起大玩具箱……哎哟空的我用力过猛仰过去啦！" }
      ],
      item: { emoji: "📦", word: "push", zh: "推", promptZh: "点一下玩具箱，学说 push！" }
    },
    act2: {
      villainLine: { sp: "bex", en: "Giant rocks will block your way forever!", zh: "火山巨石会把你们永远堵在洞外！" },
      heroLine: { sp: "kaila", en: "Yellow team power! Push with me, Lucas!", zh: "双黄战队力量！Lucas，跟我一起推！" },
      bubbles: [
        { word: "push", zh: "推开", hintZh: "点泡泡 PUSH，双黄机甲合力推开巨石！", sp: "lucas", en: "Push hard! We are strong!", zhLine: "使劲推！我们超强壮！" },
        { word: "pull", zh: "拉出", hintZh: "点泡泡 PULL，拉出洞里的小甲龙！", sp: "lucas", en: "Pull it out! Good job!", zhLine: "拉出来啦！干得漂亮！" }
      ]
    },
    act3: {
      twistEmoji: "💪", twistDesc: "威老板使劲推自己抛锚的破车，结果把车门把手直接拔下来拿在手里发呆！",
      lines: [
        { sp: "poacher", en: "Huh? Why is the door handle in my hand?!", zh: "啊？车门把手怎么掉我手里了？！" },
        { sp: "dad", en: "Awesome teamwork with Kaila, Lucas!", zh: "Lucas 你和凯拉的配合太棒啦！" }
      ]
    }
  },
  {
    id: 12, chapter: 2, efUnit: "Unit 6–10 · 团建友谊赛", title: "【团建赛】火山变形协同杯",
    bg: "volcano", dino: "dino-bawang.png", dinoName: "火山恐龙伙伴", villain: "bex", isTeamRace: true,
    zhGuide: "第二场战队内部团建赛！和队友赛车竞速、即时变身互相搭桥，击退捣乱的司徒影无人机！",
    act1: {
      lines: [
        { sp: "dad", en: "Team race day! Remember to help your friends.", zh: "团建赛来啦！记得和队友互相照应哦。" },
        { sp: "mom", en: "I'm making victory pancakes! Flip... oh no!", zh: "妈妈给你们摊胜利煎饼！看我帅气翻锅……哇啊！" }
      ],
      item: { emoji: "🥞", word: "ready", zh: "准备好", promptZh: "点一下煎饼，喊出 ready！" }
    },
    act2: {
      villainLine: { sp: "bex", en: "Let me crash your little team party!", zh: "让我来破坏你们的团建派对吧！" },
      heroLine: { sp: "luxiu", en: "Protect our friends! Ready to roll!", zh: "保护好伙伴！准备出发！" },
      bubbles: [
        { word: "protect", zh: "保护", hintZh: "点泡泡 PROTECT，开启雷电能量盾护住队友！", sp: "lucas", en: "I'll protect the team!", zhLine: "我来保护大家！" },
        { word: "rescue", zh: "救援", hintZh: "点泡泡 RESCUE，全队合力撞线夺取团建杯！", sp: "lucas", en: "Rescue complete! We got this!", zhLine: "救援成功！我们搞定啦！" }
      ]
    },
    act3: {
      twistEmoji: "🥞", twistDesc: "回到餐桌，粗心妈妈自信满满学厨师抛煎饼，整张煎饼嗖一声飞出锅外，温柔爸爸手疾眼快端盘子稳稳接住！",
      lines: [
        { sp: "mom", en: "Whoa! My pancake is flying away!", zh: "哇啊！我的煎饼飞到天上去啦！" },
        { sp: "dad", en: "Nice catch! Right on the plate, honey!", zh: "稳稳接住！正好落进盘子里，亲爱的！" }
      ]
    }
  },

  // ================= 第三篇：丛林智斗 (13-18) =================
  {
    id: 13, chapter: 3, efUnit: "Unit 11 · Routines", title: "放学后的丛林巡逻",
    bg: "volcano", dino: "dino-jianlong.png", dinoName: "迷路小剑龙", villain: "poacher", isTeamRace: false,
    zhGuide: "放学回家日常时间！先点书包学说 school，再去迷雾丛林破解佩娜布下的幻象机关！",
    act1: {
      lines: [
        { sp: "dad", en: "Welcome home from school, Lucas! Drink some water.", zh: "放学回来啦 Lucas！先喝口温水吧。" },
        { sp: "mom", en: "I packed your bag... wait, why is Dad's lunchbox inside?", zh: "我帮你收好了书包……咦，怎么把爸爸的饭盒装进去啦？" }
      ],
      item: { emoji: "🎒", word: "school", zh: "学校", promptZh: "点一下小书包，学说 school！" }
    },
    act2: {
      villainLine: { sp: "poacher", en: "Lost in the mist? Good luck!", zh: "在迷雾里迷路了吧？祝你们好运！" },
      heroLine: { sp: "luxiu", en: "First check the map, then go!", zh: "先看地图检查方向，再出发！" },
      bubbles: [
        { word: "check", zh: "检查", hintZh: "点泡泡 CHECK，扫描迷雾里的正确路线！", sp: "lucas", en: "First check the path!", zhLine: "先检查好路线！" },
        { word: "home", zh: "回家", hintZh: "点泡泡 HOME，护送小剑龙安全回家！", sp: "lucas", en: "Let's go home, little dino!", zhLine: "小恐龙，我们回家吧！" }
      ]
    },
    act3: {
      twistEmoji: "📖", twistDesc: "睡前迷糊妈妈给 Lucas 讲故事，自己把绘本拿倒了还夸插画画得真抽象，爸爸笑着帮她翻正！",
      lines: [
        { sp: "mom", en: "Hmm, why are all the dinosaurs standing on the sky?", zh: "奇怪，这本绘本的恐龙怎么全倒挂在天上呀？" },
        { sp: "dad", en: "Haha, the book is upside down, sweetie!", zh: "哈哈，亲爱的，你把书拿倒啦！" }
      ]
    }
  },
  {
    id: 14, chapter: 3, efUnit: "Unit 12 · Phonics End Blends", title: "古代遗迹尾音密码锁",
    bg: "volcano", dino: "dino-yilong.png", dinoName: "小翼龙", villain: "bex", isTeamRace: false,
    zhGuide: "挑战尾音辅音连缀（-nd, -nt, -mp, -st）！用 hand 和 tent 拼读泡泡破解司徒影的能量密码锁！",
    act1: {
      lines: [
        { sp: "dad", en: "Listen to the end sounds: hand, tent, jump!", zh: "听听单词末尾的连缀音：hand、tent、jump！" },
        { sp: "mom", en: "I built a living room tent... oops, it folded on me!", zh: "看我在客厅搭的小帐篷……哎哟怎么塌我身上了！" }
      ],
      item: { emoji: "⛺", word: "tent", zh: "帐篷(-nt)", promptZh: "点一下小帐篷，练读 tent！" }
    },
    act2: {
      villainLine: { sp: "bex", en: "My end-blend lock is unbreakable!", zh: "我的尾音密码锁是牢不可破的！" },
      heroLine: { sp: "luxiu", en: "Tap the end-blend bubbles, Lucas!", zh: "Lucas，快点击正确的尾音泡泡！" },
      bubbles: [
        { word: "hand", zh: "手(-nd)", hintZh: "点泡泡 HAND，按下手掌能量符文！", sp: "lucas", en: "Hold my hand! Unlock!", zhLine: "拉住我的手！解锁！" },
        { word: "jump", zh: "跳(-mp)", hintZh: "点泡泡 JUMP，解开牢笼带小翼龙腾空！", sp: "lucas", en: "Jump fast! Fly up!", zhLine: "快跳！高高飞起来！" }
      ]
    },
    act3: {
      twistEmoji: "⛺", twistDesc: "迷糊妈妈披着小帐篷布在客厅里慢慢爬行假装大乌龟，温柔爸爸端来水果笑着配合她演出！",
      lines: [
        { sp: "mom", en: "Look Lucas, I am a giant tent turtle now!", zh: "Lucas 快看，妈妈现在变成帐篷大乌龟啦！" },
        { sp: "dad", en: "Does the tent turtle want a sweet apple?", zh: "帐篷大乌龟要不要吃一口甜苹果呀？" }
      ]
    }
  },
  {
    id: 15, chapter: 3, efUnit: "Unit 13 · Food & Drink", title: "恐龙野餐大保卫",
    bg: "volcano", dino: "dino-wanlong.png", dinoName: "野餐小恐龙", villain: "poacher", isTeamRace: false,
    zhGuide: "美食饮品高频词！先在餐桌点牛奶学说 milk，再去追击抢走野餐车的威烈团队，稳稳接住食物！",
    act1: {
      lines: [
        { sp: "dad", en: "Here is warm milk and bread for you, Lucas.", zh: "Lucas，爸爸给你倒了温牛奶、烤了面包。" },
        { sp: "mom", en: "I poured orange juice... into the soup bowl!", zh: "我倒了一大杯橙汁……哎呀怎么倒进汤碗里啦！" }
      ],
      item: { emoji: "🥛", word: "milk", zh: "牛奶", promptZh: "点一下牛奶杯，学说 milk！" }
    },
    act2: {
      villainLine: { sp: "poacher", en: "Free picnic food! Catch me if you can!", zh: "免费的野餐大餐！有本事来追我呀！" },
      heroLine: { sp: "kaila", en: "Catch the flying milk and bread, Lucas!", zh: "Lucas，快接住飞出来的牛奶和面包！" },
      bubbles: [
        { word: "water", zh: "水", hintZh: "点泡泡 WATER，稳稳接住水壶！", sp: "lucas", en: "I want some water, please!", zhLine: "请给我一些水！" },
        { word: "catch", zh: "接住", hintZh: "点泡泡 CATCH，空中接住全部野餐篮！", sp: "lucas", en: "Nice catch! Picnic saved!", zhLine: "接得漂亮！野餐保住啦！" }
      ]
    },
    act3: {
      twistEmoji: "🥛", twistDesc: "回家喝完牛奶，迷糊妈妈嘴唇上沾了一大圈白胡子还在严肃问「谁偷喝了牛奶」，爸爸笑着递纸巾！",
      lines: [
        { sp: "mom", en: "Who drank all the milk? Not me!", zh: "是谁把牛奶全喝光啦？肯定不是我！" },
        { sp: "dad", en: "Haha, your milk mustache says it was you!", zh: "哈哈，你嘴边的白胡子已经出卖你啦！" }
      ]
    }
  },
  {
    id: 16, chapter: 3, efUnit: "Unit 14 · Sports", title: "丛林球场能量对抗",
    bg: "volcano", dino: "dino-xunmeng.png", dinoName: "运动小迅猛龙", villain: "bex", isTeamRace: false,
    zhGuide: "运动主题大闯关！先点足球学说 soccer，再变身黄金雷龙侠用 kick 和 throw 把司徒影的巨型能量球踢回去！",
    act1: {
      lines: [
        { sp: "dad", en: "Let's play soccer in the park today, Lucas!", zh: "Lucas，今天我们去公园踢足球吧！" },
        { sp: "mom", en: "Watch my super kick... oops, my shoe flew farther than the ball!", zh: "看妈妈超级射门……哇啊鞋子飞得比球还远！" }
      ],
      item: { emoji: "⚽", word: "soccer", zh: "足球", promptZh: "点一下足球，学说 soccer！" }
    },
    act2: {
      villainLine: { sp: "bex", en: "Dodge my giant rolling energy ball!", zh: "接招吧，我的巨型滚动能量球！" },
      heroLine: { sp: "luxiu", en: "Kick it back with Thunder Rex, Lucas!", zh: "Lucas，用黄金雷龙侠把它踢回去！" },
      bubbles: [
        { word: "kick", zh: "踢球", hintZh: "点泡泡 KICK，大力抽射把能量球踢飞！", sp: "lucas", en: "Kick the ball! Boom!", zhLine: "大力踢球！砰！" },
        { word: "throw", zh: "投掷", hintZh: "点泡泡 THROW，精准投掷砸坏反派发射器！", sp: "lucas", en: "Throw it high! Awesome!", zhLine: "高高扔过去！太棒了！" }
      ]
    },
    act3: {
      twistEmoji: "👟", twistDesc: "公园踢球回来，迷糊妈妈单脚蹦跳着找飞进花坛的运动鞋，温柔爸爸早就帮她捡回来拍干净土啦！",
      lines: [
        { sp: "mom", en: "Hop, hop! Where did my sneaker fly?", zh: "蹦蹦跳！我的运动鞋飞哪儿去啦？" },
        { sp: "dad", en: "Right here, honey! All clean!", zh: "在这儿呢亲爱的！我已经拍干净啦！" }
      ]
    }
  },
  {
    id: 17, chapter: 3, efUnit: "Unit 15 · Actions (Control & Tight)", title: "悬崖绳索生死营救",
    bg: "volcano", dino: "dino-bawang.png", dinoName: "悬崖小暴龙", villain: "bex", isTeamRace: false,
    zhGuide: "经典泡泡救援名场面！小暴龙被困在悬崖边，先点 control 稳住发光绳索，绳子打滑时立刻连点 tight 抓紧拉上来！",
    act1: {
      lines: [
        { sp: "dad", en: "Tie your shoelaces tight, Lucas! Good job.", zh: "把鞋带系紧紧的，Lucas！真棒。" },
        { sp: "mom", en: "Oops! I tied my left and right shoelaces together!", zh: "哎呀！我怎么把左右脚的鞋带系到一块儿啦！" }
      ],
      item: { emoji: "🪢", word: "tight", zh: "紧紧地", promptZh: "点一下绳结，学说 tight！" }
    },
    act2: {
      villainLine: { sp: "bex", en: "Haha! That rope will slip any second!", zh: "哈哈！那根绳子马上就要滑掉啦！" },
      heroLine: { sp: "luxiu", en: "Grab the rope with me, Lucas! Control it!", zh: "Lucas，跟我一起抓住绳子！控制住它！" },
      bubbles: [
        { word: "control", zh: "控制", hintZh: "快点彩虹泡泡 CONTROL，双手稳稳抓住绳索！", sp: "lucas", en: "I'll control it!", zhLine: "我会控制它！" },
        { word: "tight", zh: "紧紧地", hintZh: "绳子快滑了！连点 TIGHT 紧紧抓牢往回拽！", sp: "lucas", en: "Hold it tight! Don't let go!", zhLine: "抓紧它！千万别松手！" },
        { word: "pull", zh: "拉上来", hintZh: "最后一步！点 PULL 把小暴龙拉回安全悬崖！", sp: "lucas", en: "Pull it up! You're safe!", zhLine: "拉上来啦！你安全咯！" }
      ]
    },
    act3: {
      twistEmoji: "🪢", twistDesc: "威烈三人组拉同一根绳子拔河抢宝，绳子突然松开，三人叠罗汉滚进泥坑！",
      lines: [
        { sp: "hao", en: "Whoa! We forgot to hold tight!", zh: "哇啊！我们忘了抓紧啦！" },
        { sp: "dad", en: "You controlled that rescue like a real hero, Lucas!", zh: "Lucas，你刚才的控制救援简直像真正的大英雄！" }
      ]
    }
  },
  {
    id: 18, chapter: 3, efUnit: "Unit 11–15 · 团建友谊赛", title: "【团建赛】丛林极速寻宝杯",
    bg: "volcano", dino: "dino-sanjiao.png", dinoName: "丛林恐龙队", villain: "hao", isTeamRace: true,
    zhGuide: "第三场战队团建寻宝友谊赛！与卢修、凯拉合作找宝箱，一起冲线赢下丛林金杯！",
    act1: {
      lines: [
        { sp: "dad", en: "Ready for your jungle team game, Lucas?", zh: "Lucas，准备好参加丛林团建赛了吗？" },
        { sp: "mom", en: "I packed snacks for everyone... wait, that's a bag of socks!", zh: "我给大家装了一大袋零食……咦，怎么装成一袋袜子啦！" }
      ],
      item: { emoji: "🧭", word: "find", zh: "寻找", promptZh: "点一下指南针，学说 find！" }
    },
    act2: {
      villainLine: { sp: "hao", en: "I'm going to find the treasure first!", zh: "我要抢在你们前面找到宝藏！" },
      heroLine: { sp: "kaila", en: "Keep going, Lucas! What a great team!", zh: "继续冲 Lucas！咱们是最棒的团队！" },
      bubbles: [
        { word: "find", zh: "找到", hintZh: "点泡泡 FIND，发现隐藏的丛林宝箱！", sp: "lucas", en: "I found the treasure!", zhLine: "我找到宝藏啦！" },
        { word: "awesome", zh: "太棒了", hintZh: "点泡泡 AWESOME，全队击掌冲过终点！", sp: "lucas", en: "Awesome teamwork!", zhLine: "团队合作太棒啦！" }
      ]
    },
    act3: {
      twistEmoji: "🧦", twistDesc: "迷糊妈妈打开“零食袋”抓出一只花袜子还纳闷怎么没香味，温柔爸爸笑眯眯递上真正的零食盒！",
      lines: [
        { sp: "mom", en: "Oops! Nobody wants sock snacks, haha!", zh: "哈哈！看来没人想吃袜子零食呀！" },
        { sp: "dad", en: "Good thing I packed the real cookies, honey!", zh: "还好我提前装好了真饼干，亲爱的！" }
      ]
    }
  },

  // ================= 第四篇：全能进阶 (19-24，无大结局，可持续扩展 Season 2) =================
  {
    id: 19, chapter: 4, efUnit: "Unit 16 · Beg. & End Blends", title: "海湾大桥双拼读破雾",
    bg: "grassland", dino: "dino-canglong.png", dinoName: "小沧龙", villain: "bex", isTeamRace: false,
    zhGuide: "高阶双连缀拼读挑战（stand, plant, drink, blast）！帮卢修点亮海湾大桥灯塔，救出搁浅的小沧龙！",
    act1: {
      lines: [
        { sp: "dad", en: "Awesome phonics, Lucas! Stand, plant, drink, blast!", zh: "自然拼读真厉害 Lucas！Stand、plant、drink、blast！" },
        { sp: "mom", en: "I watered the plant... with my iced coffee!", zh: "我给小盆栽浇完水啦……哎呀浇成冰咖啡了！" }
      ],
      item: { emoji: "🪴", word: "plant", zh: "植物(pl+nt)", promptZh: "点一下小盆栽，练读 plant！" }
    },
    act2: {
      villainLine: { sp: "bex", en: "My thunder fog will trap the sea dino!", zh: "我的雷暴迷雾会把海里的小恐龙困住！" },
      heroLine: { sp: "luxiu", en: "Stand firm and trust the team, Lucas!", zh: "站稳脚跟，相信队友，Lucas！" },
      bubbles: [
        { word: "stand", zh: "站稳(st+nd)", hintZh: "点泡泡 STAND，在大风桥面上稳住战车！", sp: "lucas", en: "Stand firm! Trust the team!", zhLine: "站稳！相信团队！" },
        { word: "blast", zh: "冲破(bl+st)", hintZh: "点泡泡 BLAST，轰散迷雾送小沧龙回大海！", sp: "lucas", en: "Blast the fog! Splash!", zhLine: "冲破迷雾！扑通回大海！" }
      ]
    },
    act3: {
      twistEmoji: "☕", twistDesc: "迷糊妈妈担心喝了咖啡的小盆栽晚上睡不着觉，温柔爸爸笑着帮盆栽换了清水土！",
      lines: [
        { sp: "mom", en: "Oh no, will our plant stay awake all night?", zh: "糟了，小盆栽喝了咖啡晚上会不会睡不着呀？" },
        { sp: "dad", en: "Haha, fresh water fixed it, honey!", zh: "哈哈，换了清水它就舒服啦，亲爱的！" }
      ]
    }
  },
  {
    id: 20, chapter: 4, efUnit: "Unit 1 + 5 + 10 · 综合", title: "全家加油！双黄战车突围",
    bg: "grassland", dino: "dino-jialong.png", dinoName: "甲龙宝宝", villain: "bex", isTeamRace: false,
    zhGuide: "综合实战！Lucas 与凯拉组成双黄先锋，交替点击 shield 和 boost 泡泡，突破司徒影的机械防线！",
    act1: {
      lines: [
        { sp: "dad", en: "Stay brave, Lucas! Mom and Dad are cheering for you.", zh: "勇敢上吧 Lucas！爸爸妈妈一直在为你加油。" },
        { sp: "mom", en: "Go Lucas! Oops, I put on your tiny yellow backpack!", zh: "加油 Lucas！哎呀我怎么背成了你的小黄书包！" }
      ],
      item: { emoji: "🛡️", word: "brave", zh: "勇敢的", promptZh: "点一下能量盾徽章，喊出 brave！" }
    },
    act2: {
      villainLine: { sp: "bex", en: "My mecha dino wall is unstoppable!", zh: "我的机械恐龙防线无懈可击！" },
      heroLine: { sp: "kaila", en: "Yellow squad, shields up! Break through!", zh: "双黄小队，举起能量盾！冲破防线！" },
      bubbles: [
        { word: "shield", zh: "护盾", hintZh: "点泡泡 SHIELD，展开双电光能量盾挡住攻击！", sp: "lucas", en: "Thunder shield up!", zhLine: "雷电能量盾展开！" },
        { word: "boost", zh: "加速", hintZh: "点泡泡 BOOST，双黄战车一举冲破防线！", sp: "lucas", en: "Turbo boost! We broke through!", zhLine: "涡轮加速！我们冲破啦！" }
      ]
    },
    act3: {
      twistEmoji: "🎒", twistDesc: "迷糊妈妈背着迷你小黄书包卡在手臂上摘不下来，像背了个小龟壳，温柔爸爸笑着帮她解开！",
      lines: [
        { sp: "mom", en: "Help! I am stuck in Lucas's mini backpack!", zh: "救命呀！我被卡在 Lucas 的迷你书包里啦！" },
        { sp: "dad", en: "Hold still, honey, let me help you out!", zh: "别动亲爱的，爸爸来帮你解开！" }
      ]
    }
  },
  {
    id: 21, chapter: 4, efUnit: "Unit 6 + 7 + 9 · 综合", title: "恐龙幼儿园大点名",
    bg: "grassland", dino: "dino-sanjiao.png", dinoName: "恐龙宝宝们", villain: "poacher", isTeamRace: false,
    zhGuide: "数字、房间与水果综合关！在基地里找出躲猫猫的小恐龙们，别让偷猎者佩娜靠近它们！",
    act1: {
      lines: [
        { sp: "dad", en: "Can you count ten bananas in the kitchen, Lucas?", zh: "Lucas，你能数出厨房里有几根香蕉吗？" },
        { sp: "mom", en: "One, two, three... hey, I ate number four!", zh: "一、二、三……嘿嘿，第四根被我吃掉啦！" }
      ],
      item: { emoji: "🍌", word: "banana", zh: "香蕉", promptZh: "点一下香蕉，学说 banana！" }
    },
    act2: {
      villainLine: { sp: "poacher", en: "Where are those hiding baby dinos?", zh: "那些躲起来的小恐龙去哪儿啦？" },
      heroLine: { sp: "luxiu", en: "Count and guide them to safety, Lucas!", zh: "Lucas，数清楚并带它们回安全区！" },
      bubbles: [
        { word: "count", zh: "数数", hintZh: "点泡泡 COUNT，点名确认全部小恐龙都在！", sp: "lucas", en: "One to ten! All here!", zhLine: "一到十！全都到齐啦！" },
        { word: "safe", zh: "安全", hintZh: "点泡泡 SAFE，护送小恐龙进入安全基地！", sp: "lucas", en: "Everyone is safe now!", zhLine: "现在大家全都安全啦！" }
      ]
    },
    act3: {
      twistEmoji: "👒", twistDesc: "一只小恐龙玩偶藏在妈妈的大草帽下面，风一吹草帽满客厅跑，迷糊妈妈吓一跳，全家笑翻！",
      lines: [
        { sp: "mom", en: "Whoa! My sun hat grew legs and ran away!", zh: "哇啊！我的大草帽长脚跑走啦！" },
        { sp: "dad", en: "Haha, it's just the breeze, sweetie!", zh: "哈哈，是窗户吹进来的小风啦亲爱的！" }
      ]
    }
  },
  {
    id: 22, chapter: 4, efUnit: "Unit 14 + 15 + 主题曲", title: "《Go, Lucas, Go!》音浪冲刺",
    bg: "grassland", dino: "dino-xunmeng.png", dinoName: "节奏小恐龙", villain: "hao", isTeamRace: false,
    zhGuide: "音乐节奏冲刺关！跟着主题曲《Go, Lucas, Go!》的节拍上滑跳跃、点击泡泡加速，甩掉豪仔！",
    act1: {
      lines: [
        { sp: "dad", en: "Love this song, Lucas! Let's clap to the beat!", zh: "这首歌真好听 Lucas！跟着节拍拍手吧！" },
        { sp: "mom", en: "Look at my robot dance... oops, bumped the lamp!", zh: "看妈妈跳机械舞……哎哟撞到台灯啦！" }
      ],
      item: { emoji: "🎵", word: "sing", zh: "唱歌", promptZh: "点一下音符，学说 sing！" }
    },
    act2: {
      villainLine: { sp: "hao", en: "Hey! Stop dancing and let me catch you!", zh: "喂！别跳舞了，快让我追上呀！" },
      heroLine: { sp: "luxiu", en: "Feel the beat! Go, Lucas, go!", zh: "感受节拍！冲呀，Lucas！" },
      bubbles: [
        { word: "dance", zh: "跳舞", hintZh: "点泡泡 DANCE，触发彩虹音浪护盾！", sp: "lucas", en: "Sing and dance! Feel the beat!", zhLine: "唱歌跳舞！感受节拍！" },
        { word: "jump", zh: "跳跃", hintZh: "点泡泡 JUMP，踩着鼓点高高飞跃！", sp: "lucas", en: "Go, Lucas, go! Jump up high!", zhLine: "冲呀 Lucas！高高跃起！" }
      ]
    },
    act3: {
      twistEmoji: "🕺", twistDesc: "反派豪仔听着《Go, Lucas, Go!》太洗脑，居然忘了追人，自己在赛道边扭屁股跳舞被威老板抓包！",
      lines: [
        { sp: "hao", en: "Go, Lucas, go! Oops... sorry, Boss!", zh: "冲呀 Lucas！哎呀……对不起老板我唱顺嘴了！" },
        { sp: "dad", en: "Even the bad guys love your theme song, Lucas!", zh: "哈哈，连反派都被你的主题曲洗脑啦 Lucas！" }
      ]
    }
  },
  {
    id: 23, chapter: 4, efUnit: "Unit 4+8+12+16 · Phonics", title: "粉碎司徒影的机械核心",
    bg: "volcano", dino: "dino-bawang.png", dinoName: "霸王龙首领", villain: "bex", isTeamRace: false,
    zhGuide: "四队员大合体！司徒影启动巨型机械核心，用 control、tight 和 blast 连招彻底解除恐龙控制！",
    act1: {
      lines: [
        { sp: "dad", en: "You mastered every blend, Lucas! I'm so proud of you.", zh: "Lucas 你把所有自然拼读都学会了！爸爸真为你骄傲。" },
        { sp: "mom", en: "Hero snack time! Wait, I opened the box upside down!", zh: "英雄加餐时间！哇啊我把饼干盒倒着撕开啦！" }
      ],
      item: { emoji: "⚡", word: "power", zh: "能量", promptZh: "点一下能量核心，喊出 power！" }
    },
    act2: {
      villainLine: { sp: "bex", en: "Behold my ultimate mecha core! Haha!", zh: "见识一下我的终极机械核心吧！哈哈！" },
      heroLine: { sp: "luxiu", en: "All team together! Stop the trap, Lucas!", zh: "全队一起上！Lucas，破坏机关！" },
      bubbles: [
        { word: "control", zh: "控制", hintZh: "点泡泡 CONTROL，锁定司徒影机械核心！", sp: "lucas", en: "I'll control the core!", zhLine: "我来控制核心！" },
        { word: "tight", zh: "抓紧", hintZh: "点泡泡 TIGHT，牢牢拉住核心能量链！", sp: "lucas", en: "Hold it tight, team!", zhLine: "抓紧它，队友们！" },
        { word: "blast", zh: "击碎", hintZh: "点泡泡 BLAST，彻底解除机械控制救出霸王龙！", sp: "lucas", en: "Super blast! Free the dinos!", zhLine: "超级冲击！解救恐龙！" }
      ]
    },
    act3: {
      twistEmoji: "🎠", twistDesc: "司徒影的飞行器失控变成旋转木马原地转圈，他头晕眼花飞走；家里妈妈也笑着和爸爸一起捡满地小饼干！",
      lines: [
        { sp: "bex", en: "Whoa! Too dizzy! I'll be back!", zh: "哇啊！转晕啦！我还会回来的！" },
        { sp: "dad", en: "Don't worry, honey, I'll sweep the cookies!", zh: "别担心亲爱的，饼干屑我来扫干净！" }
      ]
    }
  },
  {
    id: 24, chapter: 4, efUnit: "EF Unit 1–16 · 第一季庆典", title: "【第一季团建庆典】新篇章起航！",
    bg: "grassland", dino: "dino-bawang.png", dinoName: "恐龙岛全体伙伴", villain: "hao", isTeamRace: true,
    zhGuide: "第一季团建嘉年华来啦！这不是大结局，而是新冒险的起点！和全队一起冲线领取第一季资深队员勋章！",
    act1: {
      lines: [
        { sp: "dad", en: "What an amazing season, Lucas! Ready to celebrate?", zh: "多棒的第一季呀 Lucas！准备好庆祝了吗？" },
        { sp: "mom", en: "I baked a dino cake... wait, why is the candle upside down?", zh: "妈妈烤了恐龙蛋糕……咦，蜡烛怎么插反啦！" }
      ],
      item: { emoji: "🎂", word: "celebrate", zh: "庆祝", promptZh: "点一下庆祝蛋糕，学说 celebrate！" }
    },
    act2: {
      villainLine: { sp: "hao", en: "Wait for me! I want a piece of cake too!", zh: "等等我呀！我也想吃一口蛋糕嘛！" },
      heroLine: { sp: "luxiu", en: "Best team ever! Next adventure awaits!", zh: "史上最棒团队！下一段新冒险正等着我们！" },
      bubbles: [
        { word: "together", zh: "在一起", hintZh: "点泡泡 TOGETHER，全队彩虹编队冲刺！", sp: "lucas", en: "Always together, best team!", zhLine: "永远在一起，最棒的团队！" },
        { word: "hero", zh: "英雄", hintZh: "点泡泡 HERO，点亮第一季资深队员勋章！", sp: "lucas", en: "I am a quantum hero! Season two next!", zhLine: "我是量子小英雄！第二季敬请期待！" }
      ]
    },
    act3: {
      twistEmoji: "🎂", twistDesc: "切蛋糕时迷糊妈妈凑近闻香味，鼻尖沾了一大坨白色奶油像小丑，温柔爸爸笑着帮她擦掉，腕表同时亮起第二季彩蛋！",
      lines: [
        { sp: "mom", en: "Mmm, smells yummy! Wait, why is everyone laughing at my nose?", zh: "唔好香呀！等等，大家干嘛盯着我的鼻子笑呀？" },
        { sp: "dad", en: "You have cream on your nose, honey! Happy adventure, Lucas!", zh: "你鼻尖沾满奶油啦亲爱的！新冒险继续加油，Lucas！" }
      ]
    }
  }
];
