/* 深绿回声 · 灰盒原型 v0.56
 * v0.56：工程验收——零依赖真实浏览器驱动 scripts/browser-driver.cjs（CDP --remote-debugging-pipe 控制本机
 *        Chrome / Chromium / Edge）；scripts/e2e.cjs 覆盖标题加载、真实键盘操作、切枪按需图集、六关 Boss 整帧、
 *        暂停恢复与画布非空 7 个场景并产出截图 / JSON 报告；scripts/perf-bench.cjs 以 844×390@2x + 4 倍 CPU 降速
 *        跑移动端性能基准（首屏请求 / 体积、跑射与 Boss 战帧率 / P95 / Long Task）；CI 新增 e2e job 并上传产物。
 * v0.55：全招式与分武器整帧——六台 Boss 剩余 16 招补齐专属蓄力 / 出招整帧（32 张），至此 22 种独立招式
 *        全部不再共用动作帧；主角霰弹 / 磁轨 / 榴弹补全跑 A/B、跳跃、蹲伏、卧倒、翻滚与对应射击帧
 *        （30 张，分别打入 3 张按需加载的武器动作图集），非步枪武器全姿态直接换整帧，不再叠程序化枪形；
 *        站 / 射帧高度统一回通用帧基准，主角图集 / Boss 图集同步扩容到 149 条映射。
 * v0.54：工程与文档收尾——三张剧情插画合并为 atlas-story.webp（1280×2160，标题 / 结局按需切片，单图保留回退）；
 *        Service Worker 激活时按当前版本缓存名清理旧壳缓存；新增 package.json（check / test / snapshots:update
 *        零依赖脚本）；drawWorld / drawHUD / drawOverlay 绘制调用日志视觉快照与 golden 基线；CI 扩为 Node 20 / 22 矩阵。
 * v0.53：表现层统一——新增 drawInkPart 墨线部件质感（受光渐变 + 裁剪高光 + 状态裂纹 + 过热余烬），
 *        接入铁啮钻头 / 安装座、门神底座与核心柱、回响救援机底座，多臂断臂补撕裂残端与跳动火花；
 *        六台 Boss 核心随残血 / 阶段长出裂纹并在过热窗口泛光；普通敌人受击追加 0.04 秒 hit-stop
 *        姿态定格与朝弹道方向的后挫（只影响表现，判定与数值不变）。
 * v0.52：美术扩容 26 张——六台 Boss 各补一招专属蓄力 / 出招整帧（回响救援机横扫、铁啮钻头突进、
 *        多臂重砸、门神冲撞、孵化心脉冲、回声领队冲锋，共 12 张，像素扫描标定核心 / 灯 / 钻头座 / 中央孔 / 面罩，
 *        缺图回退通用动作帧）；八种敌人各补一张倒地残骸帧（死亡优先播放滑落定格 → 伏地余尘 → 淡出，
 *        缺图回退竖条切片）；主角按霰弹 / 磁轨 / 榴弹补全站立与射击整帧 6 张（站 / 射直接换整帧，
 *        不再叠程序化枪形）；图集同步扩容为 84 条映射（主角 19 帧 / 敌人 24 帧 / Boss 37 帧）。
 * v0.51：设置与输入体验——音效 / 音乐拆成两条完全独立的总线增益（各 0–5 档，互不影响，
 *        旧档 volume 自动迁移为 sfxVolume 与缺失的 musicVolume，存档升 v5）；按键设置新增「键盘 / 手柄」
 *        页签，手柄 8 个动作支持捕获改键、冲突互换与一键恢复默认；新增 PWA manifest、192 / 512 图标
 *        与震动触觉反馈开关（翻滚 / 受击 / 击破 Boss / 切换设置时触发）。
 * v0.50：图集打包二期——六台 Boss 共 25 帧按 Boss 合并为 6 张图集（atlas-boss-resonator / ironchew / multiarm /
 *        gatekeeper / hatchery / echo，合计 744 KB），每台 Boss 进关从 6 次左右单独请求降到 1 张图集；
 *        沿用一期切片与单图回退逻辑，进度仍按素材张数统计。
 * v0.49：图集打包——33 张素材（主角 13 帧 / 4 张头像 / 16 张敌人与攻击帧）合并为 3 张 WebP 图集
 *        （atlas-hero 1920×2560 272 KB、atlas-portrait 640×640 60 KB、atlas-enemy 2048×2048 287 KB），
 *        运行时按矩形切片成独立 canvas 交给原抠底 / 受击帧管线；标题页请求从 18 张降到 3 张，
 *        单张素材保留作图集加载失败时的回退；进度仍按素材张数统计。
 * v0.48：击破 Boss 武器升级三选一——不再直接把当前武器升 1 级，改为弹出三张候选卡片（当前武器 / 其余已解锁
 *        武器升级 / 满级转补给与护盾涂层兜底），面板期间冻结玩法与通关倒计时；可用 1/2/3、←→ + Enter 或点击选择，
 *        选完应用强化并开始 1.8 秒通关倒计时；重开清空候选。
 * v0.47：Boss 专属招式姿态差异——六台 Boss 共 25 种招式在共用的蓄力 / 出招帧上叠加各自的倾角 / 位移 / 缩放
 *        （低扫下沉后仰、高扫上挑、砸地压缩、横扫侧倾、冲刺前探、脉冲偏转等），让同一台 Boss 的不同招式
 *        在动作帧上也能区分；蓄力 / 出招 / 受击帧、预警带与判定完全不变。
 * v0.46：Boss 待机 / 硬直整帧铺开——回声领队新增两张整幅 WebP 位图（待机站立 / 硬直单膝跪地、面罩裂痕、胸口核心冒烟），
 *        像素扫描标定高度 / 锚点 / 胸口核心 / 面罩补光 / 阴影；待机与硬直改画整帧，蓄力与出招仍走动作帧；
 *        硬直核心下移到 -160（仍在 ±40 核心判定带内）避免跪姿被拉得比站姿更高；多臂（断臂）/ 门神（护盾开合）/
 *        铁啮（旋转钻头）/ 孵化心（自转外环）因动态部件继续保留拆件分支。
 * v0.45：素材转 WebP——全部 65 张位图（背景 / 主角动作帧 / 头像 / 敌人与 Boss / 剧情插画）由 JPEG 转成 WebP 80，
 *        总体积 6.9 MB → 2.9 MB（约 42%），码率、尺寸与抠底 / 受击帧管线不变，按需加载与缺图回退保持原样。
 * v0.44：Boss 待机 / 硬直整帧试点——回响救援机新增两张整幅位图（待机：折臂悬浮；硬直：机体歪斜开裂、
 *        双臂下垂、顶灯熄灭、核心冒烟），像素扫描标定高度 / 锚点 / 核心 / 顶灯 / 阴影；
 *        待机与硬直不再用拆件拼摆，蓄力与出招仍走原动作帧，受击换同画幅高亮帧，缺图自动回退拆件分支；
 *        程序化核心、探照灯补光、核心过热环与横扫预警仍由代码绘制，判定不变。
 * v0.43：工程收尾——新增 GitHub Actions CI（语法检查 + 全量回归测试）；素材加载失败自动重试 2 次
 *        （带防缓存参数，进度只记一次，持续失败才放弃并回退程序化绘制）；注册 Service Worker
 *        对页面壳与访问过的素材做网络优先 + 离线缓存，首次访问后断网也能进入游戏。
 * v0.42：键位重映射——设置页新增「按键设置」，9 个核心动作（左右移动 / 跳跃 / 翻滚 / 蹲卧 / 射击 / 切枪 /
 *        交互 / 救援信标）支持 Enter 或点击捕获新按键，冲突动作自动互换，系统 / 菜单 / 方向键保留不可绑定，
 *        可一键恢复默认；键位写入存档（旧档缺字段回退默认，非法 / 保留 / 重复项逐项过滤），
 *        标题提示、HUD 信标键位与改件 / 事件提示同步显示当前键位。
 * v0.41：设置分轨——新增独立「音乐音量」（0–5 档），独立缩放程序化音乐音符增益，0 档停止调度；
 *        与主音量、背景音乐开关分开调节；设置页新增一行并收紧行距，旧存档缺字段时自动回退默认 4 档。
 * v0.40：表现层补强——敌人死亡改为三段演出（受击定格 → 五列竖条切片解体 → 淡出，缺图回退程序化碎片），
 *        Boss 击破加入 1.7 秒过载演出（三重冲击环 + 径向过载光 + 竖向信号撕裂 + 上升残片）；
 *        主角按当前武器叠加不同枪械外形（霰弹：短粗双管 + 泵动护木；磁轨：细长轨 + 三组发光线圈并前探 26 px；
 *        榴弹：粗管 + 转轮弹仓），开火时随武器差异后坐并同步枪口闪光位置；判定、伤害与掉落不变。
 * v0.39：玩法补完——新增战术支援「救援信标」（F / 触屏「援」部署，持续 8 秒，每 0.75 秒脉冲清除范围内敌弹
 *        并灼烧附近敌人 1 点，冷却 24 秒，HUD 显示就绪 / 运行中 / 冷却）；六关各新增一处特殊奖励事件
 *        （感染救援舱 pod / 公司军需箱 crate / 隐藏救援信号 signal），位于最后一个检查点左侧，
 *        靠近按 E 或点击触发：救援舱回血 +1 护盾并唤醒两只感染体，军需箱免费开一次改件三选一，
 *        救援信号回满生命 +1 护盾并把当前武器升 1 级（不超过 MK III）。
 * v0.38：美术统一——俯视关敌人接入位图立绘 / 受击帧 / 攻击帧（缺图回退矢量圆点）；新增程序化武器 / 改件家族 /
 *        遗物图标（HUD 武器与遗物行、改件卡面徽章、遗物二选一芯片），不额外引入素材；四把武器的枪口闪光
 *        按武器改成不同形状与配色（步枪短刺 / 霰弹扇瓣 / 磁轨光束 / 榴弹烟团）。
 * v0.37：玩法收口——普通敌人概率掉弹药 / 急救喷雾 / 新补给「护盾涂层」（抵挡一次伤害），连续 6 杀未掉必出保底；——普通敌人概率掉弹药 / 急救喷雾 / 新补给「护盾涂层」（抵挡一次伤害），连续 6 杀未掉必出保底；
 *        改件容器的遗物候选改成二选一（按 4 / 5 或点击左右半边替换）；新增 6 份「回声档案」藏在各关检查点旁，
 *        收录进存档（v4，旧档自动迁移）并在标题页按 T / 点右上角查看「回声档案」页。
 * v0.36：按需加载与素材瘦身——标题页只加载主角 13 帧 + 4 张头像 + 标题主视觉（18 张，约 1.2 MB）；——标题页只加载主角 13 帧 + 4 张头像 + 标题主视觉（18 张，约 1.2 MB）；
 *        进入关卡再按需加载当前关与下一关背景、敌人（首次）与当前 Boss 素材，终幕插画进结局才拉取；
 *        标题页左下角显示载入进度；全部 JPEG 重新压缩并降采样（2560→1600 背景、639→480 主角、760→640 Boss 等），
 *        素材总体积 10.5 MB → 6.6 MB，首屏请求体积约降 88%；判定、玩法与缺图回退不变。
 * v0.35：美术收尾——主角补蹲 / 卧两张射击帧（共 13 张动作帧）；八种敌人各补一张攻击 / 蓄力动作帧
 *        （预警瞄准或近战贴脸时替换立绘，按像素扫描标定缩放）；新增 4 张无线电头像接入开场简报，
 *        3 张关键剧情插画用于标题主视觉与终幕背景交叉淡入；缺图仍自动回退程序化画法。
 * v0.34：奖励内容扩充——改件池新增「双枪节奏 / 弱点过载 / 补给亲和」三个家族（6 家族共 18 张），
 *        候选按家族轮换不再总是同一批；遗物扩到 4 件（回声弹仓 / 未寄出的信 / 空白身份牌），
 *        单槽可替换并撤销旧遗物代价；第五关补预设改件容器，俯视关补给也能正常拾取。
 * v0.33：射击帧与 Boss 逐帧动画——主角新增站 / 跑 / 跳三张举枪射击位图，开火后 0.16 秒切射击帧
 *        （受击 / 翻滚 / 蹲卧仍优先，旧立绘继续叠程序化枪口闪光）；六台 Boss 各补蓄力（windup）
 *        与出招（strike）两张整幅逐帧位图，受击时换同帧高亮受击帧，断臂 / 硬直 / 待机仍走拆件；
 *        核心、钻头座、护盾暴露侧、中央孔等玩法锚点按像素扫描标定叠加，预警与判定不变。
 * v0.32：动作帧与受击帧——主角补成八张动作位图（站 / 跑两帧 / 跳 / 蹲 / 卧 / 翻滚 / 受击），按状态切换，
 *        翻滚与卧倒也走位图；受击先闪 0.08 秒高亮白金色受击帧，再落回仰身姿态并后退。
 *        敌人与六台 Boss 共用同一套受击帧（由立绘预生成高亮帧，零额外素材）与动作帧阶段
 *        （蓄力 / 出招 / 硬直 / 受击），手臂、护盾、核心等拆件随姿态同步位移；判定盒与数值不变。
 *        回声领队立绘按胸口核心重新对齐到 e.x（披风造成的包围盒偏移 +0.21 身宽）。
 * v0.31：Boss 拆件收官「回声领队」——整身立绘替换矢量人形，胸口核心按图挪到 y-180；
 *        三阶段不再换色板，改为降饱和 + 叠橙色裂纹与光晕，冲锋/横扫/尖刺预警保持不动。
 * v0.30：Boss 拆件第五台「环形孵化心」——俯视外环换成整张环图（六节壳、骨刺、菌斑一次画完），
 *        中央孔正好让位给程序化核心，环随呼吸缓慢自转；核心判定、环形弹幕与投放增援不变。
 * v0.29：Boss 拆件第四台「门神」——左右护卫机换成位图机体，护盾单独成件：合上时整块盖住机体并压暗，
 *        收起时只留一截盾缘缩在脚下；露出的橙色核心仍按状态绘制，换边提示与预警带不变。
 * v0.28：Boss 拆件第三台「多臂实验体」——躯干与手臂拆成两张图：手臂垫在躯干后面按肩座挂载，
 *        横扫前向外张开、被打断后压暗垂落；核心孔按立绘比例重算（-91），臂力条与核心状态色仍由代码绘制。
 * v0.27：Boss 拆件第二台「铁啮」——履带车体换成位图（履带、车体、舱盖、锈迹与菌丝一次画完），
 *        矢量车体直接跳过；核心弱点下移到车体中段对齐立绘，钻头加安装座与滚动螺旋刃，长度与 drillBox 判定一致。
 * v0.26：Boss 拆件试点——回响救援机换成「躯干 + 左右手臂」两张图，手臂按肩座挂载、出招外张、硬直下垂；
 *        胸口圆孔对齐核心判定，探照灯/核心光晕/过热环/横扫预警仍由代码绘制；其余五个 Boss 仍走原程序化分支。
 * v0.25：敌人立绘——八种敌人各一张同风格位图（合计约 560 KB），运行时抠图按判定盒缩放、随移动摆动，
 *        开火前的瞄准线仍用程序化绘制；地面改为湿石板（裂缝、碎石、湿痕），敌人轻微提亮以贴合白昼场景。
 * v0.24：位图场景层（L3）——六关各一张手绘感背景（共 3.7 MB），按每关标定高度铺满、随镜头低倍率视差，
 *        叠加统一色调（soft-light）、细颗粒、青绿暗角与地面植被接缝；标题页也用第一关背景压暗作底；
 *        主角位图补跑动起伏与前倾，背景就绪时自动隐藏程序化远景/灌木，图片缺失仍回退程序化。
 * v0.23：位图主角验证（L1）——新增一张同风格立绘 assets/hero-stand.webp，运行时洋红抠底并裁到人物包围盒，
 *        站立 / 下蹲改由位图绘制（翻滚与卧倒仍用程序化），`Y` 在两种画法间 A/B 切换；
 *        图片缺失或测试环境无 DOM 时自动退回程序化，判定盒与数值完全不变。
 * v0.22：视觉方向对齐样例——第一关改成参考图的白昼青绿废墟（亮青雾、灰白岩体、发光菌伞、苔藓与阔叶灌木），
 *        主角重做为 6.5–7 头身轻装搜救员（白灰分段护甲、短橙围巾、胸口青绿过滤器、救援符号、夜视护目镜）；
 *        顶部加 HUD 压暗层保证亮背景可读，简报挪到右下避开出生点。其余五关仍是暗色主题，待确认后再统一。
 * v0.21：元系统——存档升级到 v3（每关成绩、八项成就、中途续关快照，v2 旧档自动补齐），
 *        标题页显示成就进度与每关最佳用时，C / 点击「继续」从最近点亮的检查点接着打。
 * v0.20：演出层——Boss 登场咆哮 + 闪白 + 推镜 + 黑边字幕，每关开场镜头，结局终幕逐行浮现与信号环，
 *        全部只改渲染；quiet 重置（重生 / 检查点重连）不会重播开场镜头。
 * v0.19：音频升级——总线加压缩器 + 程序化混响 + 短延迟回声，音乐改成四层（平静 / 推进 / Boss 一阶段 /
 *        Boss 二三阶段）并按关卡换起拍音级，补上登场咆哮、胜利、失败、低血心跳、冲刺、增援与成就音效。
 * v0.18：数值平衡——用测试 harness 量化六个 Boss 的击杀耗时与受击频率，多臂实验体拆掉一条手臂后
 *        本体减伤从 25% 放宽到 50%，环形孵化心扩大核心判定、削弱外壳减免、放慢脉冲弹并拉长出招间隔。
 * v0.17：程序化美术升级——玩家 / 敌人 / 六个 Boss 全部改成多层剪影 + 竖直渐变 + 描边 + 边缘光，
 *        场地方块与平台加材质接缝、铆钉与投影，背景补山脊受光线、呼吸窗户、漂移雾气与孢子尘，
 *        标题页加呼吸光斑、扫描线与上飘信号尘；仍然不引入任何位图资产。
 * v0.16：战役收尾——标题页剧情引子 + 六关开场无线电简报（非阻塞）、标题页关卡选择（已解锁才能进）、
 *        程序化背景音乐（Boss 战换音阶，可单独关闭）、横屏手机适配与安全区，每关一套主题配色 + 暗角。
 * v0.15：第六关「最后的救援」与结局——信号塔 / 生态核心 / 坍塌通道，复用全部既有机制；
 *        最终 Boss「回声领队」三阶段（66% / 33% 血线）冲锋、横扫、齐射、地面尖刺；
 *        击破后进入结局页「循环已关闭」，点击或 Enter 回标题。
 * v0.14：第五关「下沉穹顶」——唯一俯视关：两轴镜头、八方向移动、取消跳跃与姿态，
 *        环形通道 + 掩体；Boss「环形孵化心」用环形弹幕与增援压缩走位，只有正中核心吃满伤害。
 * v0.13：第四关「白塔中枢」——办公楼与机房，扫描警报光幕、持盾安保（正面免疫大半伤害）、
 *        狙击无人机（长预警 + 高速重弹）；Boss「门神」双机护卫轮流收起护盾，只有暴露的一侧吃满伤害。
 * v0.12：Build 跨关保留——改件、遗物、武器解锁与 MK 等级跟着关卡走，只在标题开局 / 重开时清空；
 *        新增穿钉磁轨（贯穿）与榴弹发射器（范围爆炸）两把武器，K 在已解锁武器间循环；
 *        武器等级上限提到 MK III，改件池按关卡解锁 II / III 级（回收弹仓 / 翻滚余能 / 险境直觉）。
 * v0.11：第三关补齐 Boss「多臂实验体」——两条可破坏手臂做护甲，拆完进入破防硬直；
 *        新增可破坏孢子囊（挡子弹 / 接触扣血），以及改造研究员与链接细胞两种敌人。
 * v0.10：第三关「无声研究所」探索段——固定激光栅栏（周期开关 + 预警）、悬浮警戒球、
 *        出口结算；关卡触发改为按 bossKind 判断，无 Boss 关卡走到出口即完成。
 * v0.9：第二关加入移动平台与升降水位——平台带基准点并携带玩家，水位按周期涨落，
 *       涨潮时减速并周期掉血；关卡自检新增移动平台与水位段配置校验。
 * v0.8：铁啮的钻头改为独立低位判定盒——突进时贴地危险带可视化，跳起可完全越过，
 *       站立 / 蹲伏仍会被撞到；撞到边界时会提示「钻头卡入边界 · 反击窗口」。
 * v0.7：第二关 Boss「隧道掘进机 铁啮」——钻头突进 + 落石两阶段；
 *       补 Boss 弱点判定按机体高度区分，修正 Boss 绘制未按坐标平移的问题。
 * v0.6：关卡数据化扩到两关（LEVELS + levelIndex），通关后可进入下一关；
 *       最远进度按关卡分别存档，旧版只存总进度的存档自动迁移到第一关。
 * v0.5：新增暂停菜单与设置页、localStorage 存档、硬核难度（一击倒地 / 3 命）、
 *       手柄输入、菜单与动作音效补齐、粒子上限裁剪；首关数据抽成 LEVEL_1 并带自检。
 * v0.4：首关加入精英哨戒炮与改件三选一（三个 I 级候选 + 共生滤芯遗物），Boss 击破给 MK II；
 *       补齐 Boss 剩余三招（两段扫描、投放荚囊、重踩）；新增程序化音效与静音开关。
 * v0.3.2：第二阶段新增“酸雨落点 + 地面震荡波”组合。
 * v0.3.1：Boss 调参——100 HP、更长预警、核心过热窗口、场内急救。
 * v0.3：第一关完整段落，含双检查点、Boss 前整备与「回响救援机」两阶段战。
 * v0.2：默认辅助锁定 + 手动射击；V 切换 辅助 / 全自动 / 关闭。
 * 目标：只验证核心手感，不接正式美术。
 * 键盘：A/D 移动，Space 跳，Shift 翻滚，S 蹲/卧，J 射击，K 切枪，E 开改件/事件，F 救援信标，M 静音，R 重开，P 暂停；B/N/G/L Boss、改件与关卡调试
 * 手柄：左摇杆移动，A 跳，B 翻滚，X 射击，Y 切枪，LB 蹲，RB 索敌
 * 触屏：左下摇杆，右下跳跃/翻滚/蹲伏/切枪/射击/支援
 */
(() => {
  'use strict';

  const GAME_VERSION = 'v0.56';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = 1280;
  const H = 720;
  const LEVEL_W = 4200;
  const GROUND_Y = 650;
  const GRAV = 2600;
  const IS_TOUCH = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sign = v => (v < 0 ? -1 : 1);
  const rand = (a, b) => a + Math.random() * (b - a);

  function overlapBox(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  function pointInRect(x, y, r) {
    return x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h;
  }

  // ---------- 关卡 ----------
  // 首关数据全部集中在 LEVEL_1，validateLevel() 负责自检；渲染与逻辑只读这份数据。
  const LEVEL_1 = {
    id: 'level-1',
    name: '第一关 · 苔原回收站',
    width: LEVEL_W,
    hint: '向右推进 · 找到救援站',
    bossKind: 'resonator',
    bossName: '回响救援机',
    spawn: { x: 160, y: GROUND_Y },
    blocks: [
      { x: 0, y: GROUND_Y, w: LEVEL_W, h: 70 },                 // 地面
      { x: 900, y: 500, w: 250, h: 45 },                        // 低矮通道顶
      { x: 1250, y: 470, w: 250, h: 180 },                      // 高台
      { x: 1600, y: 600, w: 100, h: 50 },                       // 台阶 1
      { x: 1700, y: 550, w: 100, h: 100 },                      // 台阶 2
      { x: 2500, y: 560, w: 180, h: 90 },                       // 掩体
    ],
    platforms: [
      { x: 380, y: 520, w: 240, h: 18 },
      { x: 700, y: 560, w: 160, h: 18 },
      { x: 2100, y: 480, w: 250, h: 18 },
      { x: 3000, y: 520, w: 220, h: 18 },
    ],
    enemies: [
      { type: 'walker', x: 620, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'walker', x: 1010, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'spitter', x: 1375, y: 470, w: 64, h: 76, hp: 4, maxHp: 4, cd: 1.2, tele: 0 },
      { type: 'walker', x: 1900, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'spitter', x: 2225, y: 480, w: 64, h: 76, hp: 4, maxHp: 4, cd: 1.8, tele: 0 },
      { type: 'walker', x: 2720, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'turret', elite: true, x: 2900, y: GROUND_Y, w: 54, h: 64, hp: 8, maxHp: 8, cd: 1.0, tele: 0, burstLeft: 0, burstCd: 0 },
      { type: 'walker', x: 3180, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
    ],
    pickups: [
      { x: 1500, y: GROUND_Y, type: 'ammo' },
      { x: 2400, y: GROUND_Y, type: 'health' },
      { x: 3320, y: GROUND_Y, type: 'cache' },
      { x: 3680, y: GROUND_Y, type: 'health' },
    ],
    checkpoints: [
      { x: 1650 },
      { x: 3460 },
    ],
    arena: { cameraX: 2870, left: 3460, right: 4110 },
  };

  // 碰撞与渲染都读这两个别名，切关时由 resetGame 重新指向当前关卡数据。
  let blocks = LEVEL_1.blocks;
  let platforms = LEVEL_1.platforms;

  // 关卡自检：实体不重叠、掉落不悬空、战场边界合理。坏数据要能直接报出来。
  function validateLevel(level) {
    const errors = [];
    if (!level || typeof level !== 'object') return ['关卡数据缺失'];

    const width = typeof level.width === 'number' ? level.width : LEVEL_W;
    const height = typeof level.height === 'number' ? level.height : H;
    const topdown = level.mode === 'topdown';
    const blockList = level.blocks || [];
    const platformList = level.platforms || [];
    const solids = blockList.concat(platformList);

    blockList.forEach((b, i) => {
      if (!(b.w > 0 && b.h > 0)) errors.push('方块 ' + i + ' 尺寸非法');
      if (b.x < 0 || b.x + b.w > width + 1) errors.push('方块 ' + i + ' 超出关卡宽度');
      if (topdown && (b.y < 0 || b.y + b.h > height + 1)) errors.push('方块 ' + i + ' 超出关卡高度');
    });
    platformList.forEach((p, i) => {
      if (!(p.w > 0 && p.h > 0)) errors.push('平台 ' + i + ' 尺寸非法');
      if (p.move) {
        if (p.move.axis !== 'x' && p.move.axis !== 'y') errors.push('平台 ' + i + ' 移动轴非法');
        if (!(p.move.range > 0)) errors.push('平台 ' + i + ' 移动范围非法');
        if (!(p.move.speed > 0)) errors.push('平台 ' + i + ' 移动速度非法');
      }
    });
    // 俯视关的外墙在四角必然相接，重叠检查只对横版关有意义。
    if (!topdown) {
      for (let i = 0; i < solids.length; i += 1) {
        for (let j = i + 1; j < solids.length; j += 1) {
          if (overlapBox(solids[i], solids[j])) errors.push('实体 ' + i + ' 与 ' + j + ' 重叠');
        }
      }
    }

    const surfaces = solids.map(s => ({ x: s.x, y: s.y, w: s.w }));
    const supported = (x, y) => surfaces.some(s => Math.abs(s.y - y) <= 2 && x >= s.x - 1 && x <= s.x + s.w + 1);
    const inBounds = (x, y) => x >= 0 && x <= width && y >= 0 && y <= height;

    // 俯视关没有重力，只校验实体落在关卡范围内；横版关仍校验“不悬空”。
    const placed = (x, y) => (topdown ? inBounds(x, y) : supported(x, y));

    (level.pickups || []).forEach((p, i) => {
      if (!placed(p.x, p.y)) errors.push('拾取物 ' + i + ' 悬空（' + p.x + ', ' + p.y + '）');
    });
    if (level.reward && !inBounds(level.reward.x, level.reward.y)) {
      errors.push('改件容器超出关卡范围');
    }
    (level.checkpoints || []).forEach((c, i) => {
      const y = c.y === undefined ? GROUND_Y : c.y;
      if (!placed(c.x, y)) errors.push('检查点 ' + i + ' 悬空（' + c.x + '）');
    });
    (level.enemies || []).forEach((e, i) => {
      // 悬浮警戒球与狙击无人机本来就飞在空中，不参与落地支撑检查。
      if (e.type === 'drone' || e.type === 'sniperDrone') {
        if (topdown && !inBounds(e.x, e.y)) errors.push('敌人 ' + i + ' 超出关卡范围');
        return;
      }
      if (!placed(e.x, e.y)) errors.push('敌人 ' + i + ' 悬空（' + e.type + ' @' + e.x + '）');
    });

    const spawn = level.spawn || {};
    if (!placed(spawn.x, spawn.y)) errors.push('出生点不在可行走面上');

    const arena = level.arena || {};
    if (!(arena.left < arena.right)) errors.push('战场左右边界颠倒');
    if (arena.left < 0 || arena.right > width) errors.push('战场超出关卡宽度');
    if (!(arena.cameraX >= 0 && arena.cameraX <= width - W)) errors.push('战场镜头位置越界');

    const water = level.water;
    if (water) {
      if (!(water.x1 < water.x2)) errors.push('水位段左右颠倒');
      if (water.x1 < 0 || water.x2 > width) errors.push('水位段超出关卡宽度');
      if (!(water.rise >= 0)) errors.push('水位涨幅非法');
      if (!(water.period > 0)) errors.push('水位周期非法');
    }

    (level.lasers || []).forEach((l, i) => {
      if (!(l.y1 < l.y2)) errors.push('激光 ' + i + ' 高度颠倒');
      if (l.x < 0 || l.x > width) errors.push('激光 ' + i + ' 超出关卡宽度');
      if (!(l.period > 0)) errors.push('激光 ' + i + ' 周期非法');
      if (!(l.onTime > 0 && l.onTime < l.period)) errors.push('激光 ' + i + ' 开启时长非法');
    });

    (level.spores || []).forEach((s, i) => {
      if (!(s.hp > 0)) errors.push('孢子囊 ' + i + ' 生命值非法');
      if (!placed(s.x, s.y)) errors.push('孢子囊 ' + i + ' 悬空');
    });

    if (level.exitX !== undefined) {
      if (!(level.exitX > (level.spawn || {}).x)) errors.push('出口位置非法');
      if (level.exitX > width) errors.push('出口超出关卡宽度');
    }

    return errors;
  }

  // 第二关：地下轨道与排水渠，Boss 为隧道掘进机「铁啮」。
  const LEVEL_2 = {
    id: 'level-2',
    name: '第二关 · 积水运输线',
    width: 4400,
    hint: '向右推进 · 抵达运输线末端',
    bossKind: 'ironchew',
    bossName: '隧道掘进机「铁啮」',
    spawn: { x: 160, y: GROUND_Y },
    blocks: [
      { x: 0, y: GROUND_Y, w: 4400, h: 70 },                    // 地面
      { x: 1100, y: 470, w: 260, h: 40 },                       // 隧道拱顶
      { x: 1800, y: 580, w: 120, h: 70 },                       // 排水渠台阶
      { x: 2300, y: 500, w: 200, h: 150 },                      // 货运电梯柱
      { x: 2700, y: 560, w: 160, h: 90 },                       // 掩体
      { x: 3200, y: 520, w: 220, h: 130 },                      // 装卸高台
    ],
    platforms: [
      { x: 480, y: 540, w: 200, h: 18 },
      { x: 820, y: 570, w: 150, h: 18 },
      { x: 1500, y: 500, w: 220, h: 18, move: { axis: 'x', range: 110, speed: 55, phase: 0 } },
      { x: 2450, y: 430, w: 200, h: 18 },
      { x: 3020, y: 505, w: 150, h: 18, move: { axis: 'y', range: 65, speed: 40, phase: 0.5 } },
    ],
    water: { x1: 1950, x2: 2290, baseY: 660, rise: 60, period: 7 },
    enemies: [
      { type: 'walker', x: 700, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'spitter', x: 1200, y: 470, w: 64, h: 76, hp: 4, maxHp: 4, cd: 1.4, tele: 0 },
      { type: 'walker', x: 1650, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'turret', x: 2050, y: GROUND_Y, w: 54, h: 64, hp: 4, maxHp: 4, cd: 1.2, tele: 0, burstLeft: 0, burstCd: 0 },
      { type: 'walker', x: 2520, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'spitter', x: 2560, y: 430, w: 64, h: 76, hp: 4, maxHp: 4, cd: 1.6, tele: 0 },
      { type: 'turret', elite: true, x: 3000, y: GROUND_Y, w: 54, h: 64, hp: 8, maxHp: 8, cd: 1.0, tele: 0, burstLeft: 0, burstCd: 0 },
      { type: 'walker', x: 3420, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'walker', x: 3540, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
    ],
    pickups: [
      { x: 1400, y: GROUND_Y, type: 'ammo' },
      { x: 1560, y: GROUND_Y, type: 'weapon', weapon: 'rail' },
      { x: 2200, y: GROUND_Y, type: 'health' },
      { x: 2960, y: GROUND_Y, type: 'cache' },
      { x: 3560, y: GROUND_Y, type: 'health' },
    ],
    checkpoints: [
      { x: 1750 },
      { x: 3660 },
    ],
    arena: { cameraX: 3060, left: 3660, right: 4310 },
  };

  const LEVELS = [LEVEL_1, LEVEL_2];

  // 第三关（探索段）：白色实验室，固定激光栅栏 + 悬浮警戒球；Boss「多臂实验体」后续批次补齐。
  const LEVEL_3 = {
    id: 'level-3',
    name: '第三关 · 无声研究所',
    width: 4600,
    hint: '向右推进 · 找到实验体收容舱',
    bossKind: 'multiarm',
    bossName: '多臂实验体',
    spawn: { x: 160, y: GROUND_Y },
    blocks: [
      { x: 0, y: GROUND_Y, w: 4600, h: 70 },                    // 地面
      { x: 700, y: 470, w: 220, h: 180 },                       // 培养槽
      { x: 1300, y: 500, w: 260, h: 40 },                       // 观察平台
      { x: 2000, y: 580, w: 140, h: 70 },                       // 实验台
      { x: 2600, y: 520, w: 120, h: 130 },                      // 隔离墙
      { x: 3300, y: 470, w: 240, h: 180 },                      // 收容舱
    ],
    platforms: [
      { x: 380, y: 540, w: 180, h: 18 },
      { x: 1050, y: 560, w: 160, h: 18 },
      { x: 1750, y: 480, w: 220, h: 18 },
      { x: 2280, y: 430, w: 200, h: 18 },
      { x: 2950, y: 505, w: 180, h: 18 },
      { x: 3700, y: 490, w: 200, h: 18 },
    ],
    enemies: [
      { type: 'drone', x: 620, y: 430, w: 56, h: 56, hp: 3, maxHp: 3, cd: 1.8, tele: 0 },
      { type: 'walker', x: 980, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'spitter', x: 1350, y: 500, w: 64, h: 76, hp: 4, maxHp: 4, cd: 1.4, tele: 0 },
      { type: 'turret', x: 2050, y: GROUND_Y, w: 54, h: 64, hp: 4, maxHp: 4, cd: 1.2, tele: 0, burstLeft: 0, burstCd: 0 },
      { type: 'drone', x: 2150, y: 400, w: 56, h: 56, hp: 3, maxHp: 3, cd: 2.0, tele: 0 },
      { type: 'walker', x: 2680, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'researcher', x: 2350, y: 430, w: 62, h: 88, hp: 5, maxHp: 5, cd: 1.1, tele: 0 },
      { type: 'linkCell', x: 1600, y: GROUND_Y, w: 76, h: 56, hp: 7, maxHp: 7 },
      { type: 'spitter', x: 3400, y: 470, w: 64, h: 76, hp: 4, maxHp: 4, cd: 1.6, tele: 0 },
      { type: 'turret', elite: true, x: 3550, y: GROUND_Y, w: 54, h: 64, hp: 8, maxHp: 8, cd: 1.0, tele: 0, burstLeft: 0, burstCd: 0 },
      { type: 'drone', x: 3900, y: 430, w: 56, h: 56, hp: 3, maxHp: 3, cd: 1.8, tele: 0 },
    ],
    pickups: [
      { x: 900, y: GROUND_Y, type: 'weapon', weapon: 'grenade' },
      { x: 1600, y: GROUND_Y, type: 'ammo' },
      { x: 2500, y: GROUND_Y, type: 'health' },
      { x: 3100, y: GROUND_Y, type: 'cache' },
      { x: 4050, y: GROUND_Y, type: 'health' },
    ],
    checkpoints: [
      { x: 1850 },
      { x: 3750 },
    ],
    // 可破坏孢子囊：挡路且接触扣血，打爆后清理出安全通道。
    spores: [
      { x: 1700, y: GROUND_Y, hp: 3 },
      { x: 2820, y: GROUND_Y, hp: 3 },
      { x: 4020, y: GROUND_Y, hp: 3 },
    ],
    // 激光栅栏：竖直光幕，按周期开 / 关，关之前有短暂预警。
    lasers: [
      { x: 1150, y1: 470, y2: GROUND_Y, period: 3.2, onTime: 1.4, phase: 0 },
      { x: 2550, y1: 400, y2: GROUND_Y, period: 3.8, onTime: 1.3, phase: 0.35 },
      { x: 3180, y1: 470, y2: GROUND_Y, period: 3.4, onTime: 1.2, phase: 0.7 },
    ],
    arena: { cameraX: 3320, left: 4200, right: 4600 },
  };

  // 第四关：公司办公楼与机房，扫描警报 + 人类安保 + 狙击无人机；Boss「门神」双机护卫。
  const LEVEL_4 = {
    id: 'level-4',
    name: '第四关 · 白塔中枢',
    width: 5000,
    hint: '向右推进 · 抵达中枢控制室',
    bossKind: 'gatekeeper',
    bossName: '双机护卫「门神」',
    spawn: { x: 160, y: GROUND_Y },
    blocks: [
      { x: 0, y: GROUND_Y, w: 5000, h: 70 },                    // 地面
      { x: 620, y: 470, w: 200, h: 180 },                       // 办公隔断
      { x: 1400, y: 520, w: 160, h: 130 },                      // 机房机柜
      { x: 2100, y: 440, w: 260, h: 50 },                       // 玻璃幕墙横梁
      { x: 2900, y: 560, w: 180, h: 90 },                       // 外部平台基座
      { x: 3600, y: 430, w: 180, h: 220 },                      // 电梯井
    ],
    platforms: [
      { x: 300, y: 520, w: 200, h: 18 },
      { x: 900, y: 560, w: 160, h: 18 },
      { x: 1650, y: 480, w: 220, h: 18 },
      { x: 2400, y: 510, w: 180, h: 18, move: { axis: 'y', range: 90, speed: 45, phase: 0 } },
      { x: 2700, y: 450, w: 160, h: 18 },
      { x: 3300, y: 540, w: 200, h: 18, move: { axis: 'x', range: 120, speed: 60, phase: 0.4 } },
      { x: 3900, y: 500, w: 180, h: 18 },
    ],
    enemies: [
      { type: 'walker', x: 700, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'shieldTrooper', x: 1000, y: GROUND_Y, w: 66, h: 58, hp: 6, maxHp: 6 },
      { type: 'sniperDrone', x: 1300, y: 380, w: 58, h: 58, hp: 3, maxHp: 3, cd: 2.4, tele: 0 },
      { type: 'turret', x: 1750, y: GROUND_Y, w: 54, h: 64, hp: 4, maxHp: 4, cd: 1.2, tele: 0, burstLeft: 0, burstCd: 0 },
      { type: 'shieldTrooper', x: 1900, y: GROUND_Y, w: 66, h: 58, hp: 6, maxHp: 6 },
      { type: 'spitter', x: 2150, y: 440, w: 64, h: 76, hp: 4, maxHp: 4, cd: 1.6, tele: 0 },
      { type: 'sniperDrone', x: 2500, y: 360, w: 58, h: 58, hp: 3, maxHp: 3, cd: 2.6, tele: 0 },
      { type: 'researcher', x: 2820, y: GROUND_Y, w: 62, h: 88, hp: 5, maxHp: 5, cd: 1.2, tele: 0 },
      { type: 'turret', elite: true, x: 3100, y: GROUND_Y, w: 54, h: 64, hp: 8, maxHp: 8, cd: 1.0, tele: 0, burstLeft: 0, burstCd: 0 },
      { type: 'shieldTrooper', x: 3450, y: GROUND_Y, w: 66, h: 58, hp: 6, maxHp: 6 },
      { type: 'sniperDrone', x: 3650, y: 330, w: 58, h: 58, hp: 3, maxHp: 3, cd: 2.4, tele: 0 },
      { type: 'walker', x: 3720, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
    ],
    pickups: [
      { x: 1250, y: GROUND_Y, type: 'ammo' },
      { x: 2300, y: GROUND_Y, type: 'health' },
      { x: 3250, y: GROUND_Y, type: 'cache' },
      { x: 3760, y: GROUND_Y, type: 'health' },
    ],
    checkpoints: [
      { x: 1800 },
      { x: 3560 },
    ],
    // 扫描警报：竖直扫描光幕，比实验室的激光更快。
    lasers: [
      { x: 1600, y1: 430, y2: GROUND_Y, period: 2.8, onTime: 1.1, phase: 0.2 },
      { x: 3350, y1: 430, y2: GROUND_Y, period: 3.0, onTime: 1.0, phase: 0.6 },
    ],
    arena: { cameraX: 3720, left: 3800, right: 4960 },
  };

  // 第五关：唯一俯视关。八方向移动、取消跳跃，环形通道 + 掩体 + 召唤型 Boss。
  const LEVEL_5 = {
    id: 'level-5',
    name: '第五关 · 下沉穹顶',
    mode: 'topdown',
    width: 2200,
    height: 1600,
    hint: '八方向移动 · 潜入穹顶中心',
    bossKind: 'hatchery',
    bossName: '环形孵化心',
    spawn: { x: 220, y: 820 },
    blocks: [
      { x: 0, y: 0, w: 2200, h: 40 },                           // 外墙
      { x: 0, y: 1560, w: 2200, h: 40 },
      { x: 0, y: 0, w: 40, h: 1600 },
      { x: 2160, y: 0, w: 40, h: 1600 },
      { x: 300, y: 300, w: 140, h: 140 },                        // 培养井
      { x: 300, y: 1160, w: 140, h: 140 },
      { x: 620, y: 700, w: 200, h: 120 },                        // 掩体
      { x: 980, y: 280, w: 140, h: 220 },
      { x: 980, y: 1100, w: 140, h: 220 },
      { x: 1250, y: 620, w: 120, h: 120 },                       // 环形通道内柱
      { x: 1250, y: 900, w: 120, h: 120 },
      { x: 1700, y: 240, w: 160, h: 160 },
      { x: 1700, y: 1200, w: 160, h: 160 },
    ],
    platforms: [],
    enemies: [
      { type: 'walker', x: 520, y: 560, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'walker', x: 520, y: 1080, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'spitter', x: 860, y: 620, w: 64, h: 76, hp: 4, maxHp: 4, cd: 1.4, tele: 0 },
      { type: 'linkCell', x: 1050, y: 830, w: 76, h: 56, hp: 7, maxHp: 7 },
      { type: 'researcher', x: 1180, y: 520, w: 62, h: 88, hp: 5, maxHp: 5, cd: 1.2, tele: 0 },
      { type: 'drone', x: 900, y: 1000, w: 56, h: 56, hp: 3, maxHp: 3, cd: 1.8, tele: 0 },
      { type: 'walker', x: 1450, y: 1150, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'spitter', x: 1500, y: 420, w: 64, h: 76, hp: 4, maxHp: 4, cd: 1.6, tele: 0 },
    ],
    pickups: [
      { x: 700, y: 900, type: 'ammo' },
      { x: 1340, y: 780, type: 'health' },
      { x: 1600, y: 800, type: 'cache' },
    ],
    checkpoints: [
      { x: 1120, y: 780 },
    ],
    // v0.34：俯视关没有精英哨戒炮，预设一处改件容器，保证每关都有一次改件选择
    reward: { x: 1450, y: 800 },
    arena: { cameraX: 920, left: 1780, right: 2140, top: 240, bottom: 1360, cx: 1950, cy: 800 },
  };

  // 第六关：信号塔与生态核心，复用全部既有机制；Boss「回声领队」三阶段最终战。
  const LEVEL_6 = {
    id: 'level-6',
    name: '第六关 · 最后的救援',
    width: 5200,
    hint: '向右推进 · 关闭循环',
    bossKind: 'echoLeader',
    bossName: '回声领队',
    spawn: { x: 160, y: GROUND_Y },
    blocks: [
      { x: 0, y: GROUND_Y, w: 5200, h: 70 },                    // 地面
      { x: 700, y: 500, w: 220, h: 150 },                       // 坍塌通道
      { x: 1100, y: 440, w: 260, h: 60 },                       // 顶板
      { x: 1700, y: 560, w: 160, h: 90 },
      { x: 2250, y: 470, w: 240, h: 180 },                      // 信号塔基座
      { x: 2900, y: 580, w: 180, h: 70 },
      { x: 3400, y: 450, w: 200, h: 200 },                      // 核心舱
      { x: 4100, y: 540, w: 200, h: 110 },
    ],
    platforms: [
      { x: 300, y: 540, w: 200, h: 18 },
      { x: 980, y: 520, w: 160, h: 18 },
      { x: 1450, y: 470, w: 200, h: 18, move: { axis: 'x', range: 100, speed: 55, phase: 0 } },
      { x: 2000, y: 520, w: 180, h: 18 },
      { x: 2600, y: 430, w: 200, h: 18, move: { axis: 'y', range: 70, speed: 45, phase: 0.3 } },
      { x: 3150, y: 500, w: 180, h: 18 },
      { x: 3700, y: 520, w: 200, h: 18, move: { axis: 'x', range: 120, speed: 60, phase: 0.6 } },
      { x: 4400, y: 480, w: 180, h: 18 },
    ],
    enemies: [
      { type: 'walker', x: 600, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
      { type: 'spitter', x: 760, y: 500, w: 64, h: 76, hp: 4, maxHp: 4, cd: 1.4, tele: 0 },
      { type: 'shieldTrooper', x: 1200, y: GROUND_Y, w: 66, h: 58, hp: 6, maxHp: 6 },
      { type: 'drone', x: 1350, y: 430, w: 56, h: 56, hp: 3, maxHp: 3, cd: 1.8, tele: 0 },
      { type: 'sniperDrone', x: 1650, y: 360, w: 58, h: 58, hp: 3, maxHp: 3, cd: 2.4, tele: 0 },
      { type: 'linkCell', x: 1900, y: GROUND_Y, w: 76, h: 56, hp: 7, maxHp: 7 },
      { type: 'researcher', x: 2320, y: 470, w: 62, h: 88, hp: 5, maxHp: 5, cd: 1.2, tele: 0 },
      { type: 'turret', x: 2750, y: GROUND_Y, w: 54, h: 64, hp: 4, maxHp: 4, cd: 1.2, tele: 0, burstLeft: 0, burstCd: 0 },
      { type: 'turret', elite: true, x: 3250, y: GROUND_Y, w: 54, h: 64, hp: 8, maxHp: 8, cd: 1.0, tele: 0, burstLeft: 0, burstCd: 0 },
      { type: 'shieldTrooper', x: 3520, y: GROUND_Y, w: 66, h: 58, hp: 6, maxHp: 6 },
      { type: 'sniperDrone', x: 3900, y: 340, w: 58, h: 58, hp: 3, maxHp: 3, cd: 2.2, tele: 0 },
      { type: 'walker', x: 4150, y: GROUND_Y, w: 70, h: 50, hp: 3, maxHp: 3 },
    ],
    pickups: [
      { x: 1350, y: GROUND_Y, type: 'ammo' },
      { x: 2100, y: GROUND_Y, type: 'health' },
      { x: 3050, y: GROUND_Y, type: 'cache' },
      { x: 4300, y: GROUND_Y, type: 'health' },
    ],
    checkpoints: [
      { x: 2150 },
      { x: 4320 },
    ],
    spores: [
      { x: 2050, y: GROUND_Y, hp: 3 },
      { x: 4000, y: GROUND_Y, hp: 3 },
    ],
    lasers: [
      { x: 1550, y1: 430, y2: GROUND_Y, period: 3.0, onTime: 1.1, phase: 0.15 },
      { x: 3850, y1: 430, y2: GROUND_Y, period: 3.2, onTime: 1.2, phase: 0.55 },
    ],
    arena: { cameraX: 3920, left: 4200, right: 5140 },
  };

  LEVELS.push(LEVEL_3);
  LEVELS.push(LEVEL_4);
  LEVELS.push(LEVEL_5);
  LEVELS.push(LEVEL_6);
  let levelIndex = 0;

  function currentLevel() {
    return LEVELS[levelIndex];
  }

  function levelWidth() {
    const lv = LEVELS[levelIndex];
    return lv && typeof lv.width === 'number' ? lv.width : LEVEL_W;
  }

  function levelHeight() {
    const lv = LEVELS[levelIndex];
    return lv && typeof lv.height === 'number' ? lv.height : H;
  }

  // 俯视关：八方向移动、取消跳跃与姿态，镜头两轴跟随。
  function isTopdown() {
    const lv = LEVELS[levelIndex];
    return !!lv && lv.mode === 'topdown';
  }

  const PLAYER = {
    w: 50,
    hStand: 144,
    hCrouch: 95,
    hProne: 49,
    speed: 320,
    crouchSpeed: 160,
    proneSpeed: 105,
    jump: 1180,
    rollSpeed: 520,
    rollTime: 0.5,
    rollH: 81,
    // 俯视关用更小的碰撞盒，避免贴墙时被挡住大半个身位。
    hTop: 44,
  };

  const MINION_CAP = 2;
  const MOD_SLOTS = 3;
  const RECYCLE_FULL = 3;
  const RECYCLE_MAG_KILLS = 12;
  // 武器表：射速 / 弹药上限 / 伤害都按这里取，新增武器只改这一处。rifle 无限弹药。
  const WEAPONS = {
    rifle: { name: '脉冲步枪', order: 0, maxAmmo: 0, startAmmo: 0, pickup: 0 },
    shotgun: { name: '弧光散射', order: 1, maxAmmo: 16, startAmmo: 8, pickup: 8 },
    rail: { name: '穿钉磁轨', order: 2, maxAmmo: 6, startAmmo: 3, pickup: 3 },
    grenade: { name: '榴弹发射器', order: 3, maxAmmo: 6, startAmmo: 3, pickup: 3 },
  };
  const WEAPON_ORDER = Object.keys(WEAPONS).sort((a, b) => WEAPONS[a].order - WEAPONS[b].order);
  // 改件家族按已拥有的最高级结算效果，避免同族多级互相叠加。
  const MOD_FAMILIES = {
    recycleMag: { kills: { 1: 12, 2: 8, 3: 5 } },
    rollSurplus: { scale: { 1: 0.92, 2: 0.85, 3: 0.78 } },
    dangerInstinct: { reduce: { 1: 1, 2: 2, 3: 3 }, cd: { 1: 8, 2: 6, 3: 5 } },
    // v0.34 新增三个家族：切枪增伤 / 连续命中过载 / 补给强化
    quickDraw: { shots: { 1: 3, 2: 5, 3: 5 }, bonus: { 1: 0.15, 2: 0.25, 3: 0.35 } },
    weakOverload: { need: { 1: 6, 2: 5, 3: 4 }, bonus: { 1: 2, 2: 3, 3: 4 } },
    supplyAffinity: { heal: { 1: 0.25, 2: 0.5, 3: 0.5 }, pulse: { 1: 0, 2: 0, 3: 1 } },
  };
  // 粒子和子弹都有硬上限，超了丢最旧的一批，避免长时间战斗后卡顿。
  const MAX_PARTICLES = 260;
  const MAX_BULLETS = 140;

  function trimOldest(list, max) {
    if (list.length > max) list.splice(0, list.length - max);
    return list;
  }

  // 改件按家族分三级：I 级首关就出，II / III 级随关卡推进解锁（minLevel 是关卡下标）。
  const MOD_POOL = [
    {
      id: 'recycleMag', family: 'recycleMag', name: '回收弹仓 I', tier: 1, minLevel: 0, kind: 'mod',
      effect: '特殊武器每累计击杀 12 个敌人，返还 1 发弹药',
      cost: '',
    },
    {
      id: 'rollSurplus', family: 'rollSurplus', name: '翻滚余能 I', tier: 1, minLevel: 0, kind: 'mod',
      effect: '翻滚结束后 1.5 秒内，射击间隔 ×0.92',
      cost: '',
    },
    {
      id: 'dangerInstinct', family: 'dangerInstinct', name: '险境直觉 I', tier: 1, minLevel: 0, kind: 'mod',
      effect: '受击后 2 秒内，下一次伤害减 1；每 8 秒最多一次',
      cost: '',
    },
    {
      id: 'recycleMagII', family: 'recycleMag', name: '回收弹仓 II', tier: 2, minLevel: 1, kind: 'mod',
      effect: '特殊武器每累计击杀 8 个敌人，返还 1 发弹药',
      cost: '',
    },
    {
      id: 'rollSurplusII', family: 'rollSurplus', name: '翻滚余能 II', tier: 2, minLevel: 1, kind: 'mod',
      effect: '翻滚结束后 1.5 秒内，射击间隔 ×0.85',
      cost: '',
    },
    {
      id: 'dangerInstinctII', family: 'dangerInstinct', name: '险境直觉 II', tier: 2, minLevel: 1, kind: 'mod',
      effect: '受击后 2 秒内，下一次伤害减 2；每 6 秒最多一次',
      cost: '',
    },
    {
      id: 'recycleMagIII', family: 'recycleMag', name: '回收弹仓 III', tier: 3, minLevel: 2, kind: 'mod',
      effect: '特殊武器每累计击杀 5 个敌人，返还 1 发弹药',
      cost: '',
    },
    {
      id: 'rollSurplusIII', family: 'rollSurplus', name: '翻滚余能 III', tier: 3, minLevel: 2, kind: 'mod',
      effect: '翻滚结束后 1.5 秒内，射击间隔 ×0.78',
      cost: '',
    },
    {
      id: 'dangerInstinctIII', family: 'dangerInstinct', name: '险境直觉 III', tier: 3, minLevel: 2, kind: 'mod',
      effect: '受击后 2 秒内，下一次伤害减 3；每 5 秒最多一次',
      cost: '',
    },
    // v0.34：三个新家族从第二关起进入改件池（首关仍固定三张 I 级教学卡）
    {
      id: 'quickDraw', family: 'quickDraw', name: '双枪节奏 I', tier: 1, minLevel: 1, kind: 'mod',
      effect: '切枪后 3 次射击伤害 +15%',
      cost: '',
    },
    {
      id: 'quickDrawII', family: 'quickDraw', name: '双枪节奏 II', tier: 2, minLevel: 2, kind: 'mod',
      effect: '切枪后 5 次射击伤害 +25%',
      cost: '',
    },
    {
      id: 'quickDrawIII', family: 'quickDraw', name: '双枪节奏 III', tier: 3, minLevel: 3, kind: 'mod',
      effect: '切枪后 5 次射击伤害 +35%',
      cost: '',
    },
    {
      id: 'weakOverload', family: 'weakOverload', name: '弱点过载 I', tier: 1, minLevel: 1, kind: 'mod',
      effect: '连续命中同一目标 6 次后，下一击额外 +2 伤害',
      cost: '',
    },
    {
      id: 'weakOverloadII', family: 'weakOverload', name: '弱点过载 II', tier: 2, minLevel: 2, kind: 'mod',
      effect: '连续命中同一目标 5 次后，下一击额外 +3 伤害',
      cost: '',
    },
    {
      id: 'weakOverloadIII', family: 'weakOverload', name: '弱点过载 III', tier: 3, minLevel: 3, kind: 'mod',
      effect: '连续命中同一目标 4 次后，下一击额外 +4 伤害',
      cost: '',
    },
    {
      id: 'supplyAffinity', family: 'supplyAffinity', name: '补给亲和 I', tier: 1, minLevel: 1, kind: 'mod',
      effect: '急救喷雾 / 整备箱的恢复量 +25%',
      cost: '',
    },
    {
      id: 'supplyAffinityII', family: 'supplyAffinity', name: '补给亲和 II', tier: 2, minLevel: 2, kind: 'mod',
      effect: '急救喷雾 / 整备箱的恢复量 +50%',
      cost: '',
    },
    {
      id: 'supplyAffinityIII', family: 'supplyAffinity', name: '补给亲和 III', tier: 3, minLevel: 3, kind: 'mod',
      effect: '恢复量 +50%；拾取补给时释放脉冲清除附近敌弹',
      cost: '',
    },
  ];

  // 回声遗物池（v0.34 扩到 4 件；v0.37 起已有遗物时面板给二选一）：单槽可替换，替换时撤销旧遗物代价。
  // short 为卡片上的精简说明。
  const RELICS = [
    {
      id: 'symbioticFilter', name: '共生滤芯', kind: 'relic',
      effect: '所有恢复效果 +50%', cost: '最大生命 -1', hud: '恢复 +50% · 生命 -1',
      short: '所有恢复 +50%',
    },
    {
      id: 'echoMag', name: '回声弹仓', kind: 'relic',
      effect: '切枪后下一发额外射出一枚不耗弹的回声弹（6 秒冷却）', cost: '只在切枪后触发', hud: '切枪回声弹',
      short: '切枪后下一发追加回声弹',
    },
    {
      id: 'unsentLetter', name: '未寄出的信', kind: 'relic',
      effect: '每缺 1 格生命，射击间隔缩短 7%（最多 -30%）', cost: '需要保持在低生命', hud: '残血射速提升',
      short: '残血时射击更快（最多 -30%）',
    },
    {
      id: 'blankTag', name: '空白身份牌', kind: 'relic',
      effect: '每关一次：致命伤害后原地以 2 格生命复起', cost: '每关仅一次 · 硬核无效', hud: '每关一次复起',
      short: '每关一次原地复起 2 格',
    },
  ];
  const FIRST_RELIC = RELICS[0];

  // ---------- 状态 ----------
  let state = 'title'; // title | play | dead | pause | win
  let player;
  let enemies = [];
  let bullets = [];
  let particles = [];
  let corpses = [];       // 敌人死亡演出（v0.40）：受击定格 → 切片解体 → 淡出
  let bossDeath = null;   // Boss 击破过载演出：{ kind, x, y, w, h, t, dur }
  let pickups = [];
  let checkpoints = [];
  let spores = [];
  let bossArena = { active: false, cleared: false, cameraX: 2870, left: 3460, right: 4110 };
  let boss = null;
  let beams = [];
  let hazards = [];
  let platformShake = 0;
  let winTimer = 0;
  let bossReward = null;      // v0.48 击破 Boss 后的武器升级三选一候选
  let bossRewardIndex = 0;
  let deaths = 0;
  let hintsShown = {};
  function makeBuild() {
    return {
      mods: [],
      relic: null,
      support: { id: 'beacon', charges: 1, cd: 0 },
      recycle: 0,
      kills: 0,
      rerollUsed: false,
      weaponMk: { rifle: 1, shotgun: 1, rail: 1, grenade: 1 },
      ownedWeapons: ['rifle', 'shotgun'],
    };
  }
  let build = makeBuild();
  let rewardNode = null;   // 精英哨戒炮清空后落下的改件容器，或关卡预设的改件节点
  let rewardPanel = null;  // 暂停式三选一面板
  let overloadTarget = null; // 弱点过载：当前连续命中的目标
  let overloadHits = 0;
  let blankTagUsed = false;  // 空白身份牌：本关是否已触发过复起
  let dropPity = 0;          // 普通敌人掉落保底计数：连续未掉落次数
  let logs = [];             // 当前关的回声档案收集点
  let events = [];           // 当前关的特殊奖励事件（救援舱 / 军需箱 / 救援信号）
  let beacon = null;         // 战术支援「救援信标」：{ x, y, t, pulseT }
  const SUPPORT_CD = 24;
  const SUPPORT_DURATION = 8;
  let camera = { x: 0, y: 0 };
  let shake = 0;
  let deadTimer = 0;
  let weapon = 'rifle';
  let ammo = 8;
  let railAmmo = 0;
  let grenadeAmmo = 0;
  // assist：仅锁前方目标，保持锁定；full：旧版任意方向最近目标；manual：关闭辅助与自动射击
  let aimMode = 'assist';
  let aimTarget = null;
  let elapsed = 0;
  let toastText = '';
  let toastT = 0;
  let fps = 60;
  let lastFpsT = performance.now();

  // ---------- 设置与菜单 ----------
  const VOLUME_STEPS = 5;
  const VOLUME_GAIN = 0.5;
  const SHAKE_LEVELS = [0, 0.5, 1];
  const HARDCORE_LIVES = 3;
  // v0.42：可重映射的核心动作键位。方向键 / 右 Shift 始终作为备用键保留，菜单导航键不参与重映射。
  const DEFAULT_KEYS = {
    left: 'KeyA', right: 'KeyD', jump: 'Space', roll: 'ShiftLeft',
    stance: 'KeyS', fire: 'KeyJ', switch: 'KeyK', interact: 'KeyE', support: 'KeyF',
  };
  const KEY_FALLBACKS = {
    left: ['ArrowLeft'], right: ['ArrowRight'], roll: ['ShiftRight'], stance: ['ArrowDown'],
  };
  const KEY_BIND_ITEMS = [
    { id: 'left', label: '向左移动' },
    { id: 'right', label: '向右移动' },
    { id: 'jump', label: '跳跃' },
    { id: 'roll', label: '翻滚' },
    { id: 'stance', label: '蹲 / 卧' },
    { id: 'fire', label: '射击' },
    { id: 'switch', label: '切换武器' },
    { id: 'interact', label: '交互 / 开启改件 / 事件' },
    { id: 'support', label: '战术支援：救援信标' },
  ];
  // 系统与调试键保留，不允许绑定到动作上；Esc 用于取消改键。
  const RESERVED_KEYS = [
    'Escape', 'Enter', 'NumpadEnter', 'Tab', 'KeyM', 'KeyR', 'KeyP', 'KeyV', 'KeyY',
    'KeyO', 'KeyH', 'KeyT', 'KeyC', 'KeyL', 'KeyG', 'KeyB', 'KeyN',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  ];
  // v0.51：手柄键位可重映射（默认沿用原 PAD_BUTTON_MAP 并补交互 / 救援信标）。
  const DEFAULT_PAD_KEYS = {
    jump: 0, roll: 1, fire: 2, switch: 3, stance: 4, aim: 5, support: 6, interact: 7,
  };
  const PAD_BIND_ITEMS = [
    { id: 'jump', label: '跳跃' },
    { id: 'roll', label: '翻滚' },
    { id: 'fire', label: '射击' },
    { id: 'switch', label: '切换武器' },
    { id: 'stance', label: '蹲 / 卧' },
    { id: 'aim', label: '索敌模式' },
    { id: 'support', label: '战术支援：救援信标' },
    { id: 'interact', label: '交互 / 开启改件 / 事件' },
  ];
  const PAD_RESERVED_BUTTONS = [8, 9, 16];
  let settings = {
    sfxVolume: 4, musicVolume: 4, shake: 1, flash: true, touchLayout: 'right',
    difficulty: 'normal', music: true, haptics: true,
    keys: Object.assign({}, DEFAULT_KEYS),
    padKeys: Object.assign({}, DEFAULT_PAD_KEYS),
  };
  let lives = HARDCORE_LIVES;
  let screenFlash = 0;
  // 演出层：黑边 + 缩放 + 字幕，只影响渲染，不改逻辑坐标与判定。
  let cinema = null;
  let letterbox = 0;
  let endingT = 0;
  let prevState = 'title';
  let pauseIndex = 0;
  let settingsIndex = 0;
  let settingsReturn = 'title';
  let keysIndex = 0;
  let keyCapture = null;   // 正在等待新键盘按键的动作 id
  let padCapture = null;   // 正在等待新柄键的动作 id
  let keysTab = 'keyboard'; // 'keyboard' | 'gamepad'
  let padCapturePrev = [];
  let keyNotice = '';      // 改键页底部提示（成功 / 冲突 / 保留键）
  // 标题页关卡选择：默认停在当前解锁的最高关。
  let selectedLevel = 0;

  const PAUSE_ITEMS = [
    { id: 'resume', label: '继续' },
    { id: 'settings', label: '设置' },
    { id: 'restart', label: '重开本局' },
    { id: 'title', label: '回到标题' },
  ];

  const SETTINGS_ITEMS = [
    { id: 'sfxVolume', label: '音效音量' },
    { id: 'musicVolume', label: '音乐音量' },
    { id: 'mute', label: '音效输出' },
    { id: 'haptics', label: '触觉反馈' },
    { id: 'shake', label: '震屏强度' },
    { id: 'flash', label: '受击闪白' },
    { id: 'touchLayout', label: '触屏布局' },
    { id: 'difficulty', label: '难度' },
    { id: 'music', label: '背景音乐' },
    { id: 'keys', label: '按键设置' },
    { id: 'back', label: '返回' },
  ];

  // ---------- 存档（localStorage，缺失时静默降级） ----------
  const SAVE_KEY = 'dge.save.v1';
  const SAVE_VERSION = 5;
  let save = emptySave();
  let runFarthest = 0;
  let waterTick = 0;
  // 本场 Boss 战中玩家被命中的次数，用来判定「无伤击破」
  let bossFightHits = 0;

  function emptySave() {
    return {
      version: SAVE_VERSION,
      progress: { farthest: 0, checkpoints: 0, level: 0, byLevel: {} },
      stats: { wins: 0, bestTime: 0, downs: 0 },
      records: {},       // levelId -> { clears, bestTime, bestDeaths }
      achievements: {},  // id -> true
      logs: [],          // v4：已收录的回声档案 id
      run: null,         // 中途续关快照
    };
  }

  // 隐私模式或沙箱里读 window.localStorage 可能直接抛错，这里只做可用性探测。
  function storageSafe() {
    try {
      const store = window.localStorage;
      if (!store || typeof store.getItem !== 'function') return null;
      return store;
    } catch (err) {
      return null;
    }
  }

  function numberOr(value, fallback, min, max) {
    if (typeof value !== 'number' || !isFinite(value)) return fallback;
    return clamp(value, min, max);
  }

  // 只落盘需要跨局保留的东西：设置、静音、最远进度与累计统计。
  function saveGame() {
    const store = storageSafe();
    if (!store) return false;
    const data = {
      version: SAVE_VERSION,
      settings: {
        sfxVolume: settings.sfxVolume,
        musicVolume: settings.musicVolume,
        haptics: settings.haptics,
        shake: settings.shake,
        flash: settings.flash,
        touchLayout: settings.touchLayout,
        difficulty: settings.difficulty,
        music: settings.music,
        keys: Object.assign({}, settings.keys),
        padKeys: Object.assign({}, settings.padKeys),
      },
      muted: muted,
      progress: {
        farthest: Math.round(save.progress.farthest),
        checkpoints: save.progress.checkpoints,
        level: save.progress.level,
        byLevel: Object.assign({}, save.progress.byLevel),
      },
      stats: {
        wins: save.stats.wins,
        bestTime: Math.round(save.stats.bestTime),
        downs: save.stats.downs,
      },
      records: Object.assign({}, save.records),
      achievements: Object.assign({}, save.achievements),
      logs: save.logs.slice(),
      run: save.run ? JSON.parse(JSON.stringify(save.run)) : null,
    };
    try {
      store.setItem(SAVE_KEY, JSON.stringify(data));
      return true;
    } catch (err) {
      return false; // 配额满或被禁用时保持静默
    }
  }

  // 读档：JSON 损坏、字段类型不对、结构缺失都按默认值处理，绝不抛错。
  function loadSave() {
    save = emptySave();
    const store = storageSafe();
    if (!store) return null;
    let raw = null;
    try {
      raw = store.getItem(SAVE_KEY);
    } catch (err) {
      return null;
    }
    if (!raw) return null;
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch (err) {
      return null;
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;

    const s = data.settings && typeof data.settings === 'object' ? data.settings : {};
    // v5：音效 / 音乐完全独立分轨；旧档 volume 同时迁移为 sfxVolume 与缺失的 musicVolume。
    const legacyVol = typeof s.volume === 'number' ? s.volume : undefined;
    settings.sfxVolume = Math.round(numberOr(s.sfxVolume !== undefined ? s.sfxVolume : legacyVol, settings.sfxVolume, 0, VOLUME_STEPS));
    settings.musicVolume = Math.round(numberOr(s.musicVolume !== undefined ? s.musicVolume : legacyVol, settings.musicVolume, 0, VOLUME_STEPS));
    settings.haptics = typeof s.haptics === 'boolean' ? s.haptics : settings.haptics;
    settings.shake = SHAKE_LEVELS.indexOf(s.shake) >= 0 ? s.shake : settings.shake;
    settings.flash = typeof s.flash === 'boolean' ? s.flash : settings.flash;
    settings.touchLayout = s.touchLayout === 'left' || s.touchLayout === 'right' ? s.touchLayout : settings.touchLayout;
    settings.music = typeof s.music === 'boolean' ? s.music : settings.music;
    settings.difficulty = s.difficulty === 'hardcore' ? 'hardcore' : s.difficulty === 'normal' ? 'normal' : settings.difficulty;
    // 键位迁移：旧档没有 keys 字段时全用默认；非法 / 保留键 / 重复键逐项回退默认。
    const rawKeys = s.keys && typeof s.keys === 'object' ? s.keys : {};
    const loadedKeys = {};
    for (const id of Object.keys(DEFAULT_KEYS)) {
      const code = rawKeys[id];
      if (typeof code !== 'string' || !/^[A-Za-z0-9]+$/.test(code)) continue;
      if (RESERVED_KEYS.indexOf(code) >= 0) continue;
      if (Object.values(loadedKeys).indexOf(code) >= 0) continue;
      loadedKeys[id] = code;
    }
    settings.keys = Object.assign({}, DEFAULT_KEYS, loadedKeys);
    // 手柄键位迁移：旧档缺字段用默认；越界 / 保留键 / 重复项回退默认。
    const rawPad = s.padKeys && typeof s.padKeys === 'object' ? s.padKeys : {};
    const loadedPad = {};
    for (const id of Object.keys(DEFAULT_PAD_KEYS)) {
      const btn = rawPad[id];
      if (typeof btn !== 'number' || !isFinite(btn) || btn < 0 || btn > 17 || Math.floor(btn) !== btn) continue;
      if (PAD_RESERVED_BUTTONS.indexOf(btn) >= 0) continue;
      if (Object.values(loadedPad).indexOf(btn) >= 0) continue;
      loadedPad[id] = btn;
    }
    settings.padKeys = Object.assign({}, DEFAULT_PAD_KEYS, loadedPad);
    muted = typeof data.muted === 'boolean' ? data.muted : false;

    const p = data.progress && typeof data.progress === 'object' ? data.progress : {};
    save.progress.farthest = numberOr(p.farthest, 0, 0, 99999);
    save.progress.checkpoints = Math.round(numberOr(p.checkpoints, 0, 0, 99));
    save.progress.level = Math.round(numberOr(p.level, 0, 0, LEVELS.length - 1));
    const byLevel = p.byLevel && typeof p.byLevel === 'object' ? p.byLevel : {};
    for (const id of Object.keys(byLevel)) {
      const far = numberOr(byLevel[id], 0, 0, 99999);
      if (far > 0) save.progress.byLevel[id] = far;
    }
    // 旧版只有 farthest 一个总进度，迁移到第一关。
    if (Object.keys(save.progress.byLevel).length === 0 && save.progress.farthest > 0) {
      save.progress.byLevel[LEVEL_1.id] = save.progress.farthest;
    }

    const st = data.stats && typeof data.stats === 'object' ? data.stats : {};
    save.stats.wins = Math.round(numberOr(st.wins, 0, 0, 9999));
    save.stats.bestTime = numberOr(st.bestTime, 0, 0, 99999);
    save.stats.downs = Math.round(numberOr(st.downs, 0, 0, 9999));

    // v3：每关成绩、成就与中途续关快照。旧档缺这些字段时按空处理，不影响原有数据。
    const rec = data.records && typeof data.records === 'object' ? data.records : {};
    const knownLevels = LEVELS.map(l => l.id);
    for (const id of Object.keys(rec)) {
      if (knownLevels.indexOf(id) < 0) continue;
      const r = rec[id];
      if (!r || typeof r !== 'object') continue;
      save.records[id] = {
        clears: Math.round(numberOr(r.clears, 0, 0, 9999)),
        bestTime: numberOr(r.bestTime, 0, 0, 99999),
        bestDeaths: Math.round(numberOr(r.bestDeaths, 0, 0, 9999)),
      };
    }
    const ach = data.achievements && typeof data.achievements === 'object' ? data.achievements : {};
    for (const id of ACHIEVEMENT_IDS) if (ach[id] === true) save.achievements[id] = true;
    // v4：回声档案收集。旧档没有该字段时按空列表处理，自动升级到 v4。
    if (Array.isArray(data.logs)) {
      for (const id of data.logs) {
        if (ARCHIVE_LOGS.some(l => l.id === id) && save.logs.indexOf(id) < 0) save.logs.push(id);
      }
    }
    save.run = normalizeRun(data.run);
    return save;
  }

  function hasSaveRecord() {
    return save.progress.farthest > 0 || save.stats.wins > 0 || save.stats.downs > 0;
  }

  function saveSummary() {
    const at = clamp(Math.round(save.progress.level), 0, LEVELS.length - 1);
    const lv = LEVELS[at];
    const far = save.progress.byLevel[lv.id] || 0;
    const pct = lv.width > 0 ? Math.round((far / lv.width) * 100) : 0;
    const best = save.stats.bestTime > 0
      ? Math.floor(save.stats.bestTime / 60) + ':' + String(Math.floor(save.stats.bestTime % 60)).padStart(2, '0')
      : '--';
    return '最远 第 ' + (at + 1) + ' 关 ' + pct + '%　通关 ' + save.stats.wins + ' 次　最佳 ' + best
      + '　累计倒地 ' + save.stats.downs + ' 次';
  }

  // 最远进度按关卡分别记，level 记录已到达过的最高关。
  function recordProgress() {
    const lv = currentLevel();
    const far = Math.round(runFarthest);
    if (far > (save.progress.byLevel[lv.id] || 0)) save.progress.byLevel[lv.id] = far;
    save.progress.farthest = Math.max(save.progress.farthest, far);
    save.progress.level = Math.max(save.progress.level, levelIndex);
  }

  // 通关统计只在该局第一次进入结算时记一次。
  function recordWin() {
    save.stats.wins += 1;
    save.stats.bestTime = save.stats.bestTime > 0 ? Math.min(save.stats.bestTime, elapsed) : elapsed;
    recordProgress();
    recordLevelClear();
    // 结算类成就：零倒地、三分钟内、硬核、战役完成
    if (deaths === 0) unlockAchievement('noDown');
    if (elapsed <= 180) unlockAchievement('speedrun');
    if (isHardcore()) unlockAchievement('hardcoreClear');
    if (levelIndex >= LEVELS.length - 1) unlockAchievement('campaign');
    saveGame();
  }

  // ---------- 成就 ----------
  const ACHIEVEMENTS = [
    { id: 'firstBlood', name: '第一次回响', hint: '击破任意 Boss' },
    { id: 'flawlessBoss', name: '零信号丢失', hint: '整场 Boss 战不受一次伤' },
    { id: 'noDown', name: '没有掉线', hint: '单关零倒地通关' },
    { id: 'speedrun', name: '信号抢占', hint: '单关 3 分钟内通关' },
    { id: 'arsenal', name: '全频段', hint: '一局内集齐四把武器' },
    { id: 'modded', name: '改件工程师', hint: '把一件改件升到 III 级' },
    { id: 'hardcoreClear', name: '硬核幸存者', hint: '硬核难度通关任意关卡' },
    { id: 'campaign', name: '循环之外', hint: '完成六关战役' },
  ];
  const ACHIEVEMENT_IDS = ACHIEVEMENTS.map(a => a.id);

  function achievementCount() {
    return ACHIEVEMENT_IDS.filter(id => save.achievements[id]).length;
  }

  function unlockAchievement(id) {
    const def = ACHIEVEMENTS.find(a => a.id === id);
    if (!def || save.achievements[id]) return false;
    save.achievements[id] = true;
    saveGame();
    // 不盖掉正在显示的击杀 / 阶段提示，成就只补声音
    if (toastT <= 0) showToast('成就解锁 · ' + def.name);
    sfx('achievement');
    return true;
  }

  // 每关独立成绩：通关次数、最佳用时、最少倒地。
  function recordLevelClear() {
    const id = currentLevel().id;
    const rec = save.records[id] || { clears: 0, bestTime: 0, bestDeaths: 0 };
    rec.clears += 1;
    if (!rec.bestTime || elapsed < rec.bestTime) rec.bestTime = elapsed;
    if (!rec.bestDeaths || deaths < rec.bestDeaths) rec.bestDeaths = deaths;
    save.records[id] = rec;
    return rec;
  }

  function bestTimeText(seconds) {
    if (!(seconds > 0)) return '--';
    return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  }

  // ---------- 中途续关 ----------
  // 检查点激活 / 进关时把「关卡 + 检查点 + Build + 用时」写成快照，标题页可直接续上。
  function runSnapshot(cpIndex) {
    return {
      level: levelIndex,
      cp: cpIndex,
      elapsed: Math.round(elapsed * 10) / 10,
      lives: lives,
      weapon: weapon,
      build: {
        mods: build.mods.slice(),
        relic: build.relic,
        recycle: build.recycle,
        kills: build.kills,
        weaponMk: Object.assign({}, build.weaponMk),
        ownedWeapons: build.ownedWeapons.slice(),
      },
    };
  }

  function snapshotRun(cpIndex) {
    save.run = runSnapshot(cpIndex);
    saveGame();
    return save.run;
  }

  // 退出到标题时记录一次：有检查点就从最近点亮的检查点续，没有就从关卡起点续。
  // 注意暂停菜单里 state 已经是 pause，这里要一并放行。
  function saveRunOnExit() {
    if (state !== 'play' && state !== 'pause') return false;
    const idx = checkpoints.reduce((best, cp, i) => (cp.active ? i : best), -1);
    return !!snapshotRun(idx);
  }

  function clearRun() {
    if (!save.run) return false;
    save.run = null;
    saveGame();
    return true;
  }

  // 读档时逐项校验快照，任何字段非法都退回安全值，坏档不会把玩家卡在空气里。
  function normalizeRun(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const level = Math.round(numberOr(raw.level, -1, -1, LEVELS.length - 1));
    if (level < 0) return null;
    const b = raw.build && typeof raw.build === 'object' ? raw.build : {};
    const mk = b.weaponMk && typeof b.weaponMk === 'object' ? b.weaponMk : {};
    const mkOf = w => Math.round(numberOr(mk[w], 1, 1, 3));
    const owned = Array.isArray(b.ownedWeapons) ? b.ownedWeapons.filter(w => WEAPONS[w]) : [];
    return {
      level,
      cp: Math.round(numberOr(raw.cp, -1, -1, 9)),
      elapsed: numberOr(raw.elapsed, 0, 0, 99999),
      lives: Math.round(numberOr(raw.lives, HARDCORE_LIVES, 0, HARDCORE_LIVES)),
      weapon: WEAPONS[raw.weapon] ? raw.weapon : 'rifle',
      build: {
        mods: Array.isArray(b.mods) ? b.mods.filter(id => MOD_POOL.some(m => m.id === id)).slice(0, MOD_SLOTS) : [],
        relic: RELICS.some(r => r.id === b.relic) ? b.relic : null,
        recycle: Math.round(numberOr(b.recycle, 0, 0, 3)),
        kills: Math.round(numberOr(b.kills, 0, 0, 99999)),
        weaponMk: { rifle: mkOf('rifle'), shotgun: mkOf('shotgun'), rail: mkOf('rail'), grenade: mkOf('grenade') },
        ownedWeapons: owned.length ? owned : ['rifle', 'shotgun'],
      },
    };
  }

  // 从快照恢复：按关卡重置，再套回 Build 与检查点位置。
  function resumeRun() {
    const snap = save.run;
    if (!snap) return false;
    levelIndex = clamp(snap.level, 0, LEVELS.length - 1);
    resetGame({ preserveBuild: false, quiet: true });
    build = makeBuild();
    build.mods = snap.build.mods.slice();
    build.relic = snap.build.relic;
    build.recycle = snap.build.recycle;
    build.kills = snap.build.kills;
    build.weaponMk = Object.assign({}, snap.build.weaponMk);
    build.ownedWeapons = snap.build.ownedWeapons.slice();
    weapon = snap.build.ownedWeapons.includes(snap.weapon) ? snap.weapon : 'rifle';
    ammo = WEAPONS.shotgun.startAmmo;
    railAmmo = build.ownedWeapons.includes('rail') ? WEAPONS.rail.startAmmo : 0;
    grenadeAmmo = build.ownedWeapons.includes('grenade') ? WEAPONS.grenade.startAmmo : 0;
    // 已经把检查点走过的那几个重新点亮，重生点才是对的
    const cpIndex = clamp(snap.cp, -1, checkpoints.length - 1);
    for (let i = 0; i <= cpIndex; i += 1) checkpoints[i].active = true;
    const at = cpIndex >= 0 ? checkpoints[cpIndex] : null;
    player.x = at ? at.x : currentLevel().spawn.x;
    player.y = at ? at.y : currentLevel().spawn.y;
    player.hp = player.maxHp;
    player.invuln = 1.5;
    elapsed = snap.elapsed;
    runFarthest = player.x;
    lives = snap.lives || HARDCORE_LIVES;
    camera.x = clamp(player.x - W / 2, 0, Math.max(0, levelWidth() - W));
    camera.y = isTopdown() ? clamp(player.y - H / 2, 0, Math.max(0, levelHeight() - H)) : 0;
    state = 'play';
    showToast('从上次进度继续 · 第 ' + (levelIndex + 1) + ' 关');
    snapshotRun(cpIndex);
    return true;
  }

  // v0.51：音效 / 音乐两条完全独立的总线增益（都只在各自声源峰值上乘，干声与混响 / 回声一起缩放）。
  function sfxGain() {
    return (settings.sfxVolume / VOLUME_STEPS) * VOLUME_GAIN;
  }

  function musicGain() {
    return (settings.musicVolume / VOLUME_STEPS) * VOLUME_GAIN;
  }

  // 主增益只负责总开关（静音 0 / 正常 1），不再参与分轨缩放。
  function applyVolume() {
    if (audioMaster) audioMaster.gain.value = muted ? 0 : 1;
  }

  function buzz(ms) {
    if (!settings.haptics) return false;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return false;
    try {
      navigator.vibrate(ms);
      return true;
    } catch (err) {
      return false;
    }
  }

  // 震屏强度抽成纯函数，方便断言“关掉震屏 = 完全没有位移”。
  function shakeOffset() {
    const amp = shake * settings.shake;
    if (amp <= 0) return { x: 0, y: 0 };
    return { x: rand(-amp, amp), y: rand(-amp, amp) };
  }

  // ---------- 输入 ----------
  const keys = { left: false, right: false, up: false, down: false, fire: false };
  let jumpBuffer = 0;
  let manualFire = 0;
  let touchFireHeld = false;
  let firePointerId = null;
  const joy = { active: false, id: null, dx: 0, baseX: 150, baseY: 592, r: 66, knobR: 30 };

  const TOUCH_BUTTON_DEFS = [
    { id: 'jump', x: 1164, y: 610, r: 58, label: '跳', act: () => { jumpBuffer = 0.12; } },
    { id: 'roll', x: 1054, y: 654, r: 46, label: '滚', act: () => roll() },
    { id: 'stance', x: 958, y: 612, r: 42, label: '蹲', act: () => cycleStance() },
    { id: 'switch', x: 958, y: 516, r: 38, label: '枪', act: () => switchWeapon() },
    { id: 'support', x: 1062, y: 516, r: 36, label: '援', act: () => deploySupport() },
    { id: 'fire', x: 1164, y: 494, r: 40, label: '射', act: () => { manualFire = 0.18; } },
  ];
  let touchButtons = [];

  // 右手布局：摇杆在左、动作键在右；左手布局整体镜像。
  function layoutTouch() {
    const mirror = settings.touchLayout === 'left';
    touchButtons = TOUCH_BUTTON_DEFS.map(b => Object.assign({}, b, { x: mirror ? W - b.x : b.x }));
    joy.baseX = mirror ? W - 150 : 150;
  }

  // ---------- 手柄（Gamepad API 轮询） ----------
  const PAD_DEADZONE = 0.28;
  let padMoveX = 0;
  let padMoveY = 0;
  let padFireHeld = false;
  let padPrev = { jump: false, roll: false, switch: false, stance: false, aim: false, support: false, interact: false };

  function padKeyFor(action) {
    const v = settings.padKeys ? settings.padKeys[action] : undefined;
    return typeof v === 'number' ? v : DEFAULT_PAD_KEYS[action];
  }

  function padButtonName(btn) {
    const names = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', '↑', '↓', '←', '→', 'Home'];
    return names[btn] || ('按键 ' + btn);
  }

  // 纯函数：把 Gamepad 快照翻译成游戏动作，脱离浏览器也能断言映射与死区。
  function padSnapshot(pad) {
    if (!pad) return null;
    const axes = pad.axes || [];
    let x = typeof axes[0] === 'number' ? axes[0] : 0;
    let y = typeof axes[1] === 'number' ? axes[1] : 0;
    if (!isFinite(x) || Math.abs(x) < PAD_DEADZONE) x = 0;
    if (!isFinite(y) || Math.abs(y) < PAD_DEADZONE) y = 0;
    const buttons = pad.buttons || [];
    const pressed = i => {
      const b = buttons[i];
      if (!b) return false;
      return b.pressed === true || (typeof b.value === 'number' && b.value > 0.5);
    };
    return {
      x: clamp(x, -1, 1),
      y: clamp(y, -1, 1),
      jump: pressed(padKeyFor('jump')),
      roll: pressed(padKeyFor('roll')),
      fire: pressed(padKeyFor('fire')),
      switch: pressed(padKeyFor('switch')),
      stance: pressed(padKeyFor('stance')),
      aim: pressed(padKeyFor('aim')),
      support: pressed(padKeyFor('support')),
      interact: pressed(padKeyFor('interact')),
    };
  }

  function firstConnectedPad() {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || typeof nav.getGamepads !== 'function') return null;
    let list = null;
    try {
      list = nav.getGamepads() || [];
    } catch (err) {
      return null;
    }
    for (let i = 0; i < list.length; i += 1) {
      if (list[i] && list[i].connected !== false) return list[i];
    }
    return null;
  }

  // 按钮走边沿触发（按住不会连发），摇杆与射击是持续输入。
  function pollGamepad() {
    const snap = padSnapshot(firstConnectedPad());
    if (!snap) {
      padMoveX = 0;
      padMoveY = 0;
      padFireHeld = false;
      padPrev = { jump: false, roll: false, switch: false, stance: false, aim: false, support: false, interact: false };
      return false;
    }
    padMoveX = snap.x;
    padMoveY = snap.y;
    if (state === 'play' && !bossReward) {
      if (snap.jump && !padPrev.jump) jumpBuffer = 0.12;
      if (snap.roll && !padPrev.roll) roll();
      if (snap.switch && !padPrev.switch) switchWeapon();
      if (snap.stance && !padPrev.stance) cycleStance();
      if (snap.aim && !padPrev.aim) cycleAimMode();
      if (snap.support && !padPrev.support) deploySupport();
      if (snap.interact && !padPrev.interact) {
        const ev = nearestEvent();
        if (ev) triggerEvent(ev);
        else openReward();
      }
    }
    padFireHeld = snap.fire;
    padPrev = {
      jump: snap.jump, roll: snap.roll, switch: snap.switch, stance: snap.stance,
      aim: snap.aim, support: snap.support, interact: snap.interact,
    };
    return true;
  }

  // 手柄改键捕获：每帧扫一次按下的按钮，取新按下的第一个按钮完成绑定。
  function pollPadCapture() {
    if (state !== 'keys' || keysTab !== 'gamepad' || !padCapture) return;
    const pad = firstConnectedPad();
    if (!pad) return;
    const btns = pad.buttons || [];
    for (let i = 0; i < btns.length; i += 1) {
      const b = btns[i];
      const down = !!b && (b.pressed === true || (typeof b.value === 'number' && b.value > 0.5));
      if (down && !padCapturePrev[i]) {
        padCapturePrev[i] = true;
        if (assignPadKey(padCapture, i)) padCapture = null;
        return;
      }
      padCapturePrev[i] = down;
    }
  }

  function settingsValue(id) {
    if (id === 'sfxVolume') return settings.sfxVolume + ' / ' + VOLUME_STEPS;
    if (id === 'musicVolume') return settings.musicVolume + ' / ' + VOLUME_STEPS;
    if (id === 'mute') return muted ? '静音' : '开启';
    if (id === 'haptics') return settings.haptics ? '开' : '关';
    if (id === 'shake') return settings.shake === 0 ? '关' : settings.shake === 0.5 ? '半' : '全';
    if (id === 'flash') return settings.flash ? '开' : '关';
    if (id === 'music') return settings.music ? '开' : '关';
    if (id === 'touchLayout') return settings.touchLayout === 'right' ? '右手' : '左手';
    if (id === 'difficulty') return isHardcore() ? '硬核 · 一击倒地 / ' + HARDCORE_LIVES + ' 命' : '普通';
    if (id === 'keys') return '修改';
    return '';
  }

  // ---------- 键位重映射（v0.42） ----------
  function keyFor(action) {
    return (settings.keys && settings.keys[action]) || DEFAULT_KEYS[action];
  }

  function isActionKey(action, code) {
    if (code === keyFor(action)) return true;
    const fallbacks = KEY_FALLBACKS[action];
    return !!fallbacks && fallbacks.indexOf(code) >= 0;
  }

  function keyDisplay(code) {
    if (!code) return '—';
    if (code === 'Space') return '空格';
    if (code === 'ShiftLeft') return '左Shift';
    if (code === 'ShiftRight') return '右Shift';
    if (code === 'ControlLeft') return '左Ctrl';
    if (code === 'ControlRight') return '右Ctrl';
    if (code === 'AltLeft') return '左Alt';
    if (code === 'AltRight') return '右Alt';
    if (code === 'ArrowLeft') return '←';
    if (code === 'ArrowRight') return '→';
    if (code === 'ArrowUp') return '↑';
    if (code === 'ArrowDown') return '↓';
    if (code === 'Backspace') return '退格';
    if (code === 'Tab') return 'Tab';
    if (code === 'CapsLock') return '大写锁定';
    if (code.slice(0, 3) === 'Key') return code.slice(3);
    if (code.slice(0, 5) === 'Digit') return code.slice(5);
    if (code.slice(0, 6) === 'Numpad') return '小键盘' + code.slice(6);
    return code;
  }

  function openKeySettings() {
    keysIndex = 0;
    keyCapture = null;
    padCapture = null;
    keysTab = 'keyboard';
    keyNotice = '';
    state = 'keys';
    sfx('menuConfirm');
    return true;
  }

  function closeKeySettings() {
    if (state !== 'keys') return false;
    keyCapture = null;
    padCapture = null;
    keyNotice = '';
    state = 'settings';
    sfx('menuConfirm');
    return true;
  }

  function keyItemRect(i) {
    return { x: W / 2 - 320, y: 170 + i * 37, w: 640, h: 33 };
  }

  function keyTabRect(tab) {
    return { x: W / 2 - 150 + (tab === 'gamepad' ? 150 : 0), y: 126, w: 140, h: 30 };
  }

  function switchKeysTab(tab) {
    keysTab = tab || (keysTab === 'keyboard' ? 'gamepad' : 'keyboard');
    keysIndex = 0;
    keyCapture = null;
    padCapture = null;
    keyNotice = '';
    sfx('menuMove');
    return keysTab;
  }

  function keyBindItems() {
    return keysTab === 'gamepad' ? PAD_BIND_ITEMS : KEY_BIND_ITEMS;
  }

  function moveKeyIndex(dir) {
    const total = keyBindItems().length + 1;
    keysIndex = (keysIndex + dir + total) % total;
    if (!keyCapture && !padCapture) keyNotice = '';
    sfx('menuMove');
    return keysIndex;
  }

  function activateKeyItem() {
    const items = keyBindItems();
    if (keysIndex >= items.length) return resetKeysToDefault();
    if (keysTab === 'gamepad') {
      padCapture = items[keysIndex].id;
      padCapturePrev = [];
      keyCapture = null;
    } else {
      keyCapture = items[keysIndex].id;
      padCapture = null;
    }
    keyNotice = '';
    sfx('card');
    return true;
  }

  function assignPadKey(actionId, btn) {
    if (!Object.prototype.hasOwnProperty.call(DEFAULT_PAD_KEYS, actionId) || typeof btn !== 'number') return false;
    if (!isFinite(btn) || Math.floor(btn) !== btn || btn < 0 || btn > 17) return false;
    if (PAD_RESERVED_BUTTONS.indexOf(btn) >= 0) {
      keyNotice = '「' + padButtonName(btn) + '」保留给系统 / 菜单操作，请换一个按钮';
      sfx('empty');
      return false;
    }
    if (padKeyFor(actionId) === btn) {
      keyNotice = '';
      return true;
    }
    let swapped = null;
    for (const id of Object.keys(DEFAULT_PAD_KEYS)) {
      if (id !== actionId && padKeyFor(id) === btn) swapped = id;
    }
    const prev = padKeyFor(actionId);
    settings.padKeys[actionId] = btn;
    if (swapped) settings.padKeys[swapped] = prev;
    saveGame();
    sfx('menuConfirm');
    const labelOf = id => (PAD_BIND_ITEMS.find(k => k.id === id) || { label: id }).label;
    keyNotice = labelOf(actionId) + ' → ' + padButtonName(btn)
      + (swapped ? '（与「' + labelOf(swapped) + '」互换）' : '');
    return true;
  }

  function assignKey(actionId, code) {
    if (!DEFAULT_KEYS[actionId] || !code) return false;
    if (RESERVED_KEYS.indexOf(code) >= 0) {
      keyNotice = '「' + keyDisplay(code) + '」保留给系统 / 菜单操作，请换一个按键';
      sfx('empty');
      return false;
    }
    if (keyFor(actionId) === code) {
      keyNotice = '';
      return true;
    }
    let swapped = null;
    for (const id of Object.keys(DEFAULT_KEYS)) {
      if (id !== actionId && keyFor(id) === code) swapped = id;
    }
    const prev = keyFor(actionId);
    settings.keys[actionId] = code;
    if (swapped) settings.keys[swapped] = prev;
    saveGame();
    sfx('menuConfirm');
    const labelOf = id => (KEY_BIND_ITEMS.find(k => k.id === id) || { label: id }).label;
    keyNotice = labelOf(actionId) + ' → ' + keyDisplay(code)
      + (swapped ? '（与「' + labelOf(swapped) + '」互换）' : '');
    return true;
  }

  function resetKeysToDefault() {
    if (keysTab === 'gamepad') {
      settings.padKeys = Object.assign({}, DEFAULT_PAD_KEYS);
      keyNotice = '已恢复默认手柄键位';
    } else {
      settings.keys = Object.assign({}, DEFAULT_KEYS);
      keyNotice = '已恢复默认键位';
    }
    keyCapture = null;
    padCapture = null;
    saveGame();
    sfx('menuConfirm');
    return true;
  }

  // ---------- 剧情简报 ----------
  // 每关开场的无线电简报，只做非阻塞的短暂叠层，不打断操作。
  const STORY = [
    {
      title: '第一关 · 苔原回收站',
      speaker: '搜救员 · 行动记录',
      portrait: 'hero',
      lines: ['白塔三年前封锁了这片禁区。', '救援队的最后一次信号出现在回收站。', '先找到回声接收机，再往里走。'],
    },
    {
      title: '第二关 · 积水运输线',
      speaker: '白塔联络员',
      portrait: 'operator',
      lines: ['运输线的中继站还在发射求救信号。', '记录显示白塔在事故后继续运送培养舱。', '把频率调到中继站，听听那边剩下什么。'],
    },
    {
      title: '第三关 · 无声研究所',
      speaker: '白塔联络员',
      portrait: 'operator',
      lines: ['研究所的样本编号和你队伍的一致。', '有人在用救援队的生物样本培养实验体。', '收容舱里那个多臂的东西，胸牌还在。'],
    },
    {
      title: '第四关 · 白塔中枢',
      speaker: '白塔代表',
      portrait: 'company',
      lines: ['中枢确认信号是诱饵。', '白塔要的不是幸存者，是能控制生态网络的接口。', '门神守着控制室，把它拆掉。'],
    },
    {
      title: '第五关 · 下沉穹顶',
      speaker: '旧领队记录',
      portrait: 'captain',
      lines: ['穹顶下面是孵化场。', '你听见领队的声音在读三年前的通讯记录。', '那不是他，那是网络在复制记忆。'],
    },
    {
      title: '第六关 · 最后的救援',
      speaker: '旧领队记录',
      portrait: 'captain',
      lines: ['信号塔在发射领队的通讯口吻，一遍又一遍。', '「先救人，再完成任务。」', '去塔顶关掉循环。'],
    },
  ];

  // 回声档案（v0.37）：每关检查点附近藏一份旧世界记录，收录后进存档，标题页按 T 查看。
  const ARCHIVE_LOGS = [
    { id: 'log-1', level: 0, title: '回收站值班记录', text: '最后一班岗是 9 月 17 日。队长说先撤伤员，他留下来关反应堆。' },
    { id: 'log-2', level: 1, title: '运输线调度单', text: '培养舱编号 07–12 被改道送往研究所，收货方签的是「白塔生态部」。' },
    { id: 'log-3', level: 2, title: '研究员便签', text: '样本会记住接触过的人。多臂实验体胸牌上的名字，是三年前失踪的副队。' },
    { id: 'log-4', level: 3, title: '门神执勤日志', text: '门神只听白塔代表的口令。它们不是守卫，是看门人——怕里面的人出来。' },
    { id: 'log-5', level: 4, title: '领队录音片段', text: '「小陆，如果你听到这个……别来救我。记住，先救人，再完成任务。」' },
    { id: 'log-6', level: 5, title: '塔顶值班表', text: '最后一行写着：值班人 白塔代表；备注 循环维持中。' },
  ];

  // 特殊奖励事件（v0.39）：每关一处，默认在本关最后一个检查点左侧 120 px，
  // 个别关卡用 offset 微调，避开补给拾取点与 Boss 战场入口。
  //   pod 感染救援舱：回血 + 护盾，但会唤醒 2 只迅猎体；
  //   crate 公司军需箱：免费开一次额外的改件三选一；
  //   signal 隐藏救援信号：回应后回满生命、护盾 +1，并把当前武器升 1 级（不超过 MK III）。
  const EVENT_DEFS = [
    { id: 'ev-1', level: 0, type: 'pod', offset: -70 },
    { id: 'ev-2', level: 1, type: 'crate', offset: -45 },
    { id: 'ev-3', level: 2, type: 'signal' },
    { id: 'ev-4', level: 3, type: 'pod' },
    { id: 'ev-5', level: 4, type: 'crate' },
    { id: 'ev-6', level: 5, type: 'signal', offset: -260 },
  ];
  const EVENT_LABEL = {
    pod: { char: '舱', color: '#7dd3ff', hint: '开启感染救援舱' },
    crate: { char: '箱', color: '#ffb066', hint: '打开公司军需箱' },
    signal: { char: '讯', color: '#a9eee3', hint: '回应救援信号' },
  };

  let briefingT = 0;
  let briefingIndex = 0;

  function showBriefing(index) {
    briefingIndex = clamp(index, 0, STORY.length - 1);
    briefingT = 3.8;
  }

  // ---------- 程序化背景音乐 ----------
  // 分四层：平静 / 战斗 / Boss 一阶段 / Boss 二三阶段，只靠叠加与提速改变紧张度。
  const MUSIC_SCALE = [98, 110, 130.81, 146.83, 164.81, 196];
  const MUSIC_BOSS = [110, 130.81, 155.56, 174.61, 207.65];
  let musicT = 0;
  let musicStep = 0;
  let musicLayer = 0;

  // 0 平静 / 1 推进 / 2 Boss 一阶段 / 3 Boss 二阶段之后
  function musicMood() {
    if (state !== 'play') return 0;
    if (bossArena.active && !bossArena.cleared) {
      return boss && boss.phase >= 2 ? 3 : 2;
    }
    return 1;
  }

  function musicUpdate(dt) {
    if (!settings.music || muted || !audioCtx || settings.musicVolume <= 0) return false;
    if (state === 'pause' || state === 'settings') return false;
    const mood = musicMood();
    // 换层时立刻重排下一拍，鼓点不会拖在半空
    if (mood !== musicLayer) {
      musicLayer = mood;
      musicT = 0;
    }
    musicT -= dt;
    if (musicT > 0) return false;
    musicT = [0.7, 0.62, 0.4, 0.31][musicLayer];
    const bossMood = musicLayer >= 2;
    const scale = bossMood ? MUSIC_BOSS : MUSIC_SCALE;
    // 每关有自己的起始音级：六关共用一套素材，但听起来是不同段落
    const offset = (levelIndex * 2) % scale.length;
    const root = scale[(musicStep + offset) % scale.length];
    // 底层：低音持续
    tone(root, 0.62, { type: 'sine', gain: 0.05, wet: 0.35, music: true });
    // 中层：八度跳进，进了战斗才出现
    if (musicLayer >= 1) tone(root * 2, 0.26, { type: 'triangle', gain: 0.022, wet: 0.45, music: true });
    // 和声：每四拍换一次五度；Boss 战再叠一层高八度五度
    if (musicStep % 4 === 3) {
      tone(root * 1.5, 0.7, { type: 'sine', gain: 0.02, wet: 0.5, music: true });
      if (bossMood) tone(root * 2.5, 0.5, { type: 'triangle', gain: 0.016, wet: 0.55, music: true });
    }
    // 二阶段之后补一层高频脉冲，把紧张度再抬一档
    if (musicLayer >= 3 && musicStep % 2 === 0) {
      tone(root * 4, 0.12, { type: 'square', gain: 0.012, wet: 0.3, music: true });
    }
    musicStep += 1;
    return true;
  }

  function isHardcore() {
    return settings.difficulty === 'hardcore';
  }

  function cycleDifficulty() {
    settings.difficulty = isHardcore() ? 'normal' : 'hardcore';
    saveGame();
    showToast(isHardcore() ? '难度：硬核 · 一击倒地，共 ' + HARDCORE_LIVES + ' 命' : '难度：普通');
    return settings.difficulty;
  }

  function movePause(dir) {
    pauseIndex = (pauseIndex + dir + PAUSE_ITEMS.length) % PAUSE_ITEMS.length;
    sfx('menuMove');
    return pauseIndex;
  }

  function moveSettings(dir) {
    settingsIndex = (settingsIndex + dir + SETTINGS_ITEMS.length) % SETTINGS_ITEMS.length;
    sfx('menuMove');
    return settingsIndex;
  }

  function openPause() {
    if (state !== 'play') return false;
    pauseIndex = 0;
    state = 'pause';
    sfx('menuConfirm');
    return true;
  }

  function activatePause() {
    const item = PAUSE_ITEMS[pauseIndex];
    if (!item) return false;
    if (item.id !== 'settings') sfx('menuConfirm');
    if (item.id === 'resume') {
      state = 'play';
    } else if (item.id === 'settings') {
      openSettings('pause');
    } else if (item.id === 'restart') {
      resetGame();
    } else if (item.id === 'title') {
      // 回标题前把“最近的检查点”存成续关快照
      saveRunOnExit();
      resetGame();
      state = 'title';
    }
    return true;
  }

  function openSettings(from) {
    settingsReturn = from;
    settingsIndex = 0;
    state = 'settings';
    sfx('menuConfirm');
    return true;
  }

  function adjustSetting(dir) {
    const item = SETTINGS_ITEMS[settingsIndex];
    if (!item) return false;
    if (item.id === 'sfxVolume') {
      settings.sfxVolume = clamp(settings.sfxVolume + dir, 0, VOLUME_STEPS);
      applyVolume();
    } else if (item.id === 'musicVolume') {
      settings.musicVolume = clamp(settings.musicVolume + dir, 0, VOLUME_STEPS);
      if (settings.musicVolume > 0) musicT = 0;
    } else if (item.id === 'mute') {
      toggleMute();
    } else if (item.id === 'haptics') {
      settings.haptics = !settings.haptics;
      if (settings.haptics) buzz(18);
    } else if (item.id === 'shake') {
      const at = SHAKE_LEVELS.indexOf(settings.shake);
      settings.shake = SHAKE_LEVELS[(at + dir + SHAKE_LEVELS.length) % SHAKE_LEVELS.length];
    } else if (item.id === 'flash') {
      settings.flash = !settings.flash;
    } else if (item.id === 'music') {
      settings.music = !settings.music;
      if (settings.music) {
        musicT = 0;
        musicStep = 0;
      }
    } else if (item.id === 'touchLayout') {
      settings.touchLayout = settings.touchLayout === 'right' ? 'left' : 'right';
      layoutTouch();
    } else if (item.id === 'difficulty') {
      cycleDifficulty();
    } else if (item.id === 'keys') {
      return openKeySettings();
    }
    saveGame();
    return true;
  }

  function activateSettings() {
    const item = SETTINGS_ITEMS[settingsIndex];
    if (!item) return false;
    sfx('menuConfirm');
    if (item.id === 'back') {
      state = settingsReturn === 'pause' ? 'pause' : 'title';
      return true;
    }
    if (item.id === 'keys') return openKeySettings();
    return adjustSetting(1);
  }

  function pauseItemRect(i) {
    return { x: W / 2 - 180, y: 226 + i * 62, w: 360, h: 48 };
  }

  function settingsItemRect(i) {
    return { x: W / 2 - 300, y: 168 + i * 40, w: 600, h: 36 };
  }

  // 平台实例化：移动平台保留基准点，避免运行时位置污染关卡数据。
  function makePlatforms(level) {
    return (level.platforms || []).map(p => Object.assign({
      baseX: p.x,
      baseY: p.y,
      t: p.move ? p.move.phase * Math.PI * 2 : 0,
      dx: 0,
      dy: 0,
    }, p));
  }

  function updatePlatforms(dt) {
    for (const pl of platforms) {
      if (!pl.move) continue;
      const m = pl.move;
      const span = Math.max(1, m.range);
      pl.t += dt * (m.speed / span);
      const off = Math.sin(pl.t) * m.range;
      const nx = m.axis === 'x' ? pl.baseX + off : pl.baseX;
      const ny = m.axis === 'y' ? pl.baseY + off : pl.baseY;
      pl.dx = nx - pl.x;
      pl.dy = ny - pl.y;
      pl.x = nx;
      pl.y = ny;
    }
  }

  // 水位按正弦在 baseY 与 baseY - rise 之间升降，只有涨潮时会没过脚面。
  function waterYAt() {
    const w = currentLevel().water;
    if (!w) return Infinity;
    const cycle = (Math.sin((elapsed / w.period) * Math.PI * 2 - Math.PI / 2) + 1) / 2;
    return w.baseY - w.rise * cycle;
  }

  function inWater() {
    const w = currentLevel().water;
    if (!w) return false;
    return player.x > w.x1 && player.x < w.x2 && player.y > waterYAt();
  }

  // 激光栅栏三态：on 伤害、warn 即将开启、off 安全。
  function laserPhase(l, t = elapsed) {
    const period = l.period > 0 ? l.period : 1;
    const at = ((t + (l.phase || 0) * period) % period + period) % period;
    const onFrac = clamp(l.onTime / period, 0, 1);
    if (at < onFrac) return 'on';
    if (at > period - Math.min(0.4, period * 0.2)) return 'warn';
    return 'off';
  }

  // preserveBuild：过关切关时沿用已有改件、遗物、武器解锁与 MK 等级，
  // 只重置关卡相关的实体与玩家位置。标题开局 / R 重开 / 落地结算都走全新 Build。
  function resetGame(options = {}) {
    const keep = options.preserveBuild ? build : null;
    const keepWeapon = options.preserveBuild ? weapon : null;
    const level = currentLevel();
    // 启动时的占位重置不加载关卡素材，等真正开局 / 切关再按需拉取
    if (!options.deferArt) ensureLevelArt(levelIndex);
    blocks = level.blocks;
    platforms = makePlatforms(level);
    player = {
      x: level.spawn.x, y: level.spawn.y, vx: 0, vy: 0, w: PLAYER.w, h: PLAYER.hStand,
      stance: 'stand', facing: 1, onGround: false, coyote: 0,
      hp: 5, maxHp: 5, invuln: 0, fireCd: 0, rollTime: 0, rollCd: 0,
      rollDir: 1, stanceCd: 0, preStance: 'stand', muzzle: 0, firePose: 0, hurtT: 0,
      surplus: 0, guardWindow: 0, guardCd: 0, moveAngle: 0, rollAngle: 0, shield: 0,
      echoReady: false, echoCd: 0, qdLeft: 0, qdBonus: 0, supportCd: 0,
    };
    enemies = makeEnemies();
    bullets = [];
    particles = [];
    pickups = level.pickups.map(p => Object.assign({ taken: false }, p));
    // 本关档案收集点：放在第一个检查点旁，已收录的不再出现
    logs = ARCHIVE_LOGS.filter(l => l.level === levelIndex).map(l => {
      const cp = level.checkpoints[0] || { x: 300, y: GROUND_Y };
      const cy = cp.y === undefined ? GROUND_Y : cp.y;
      return {
        id: l.id, title: l.title, text: l.text,
        x: cp.x - 40, y: cy,
        taken: save.logs.indexOf(l.id) >= 0,
      };
    });
    // 本关特殊奖励事件：默认放在最后一个检查点左侧 120 px（EVENT_DEFS.offset 可覆盖）
    events = EVENT_DEFS.filter(ev => ev.level === levelIndex).map(ev => {
      const cps = level.checkpoints || [];
      const cp = cps[cps.length - 1] || cps[0] || { x: 420, y: GROUND_Y };
      const cy = cp.y === undefined ? GROUND_Y : cp.y;
      const dx = ev.offset === undefined ? -120 : ev.offset;
      return { id: ev.id, type: ev.type, x: cp.x + dx, y: cy, opened: false };
    });
    beacon = null;
    corpses = [];
    bossDeath = null;
    dropPity = 0;
    checkpoints = level.checkpoints.map(c => ({
      x: c.x, y: c.y === undefined ? GROUND_Y : c.y, active: false,
    }));
    spores = (level.spores || []).map(s => ({ x: s.x, y: s.y, hp: s.hp, maxHp: s.hp, dead: false, flash: 0 }));
    bossArena = {
      active: false,
      cleared: false,
      cameraX: level.arena.cameraX,
      left: level.arena.left,
      right: level.arena.right,
      top: level.arena.top === undefined ? 0 : level.arena.top,
      bottom: level.arena.bottom === undefined ? H : level.arena.bottom,
      cx: level.arena.cx === undefined ? (level.arena.left + level.arena.right) / 2 : level.arena.cx,
      cy: level.arena.cy === undefined ? GROUND_Y : level.arena.cy,
    };
    boss = null;
    beams = [];
    hazards = [];
    build = keep || makeBuild();
    rewardNode = level.reward ? { x: level.reward.x, y: level.reward.y, opened: false } : null;
    rewardPanel = null;
    overloadTarget = null;
    overloadHits = 0;
    blankTagUsed = false;
    winTimer = 0;
    bossReward = null;
    bossRewardIndex = 0;
    deaths = 0;
    hintsShown = {};
    camera.x = 0;
    camera.y = 0;
    shake = 0;
    platformShake = 0;
    deadTimer = 0;
    weapon = keepWeapon && build.ownedWeapons.includes(keepWeapon) ? keepWeapon : 'rifle';
    ammo = WEAPONS.shotgun.startAmmo;
    railAmmo = build.ownedWeapons.includes('rail') ? WEAPONS.rail.startAmmo : 0;
    grenadeAmmo = build.ownedWeapons.includes('grenade') ? WEAPONS.grenade.startAmmo : 0;
    aimTarget = null;
    elapsed = 0;
    runFarthest = 0;
    lives = HARDCORE_LIVES;
    waterTick = 0;
    toastT = 0;
    // 遗物扣掉的最大生命要在新一关重新结算一次。
    if (build.relic === 'symbioticFilter') {
      player.maxHp = Math.max(1, player.maxHp - 1);
      player.hp = player.maxHp;
    }
    state = 'play';
    applyStance('stand');
    cinema = null;
    if (!options.quiet) {
      showBriefing(levelIndex);
      // 开场镜头：黑边合上再打开，关卡名与推进目标从左侧滑入。
      startCinema('level', 2.3, { name: currentLevel().name, sub: currentLevel().hint });
    }
  }

  function makeEnemies() {
    return currentLevel().enemies.map(def => Object.assign({ flash: 0, dead: false }, def));
  }

  // 按关按需加载：当前关背景 + 敌人（首次）+ 当前关 Boss 素材；顺便预取下一关背景。
  function ensureLevelArt(idx) {
    const lv = LEVELS[idx];
    if (!lv) return;
    ensureSceneArt(lv.id);
    ensureEnemyArt();
    if (lv.bossKind) ensureBossArt(lv.bossKind);
    const next = LEVELS[idx + 1];
    if (next) ensureSceneArt(next.id);
  }

  // 切关与推进：关卡数据、出生点、战场都跟着 levelIndex 走；Build 跨关保留。
  function loadLevel(index) {
    levelIndex = clamp(Math.round(index), 0, LEVELS.length - 1);
    resetGame({ preserveBuild: true });
    showToast('关卡 ' + (levelIndex + 1) + ' · ' + currentLevel().name);
    return levelIndex;
  }

  function advanceLevel() {
    if (levelIndex >= LEVELS.length - 1) {
      resetGame();
      state = 'title';
      return false;
    }
    loadLevel(levelIndex + 1);
    return true;
  }

  // ---------- 首关 Boss ----------
  function aliveMinions() {
    return enemies.filter(e => e.minion && !e.dead).length;
  }

  function makeMinion(x) {
    return {
      type: 'walker', minion: true, x, y: GROUND_Y, w: 70, h: 50,
      hp: 3, maxHp: 3, flash: 0, dead: false,
    };
  }

  function spawnBoss() {
    const kind = currentLevel().bossKind || 'resonator';
    const base = {
      type: 'boss', bossKind: kind, x: bossArena.right - 130, y: GROUND_Y,
      flash: 0, dead: false, phase: 1, action: 'idle',
      patternIndex: 0, bob: 0, intro: 2.0, stagger: 0, vulnerable: 0,
    };
    if (kind === 'ironchew') {
      // 铁啮：矮而宽，站在地面，靠钻头突进与落石施压。
      boss = Object.assign(base, {
        w: 190, h: 150, hp: 90, maxHp: 90, actionT: 1.8,
        chargeDir: -1, charging: 0,
      });
    } else if (kind === 'multiarm') {
      // 多臂实验体：两条可破坏手臂是天然护甲，拆完才吃满核心伤害。
      boss = Object.assign(base, {
        w: 170, h: 210, hp: 100, maxHp: 100, actionT: 1.9,
        arms: [
          { hp: 14, maxHp: 14, dead: false, side: -1 },
          { hp: 14, maxHp: 14, dead: false, side: 1 },
        ],
      });
    } else if (kind === 'gatekeeper') {
      // 门神：两台护卫机轮流收起护盾，只有暴露的一侧吃满伤害。
      boss = Object.assign(base, {
        w: 220, h: 250, hp: 110, maxHp: 110, actionT: 1.7,
        exposedSide: -1, chargeDir: -1, charging: 0,
      });
    } else if (kind === 'hatchery') {
      // 环形孵化心：固定在穹顶中心，靠环形弹幕与增援压缩走位。
      boss = Object.assign(base, {
        x: bossArena.cx, y: bossArena.cy + 120, w: 240, h: 240,
        hp: 120, maxHp: 120, actionT: 1.6,
      });
    } else if (kind === 'echoLeader') {
      // 回声领队：三段血线三套招式，最终战。
      boss = Object.assign(base, {
        w: 180, h: 240, hp: 160, maxHp: 160, actionT: 1.6,
        chargeDir: -1, charging: 0,
      });
    } else {
      boss = Object.assign(base, {
        w: 170, h: 230, hp: 100, maxHp: 100, actionT: 1.4,
      });
    }
    enemies.push(boss);
    // 本场 Boss 战重新计伤，用于「无伤击破」成就
    bossFightHits = 0;
    // 登场演出：咆哮 + 闪白 + 震屏 + 黑边字幕；Boss 的 intro 计时同时负责不开火。
    sfx('bossRoar');
    screenFlash = Math.max(screenFlash, 0.5);
    shake = Math.max(shake, 14);
    startCinema('boss', boss.intro || 1.8, {
      name: currentLevel().bossName || '大型感染体',
      sub: '检测到大型感染信号 · 相位封锁',
    });
  }

  // ---------- 演出 ----------
  // 一个很轻的演出层：黑边开合、宣传语字幕、Boss 登场推镜。
  // 只改渲染，不动相机逻辑坐标，所以判定与回归测试都不受影响。
  function startCinema(kind, seconds, extra) {
    cinema = Object.assign({ kind, t: seconds, max: seconds }, extra || {});
    return cinema;
  }

  function updateCinema(dt) {
    letterbox = lerp(letterbox, cinema ? 1 : 0, Math.min(1, dt * 7));
    if (!cinema) return;
    cinema.t -= dt;
    if (cinema.t <= 0) cinema = null;
  }

  // 登场推镜：推近 5% 再回落，结束前完全归位。
  function cinemaZoom() {
    if (!cinema || cinema.kind !== 'boss') return 1;
    const k = 1 - cinema.t / cinema.max;
    return 1 + Math.sin(clamp(k, 0, 1) * Math.PI) * 0.05;
  }

  function bossCoreY(e) {
    // 铁啮的弱点跟着立绘挪到车体中段，多臂的核心对准立绘胸口孔，领队对准胸口核心，避免光晕浮在体外
    return e.y - (e.bossKind === 'ironchew' ? 72 : e.bossKind === 'multiarm' ? 91 : e.bossKind === 'echoLeader' ? 180 : 130);
  }

  // 多臂实验体的两条手臂各有独立判定盒，站在机体的左右前方。
  function armBox(e, arm) {
    return {
      x: arm.side < 0 ? e.x - 132 : e.x + 72,
      y: e.y - 176,
      w: 60,
      h: 132,
    };
  }

  function armsAlive(e) {
    return !!(e.arms && e.arms.some(a => !a.dead));
  }

  // 钻头是独立的低位判定盒：跳起来能完全越过，站立 / 蹲伏都会被撞到。
  function drillBox(e) {
    const dir = e.chargeDir || -1;
    const w = 84;
    const x = dir > 0 ? e.x + e.w / 2 - 10 : e.x - e.w / 2 - w + 10;
    return { x, y: e.y - 104, w, h: 94 };
  }

  function startBossAttack(e) {
    if (e.bossKind === 'ironchew') {
      startIronchewAttack(e);
      return;
    }
    if (e.bossKind === 'multiarm') {
      startMultiarmAttack(e);
      return;
    }
    if (e.bossKind === 'gatekeeper') {
      startGatekeeperAttack(e);
      return;
    }
    if (e.bossKind === 'hatchery') {
      startHatcheryAttack(e);
      return;
    }
    if (e.bossKind === 'echoLeader') {
      startEchoLeaderAttack(e);
      return;
    }
    const patterns = e.phase === 1
      ? ['low', 'high', 'volley']
      : ['low', 'quakeRain', 'sweep', 'high', 'pod', 'volley', 'stomp', 'volley'];
    e.attack = patterns[e.patternIndex % patterns.length];
    e.patternIndex += 1;

    // 场上小怪已到上限时，荚囊改为酸液齐射，避免空放。
    if (e.attack === 'pod' && aliveMinions() >= MINION_CAP) e.attack = 'volley';

    e.action = 'tele';
    e.actionT = e.attack === 'quakeRain' ? 1.05
      : e.attack === 'sweep' ? 1.1
        : e.attack === 'stomp' ? 1.0
          : e.attack === 'pod' ? 0.8
            : (e.phase === 2 ? 0.72 : 0.9);

    // 预警音：三种招式必须能在闭眼时分辨。
    if (e.attack === 'low') sfx('warnLow');
    else if (e.attack === 'high') sfx('warnHigh');
    else if (e.attack === 'sweep') sfx('warnSweep');
    else if (e.attack === 'quakeRain') sfx('warnAcid');

    if (e.attack === 'quakeRain') {
      const center = clamp(player.x, bossArena.left + 190, bossArena.right - 190);
      e.rainTargets = [center - 180, center, center + 180];
    }

    if (e.attack === 'pod') {
      const center = clamp(player.x, bossArena.left + 110, bossArena.right - 110);
      e.podXs = [center - 90, center + 90];
    }

    if (e.attack === 'stomp') {
      e.stompX = clamp(player.x, bossArena.left + 90, e.x - 140);
    }
  }

  function spawnSweepBeam(e, kind) {
    const beamY = kind === 'low' ? 620 : 575;
    beams.push({
      x1: e.x - 620, x2: e.x + 40, y: beamY,
      life: 0.3, max: 0.3, hit: false,
      color: kind === 'low' ? '#ff7a5c' : '#ffb15c',
    });
    burst(e.x - 80, beamY, '#ff9a6a', 8, 140);
  }

  function executeBossAttack(e) {
    if (e.attack === 'low' || e.attack === 'high') {
      const beamY = e.attack === 'low' ? 620 : 575;
      beams.push({
        x1: e.x - 620, x2: e.x + 40, y: beamY,
        life: 0.4, max: 0.4, hit: false,
        color: e.attack === 'low' ? '#ff7a5c' : '#ffb15c',
      });
      burst(e.x - 80, beamY, '#ff9a6a', 8, 140);
      shake = Math.max(shake, 5);
      return;
    }

    if (e.attack === 'quakeRain') {
      for (const targetX of e.rainTargets) {
        hazards.push({ kind: 'acidMark', x: targetX, life: 0.98, max: 0.98 });
        bullets.push({
          x: targetX, y: 150,
          vx: 0, vy: 60,
          r: 11, life: 2.5, friendly: false, damage: 1, grav: 900,
          color: '#b7e34a', acid: true,
        });
      }
      hazards.push({
        kind: 'wave', x: e.x - 96, speed: 460,
        life: 1.55, max: 1.55, hit: false,
      });
      burst(e.x - 80, GROUND_Y - 12, '#ff9a6a', 16, 210);
      shake = Math.max(shake, 8);
      return;
    }

    if (e.attack === 'sweep') {
      spawnSweepBeam(e, 'low');
      e.pendingSweep = { t: 0.45 };
      shake = Math.max(shake, 5);
      return;
    }

    if (e.attack === 'pod') {
      let spawned = 0;
      for (const px of e.podXs) {
        if (aliveMinions() >= MINION_CAP) break;
        enemies.push(makeMinion(px));
        spawned += 1;
        burst(px, GROUND_Y - 24, '#b7e34a', 12, 170);
      }
      sfx('pod');
      shake = Math.max(shake, spawned > 0 ? 6 : 3);
      return;
    }

    if (e.attack === 'stomp') {
      const rect = { x: e.stompX - 90, y: GROUND_Y - 60, w: 180, h: 60 };
      if (overlapBox(rect, pbox())) hurtPlayer(2);
      hazards.push({ kind: 'stompCrack', x: e.stompX, life: 0.35, max: 0.35 });
      platformShake = 0.35;
      sfx('stomp');
      burst(e.stompX, GROUND_Y - 8, '#ff9a6a', 20, 230);
      shake = Math.max(shake, 12);
      return;
    }

    const count = e.phase === 2 ? 4 : 3;
    const mid = (count - 1) / 2;
    for (let i = 0; i < count; i += 1) {
      const spread = (i - mid) * 62;
      const vx = clamp((player.x - e.x) / 1.25, -240, 240) + spread;
      bullets.push({
        x: e.x, y: e.y - 130,
        vx, vy: -380 - Math.abs(i - mid) * 16,
        r: 10, life: 4, friendly: false, damage: 1, grav: 900,
        color: '#b7e34a', acid: true,
      });
    }
    burst(e.x, e.y - 130, '#b7e34a', 8, 160);
  }

  function bossUpdate(e, dt) {
    if (e.dead) return;
    e.flash = Math.max(0, e.flash - dt);
    e.bob += dt;

    if (e.intro > 0) {
      e.intro -= dt;
      return;
    }

    if (e.stagger > 0) {
      e.stagger -= dt;
      return;
    }

    e.vulnerable = Math.max(0, e.vulnerable - dt);

    if (e.phase === 1 && e.hp <= e.maxHp * 0.5 && e.bossKind !== 'echoLeader') {
      e.phase = 2;
      e.stagger = 1.5;
      e.vulnerable = 1.5;
      e.action = 'idle';
      e.actionT = 0.9;
      e.charging = 0;
      showToast(e.bossKind === 'ironchew' ? '钻头过热 · 反击窗口' : '核心暴露 · 反击窗口');
      sfx('phase');
      burst(e.x, bossCoreY(e), e.bossKind === 'ironchew' ? '#ffb15c' : '#57d0c3', 26, 280);
      shake = Math.max(shake, 9);
    }

    if (e.bossKind === 'ironchew') {
      ironchewUpdate(e, dt);
      return;
    }

    if (e.bossKind === 'multiarm') {
      multiarmUpdate(e, dt);
      return;
    }

    if (e.bossKind === 'gatekeeper') {
      gatekeeperUpdate(e, dt);
      return;
    }

    if (e.bossKind === 'hatchery') {
      hatcheryUpdate(e, dt);
      return;
    }

    if (e.bossKind === 'echoLeader') {
      echoLeaderUpdate(e, dt);
      return;
    }

    // 两段扫描：第一段结束后补第二段高位光束。
    if (e.pendingSweep) {
      e.pendingSweep.t -= dt;
      if (e.pendingSweep.t <= 0) {
        spawnSweepBeam(e, 'high');
        e.pendingSweep = null;
      }
    }

    if (overlapBox(ebox(e), pbox())) hurtPlayer(1);

    if (e.action === 'tele' || e.action === 'recover') {
      e.actionT -= dt;
      if (e.actionT > 0) return;
      if (e.action === 'tele') {
        executeBossAttack(e);
        e.action = 'recover';
        e.actionT = e.phase === 2 ? 0.55 : 0.75;
        e.vulnerable = 1.4;
        sfx('overheat');
      } else {
        e.action = 'idle';
        e.actionT = e.phase === 2 ? 0.85 : 1.0;
      }
      return;
    }

    e.actionT -= dt;
    if (e.actionT <= 0) startBossAttack(e);
  }

  // ---------- 第二关 Boss：隧道掘进机「铁啮」 ----------
  function startIronchewAttack(e) {
    const patterns = e.phase === 1
      ? ['drill', 'rockfall']
      : ['drill', 'rockfall', 'drill', 'rockfall'];
    e.attack = patterns[e.patternIndex % patterns.length];
    e.patternIndex += 1;

    e.action = 'tele';
    e.actionT = e.attack === 'drill' ? (e.phase === 2 ? 0.7 : 0.95) : (e.phase === 2 ? 0.7 : 0.85);

    if (e.attack === 'drill') {
      // 预警时就锁定方向，玩家可以往反方向跑、翻滚或跳过钻头。
      e.chargeDir = sign(player.x - e.x) || -1;
      sfx('warnDrill');
    } else {
      const count = e.phase === 2 ? 5 : 3;
      const center = clamp(player.x, bossArena.left + 90, bossArena.right - 90);
      e.rockXs = [];
      for (let i = 0; i < count; i += 1) {
        const off = count === 3 ? (i - 1) * 150 : (i - 2) * 78;
        e.rockXs.push(clamp(center + off, bossArena.left + 60, bossArena.right - 60));
      }
      sfx('warnRock');
    }
  }

  function spawnRockfall(e) {
    for (const x of e.rockXs) {
      hazards.push({ kind: 'rock', x, y: -40, vy: 0, life: 3, max: 3, hit: false });
    }
    sfx('rockFall');
    shake = Math.max(shake, 6);
  }

  function endIronchewCharge(e, reason) {
    e.charging = 0;
    e.action = 'recover';
    e.actionT = e.phase === 2 ? 0.45 : 0.65;
    e.vulnerable = 1.5;
    platformShake = 0.3;
    sfx('stomp');
    burst(e.x + e.chargeDir * 90, GROUND_Y - 12, '#ffb15c', 16, 200);
    shake = Math.max(shake, 10);
    if (reason === 'wall') showToast('钻头卡入边界 · 反击窗口');
  }

  function ironchewUpdate(e, dt) {
    if (e.charging > 0) {
      e.charging -= dt;
      e.x += e.chargeDir * (e.phase === 2 ? 620 : 470) * dt;

      const minX = bossArena.left + 110;
      const maxX = bossArena.right - 110;
      if (e.x <= minX || e.x >= maxX) {
        e.x = clamp(e.x, minX, maxX);
        endIronchewCharge(e, 'wall');
        return;
      }
      if (overlapBox(drillBox(e), pbox())) {
        hurtPlayer(2);
        endIronchewCharge(e, 'hit');
        return;
      }
      if (e.charging <= 0) endIronchewCharge(e, 'timeout');
      return;
    }

    if (overlapBox(ebox(e), pbox())) hurtPlayer(1);

    if (e.action === 'tele' || e.action === 'recover') {
      e.actionT -= dt;
      if (e.actionT > 0) return;
      if (e.action === 'tele') {
        if (e.attack === 'drill') {
          e.charging = e.phase === 2 ? 0.85 : 1.0;
          sfx('drill');
          shake = Math.max(shake, 6);
        } else {
          spawnRockfall(e);
          e.action = 'recover';
          e.actionT = e.phase === 2 ? 0.5 : 0.7;
          e.vulnerable = 1.4;
        }
      } else {
        e.action = 'idle';
        e.actionT = e.phase === 2 ? 0.75 : 0.95;
      }
      return;
    }

    e.actionT -= dt;
    if (e.actionT <= 0) startBossAttack(e);
  }

  // ---------- 第三关 Boss：多臂实验体 ----------
  function startMultiarmAttack(e) {
    const patterns = e.phase === 1
      ? ['sweepLow', 'slam']
      : ['sweepLow', 'slam', 'sweepHigh'];
    e.attack = patterns[e.patternIndex % patterns.length];
    e.patternIndex += 1;

    e.action = 'tele';
    const quick = e.phase === 2 ? 0.62 : 0.9;
    e.actionT = e.attack === 'slam' ? quick : quick + 0.05;

    if (e.attack === 'slam') {
      e.slamX = clamp(player.x, bossArena.left + 90, bossArena.right - 90);
      sfx('warnDrill');
    } else {
      sfx(e.attack === 'sweepLow' ? 'warnLow' : 'warnHigh');
    }
  }

  function multiarmUpdate(e, dt) {
    if (overlapBox(ebox(e), pbox())) hurtPlayer(1);

    if (e.action === 'tele' || e.action === 'recover') {
      e.actionT -= dt;
      if (e.actionT > 0) return;
      if (e.action === 'tele') {
        if (e.attack === 'sweepLow' || e.attack === 'sweepHigh') {
          // 低位横扫要跳，高位横扫要蹲 / 卧。
          hazards.push({
            kind: 'armSweep',
            x1: e.x - 520, x2: e.x + 90,
            y: e.attack === 'sweepLow' ? 616 : 566,
            life: 0.32, max: 0.32, damage: 2,
          });
          burst(e.x - 120, e.attack === 'sweepLow' ? 616 : 566, '#d8b48a', 12, 180);
        } else {
          hazards.push({
            kind: 'armSlam',
            x: e.slamX - 90, y: 0, w: 180,
            life: 0.3, max: 0.3, damage: 2,
          });
          burst(e.slamX, GROUND_Y - 12, '#d8b48a', 20, 260);
          platformShake = 0.32;
          shake = Math.max(shake, 10);
        }
        e.action = 'recover';
        e.actionT = e.phase === 2 ? 0.5 : 0.7;
        e.vulnerable = 1.4;
      } else {
        e.action = 'idle';
        e.actionT = e.phase === 2 ? 0.7 : 0.9;
      }
      return;
    }

    e.actionT -= dt;
    if (e.actionT <= 0) startBossAttack(e);
  }

  // ---------- 第四关 Boss：双机护卫「门神」 ----------
  function startGatekeeperAttack(e) {
    const patterns = e.phase === 1
      ? ['scan', 'volley', 'charge']
      : ['scan', 'volley', 'charge', 'volley'];
    e.attack = patterns[e.patternIndex % patterns.length];
    e.patternIndex += 1;

    // 每出一招就换一次护盾：上一招暴露的一侧会立刻合上。
    e.exposedSide = e.exposedSide === 1 ? -1 : 1;

    e.action = 'tele';
    const quick = e.phase === 2 ? 0.7 : 0.95;
    e.actionT = e.attack === 'charge' ? quick : quick + 0.1;

    if (e.attack === 'scan') {
      e.scanX = clamp(player.x, bossArena.left + 60, bossArena.right - 60);
      sfx('warnHigh');
    } else if (e.attack === 'volley') {
      sfx('enemyWarn');
    } else {
      e.chargeDir = sign(player.x - e.x) || -1;
      sfx('warnDrill');
    }
  }

  function gatekeeperVolley(e) {
    const aimY = e.y - 150;
    const base = Math.atan2((player.y - player.h * 0.5) - aimY, player.x - e.x);
    const count = e.phase === 2 ? 5 : 3;
    for (let i = 0; i < count; i += 1) {
      const a = base + (i - (count - 1) / 2) * 0.13;
      bullets.push({
        x: e.x + Math.cos(a) * 70, y: aimY + Math.sin(a) * 70,
        vx: Math.cos(a) * 640, vy: Math.sin(a) * 640,
        r: 6, life: 2.4, friendly: false, damage: 1, grav: 0, color: '#ffc8b8',
      });
    }
    burst(e.x, aimY, '#ffc8b8', 8, 140);
  }

  function endGatekeeperCharge(e, reason) {
    e.charging = 0;
    e.action = 'recover';
    e.actionT = 0.5;
    e.vulnerable = 1.4;
    shake = Math.max(shake, 9);
    if (reason === 'wall') showToast('护卫机撞上护栏 · 护盾过载');
  }

  function gatekeeperUpdate(e, dt) {
    if (e.charging > 0) {
      e.charging -= dt;
      e.x += e.chargeDir * (e.phase === 2 ? 620 : 500) * dt;
      const minX = bossArena.left + 140;
      const maxX = bossArena.right - 140;
      if (e.x <= minX || e.x >= maxX) {
        e.x = clamp(e.x, minX, maxX);
        endGatekeeperCharge(e, 'wall');
        return;
      }
      if (overlapBox(ebox(e), pbox())) {
        hurtPlayer(2);
        endGatekeeperCharge(e, 'hit');
        return;
      }
      if (e.charging <= 0) endGatekeeperCharge(e, 'timeout');
      return;
    }

    if (overlapBox(ebox(e), pbox())) hurtPlayer(1);

    if (e.action === 'tele' || e.action === 'recover') {
      e.actionT -= dt;
      if (e.actionT > 0) return;
      if (e.action === 'tele') {
        if (e.attack === 'scan') {
          hazards.push({
            kind: 'scanColumn', x: e.scanX, y1: 300, y2: GROUND_Y,
            life: 0.32, max: 0.32, damage: 2,
          });
          burst(e.scanX, GROUND_Y - 20, '#9ad8ff', 18, 220);
          shake = Math.max(shake, 8);
        } else if (e.attack === 'volley') {
          gatekeeperVolley(e);
        } else {
          e.charging = 0.9;
          sfx('drill');
        }
        e.action = 'recover';
        e.actionT = e.phase === 2 ? 0.5 : 0.7;
        e.vulnerable = 1.4;
      } else {
        e.action = 'idle';
        e.actionT = e.phase === 2 ? 0.7 : 0.9;
      }
      return;
    }

    e.actionT -= dt;
    if (e.actionT <= 0) startBossAttack(e);
  }

  // ---------- 第五关 Boss：环形孵化心 ----------
  function startHatcheryAttack(e) {
    const patterns = e.phase === 1
      ? ['spray', 'summon', 'pulse']
      : ['spray', 'summon', 'pulse', 'spray'];
    e.attack = patterns[e.patternIndex % patterns.length];
    e.patternIndex += 1;

    e.action = 'tele';
    e.actionT = e.phase === 2 ? 0.6 : 0.85;
    if (e.attack === 'summon') sfx('pod');
    else if (e.attack === 'pulse') sfx('warnAcid');
    else sfx('warnSweep');
  }

  function hatcheryBurst(e, count, speed, color, damage) {
    const cx = e.x;
    const cy = e.y - e.h / 2;
    const offset = elapsed * 0.4;
    for (let i = 0; i < count; i += 1) {
      const a = offset + (i / count) * Math.PI * 2;
      bullets.push({
        x: cx + Math.cos(a) * 70, y: cy + Math.sin(a) * 70,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        r: 7, life: 3.4, friendly: false, damage, grav: 0, color, acid: true,
      });
    }
    burst(cx, cy, color, 14, 180);
    shake = Math.max(shake, 6);
  }

  function summonTopdownMinion(e) {
    const angle = rand(0, Math.PI * 2);
    const minion = {
      type: 'walker', minion: true,
      x: e.x + Math.cos(angle) * 170, y: e.y - e.h / 2 + Math.sin(angle) * 170,
      w: 70, h: 50, hp: 3, maxHp: 3, flash: 0, dead: false,
    };
    pushOutOfBlocks(minion);
    enemies.push(minion);
    sfx('summon');
    burst(minion.x, minion.y - minion.h / 2, '#b7e34a', 12, 150);
  }

  function hatcheryUpdate(e, dt) {
    if (overlapBox(ebox(e), pbox())) hurtPlayer(1);

    if (e.action === 'tele' || e.action === 'recover') {
      e.actionT -= dt;
      if (e.actionT > 0) return;
      if (e.action === 'tele') {
        if (e.attack === 'spray') {
          hatcheryBurst(e, e.phase === 2 ? 16 : 12, 300, '#b7e34a', 1);
        } else if (e.attack === 'pulse') {
          hatcheryBurst(e, 16, 200, '#7fae3c', 1);
        } else {
          for (let i = 0; i < MINION_CAP && aliveMinions() < MINION_CAP; i += 1) summonTopdownMinion(e);
          showToast('孵化心投放增援');
        }
        e.action = 'recover';
        e.actionT = e.phase === 2 ? 0.7 : 0.95;
        e.vulnerable = 1.4;
      } else {
        e.action = 'idle';
        e.actionT = e.phase === 2 ? 0.7 : 0.95;
      }
      return;
    }

    e.actionT -= dt;
    if (e.actionT <= 0) startBossAttack(e);
  }

  // ---------- 第六关 Boss：回声领队（三阶段） ----------
  function echoLeaderPhaseUp(e, next) {
    e.phase = next;
    e.stagger = next === 3 ? 1.8 : 1.4;
    e.vulnerable = 1.6;
    e.action = 'idle';
    e.actionT = 0.8;
    e.charging = 0;
    showToast(next === 3 ? '第三阶段 · 领队的旧装备全部上线' : '第二阶段 · 救援装备启动');
    sfx('phase');
    burst(e.x, bossCoreY(e), next === 3 ? '#ff9a6a' : '#a9eee3', 30, 300);
    shake = Math.max(shake, 10);
  }

  function startEchoLeaderAttack(e) {
    const patterns = e.phase === 1
      ? ['dash', 'sweep']
      : e.phase === 2
        ? ['dash', 'volley', 'sweep']
        : ['dash', 'volley', 'sweep', 'spike'];
    e.attack = patterns[e.patternIndex % patterns.length];
    e.patternIndex += 1;

    e.action = 'tele';
    const quick = e.phase === 3 ? 0.55 : e.phase === 2 ? 0.7 : 0.9;
    e.actionT = quick;

    if (e.attack === 'dash') {
      e.chargeDir = sign(player.x - e.x) || -1;
      sfx('warnDrill');
    } else if (e.attack === 'volley') {
      sfx('enemyWarn');
    } else if (e.attack === 'sweep') {
      sfx('warnLow');
    } else {
      e.spikeXs = [player.x - 170, player.x, player.x + 170].map(x => clamp(x, bossArena.left + 60, bossArena.right - 60));
      sfx('warnHigh');
    }
  }

  function echoLeaderVolley(e) {
    const aimY = bossCoreY(e);
    const base = Math.atan2((player.y - player.h * 0.5) - aimY, player.x - e.x);
    const count = e.phase === 3 ? 6 : 4;
    for (let i = 0; i < count; i += 1) {
      const a = base + (i - (count - 1) / 2) * 0.12;
      bullets.push({
        x: e.x + Math.cos(a) * 60, y: aimY + Math.sin(a) * 60,
        vx: Math.cos(a) * 700, vy: Math.sin(a) * 700,
        r: 5, life: 2.4, friendly: false, damage: 1, grav: 0, color: '#a9eee3',
      });
    }
    burst(e.x, aimY, '#a9eee3', 8, 140);
  }

  function endEchoLeaderCharge(e, reason) {
    e.charging = 0;
    e.action = 'recover';
    e.actionT = 0.5;
    e.vulnerable = 1.4;
    shake = Math.max(shake, 9);
    if (reason === 'wall') showToast('领队撞上坍塌结构 · 反击窗口');
  }

  function echoLeaderUpdate(e, dt) {
    if (e.phase === 1 && e.hp <= e.maxHp * 0.66) echoLeaderPhaseUp(e, 2);
    else if (e.phase === 2 && e.hp <= e.maxHp * 0.33) echoLeaderPhaseUp(e, 3);

    if (e.charging > 0) {
      e.charging -= dt;
      e.x += e.chargeDir * (e.phase === 3 ? 780 : e.phase === 2 ? 680 : 580) * dt;
      const minX = bossArena.left + 120;
      const maxX = bossArena.right - 120;
      if (e.x <= minX || e.x >= maxX) {
        e.x = clamp(e.x, minX, maxX);
        endEchoLeaderCharge(e, 'wall');
        return;
      }
      if (overlapBox(ebox(e), pbox())) {
        hurtPlayer(2);
        endEchoLeaderCharge(e, 'hit');
        return;
      }
      if (e.charging <= 0) endEchoLeaderCharge(e, 'timeout');
      return;
    }

    if (overlapBox(ebox(e), pbox())) hurtPlayer(1);

    if (e.action === 'tele' || e.action === 'recover') {
      e.actionT -= dt;
      if (e.actionT > 0) return;
      if (e.action === 'tele') {
        if (e.attack === 'dash') {
          e.charging = e.phase === 3 ? 0.75 : 0.9;
          sfx('drill');
        } else if (e.attack === 'volley') {
          echoLeaderVolley(e);
        } else if (e.attack === 'sweep') {
          // 低位横扫：跳起来躲。
          hazards.push({
            kind: 'armSweep', x1: e.x - 540, x2: e.x + 100,
            y: 616, life: 0.3, max: 0.3, damage: 2,
          });
          burst(e.x - 140, 616, '#a9eee3', 14, 200);
          shake = Math.max(shake, 8);
        } else {
          for (const x of e.spikeXs) {
            hazards.push({ kind: 'scanColumn', x, y1: 300, y2: GROUND_Y, life: 0.34, max: 0.34, damage: 1 });
            burst(x, GROUND_Y - 20, '#9ad8ff', 12, 180);
          }
          shake = Math.max(shake, 8);
        }
        e.action = 'recover';
        e.actionT = e.phase === 3 ? 0.4 : 0.6;
        e.vulnerable = 1.4;
      } else {
        e.action = 'idle';
        e.actionT = e.phase === 3 ? 0.5 : 0.8;
      }
      return;
    }

    e.actionT -= dt;
    if (e.actionT <= 0) startBossAttack(e);
  }

  function updateBeams(dt) {    for (const b of beams) {
      b.life -= dt;
      if (b.life <= 0 || b.hit) continue;
      const rect = { x: b.x1, y: b.y - 9, w: b.x2 - b.x1, h: 18 };
      if (overlapBox(pbox(), rect)) {
        b.hit = true;
        hurtPlayer(1);
      }
    }
    beams = beams.filter(b => b.life > 0);
  }

  function updateHazards(dt) {
    for (const h of hazards) {
      h.life -= dt;
      if (h.kind === 'wave') {
        h.x -= h.speed * dt;
        if (!h.hit && h.life > 0) {
          const rect = { x: h.x - 24, y: GROUND_Y - 36, w: 48, h: 36 };
          if (overlapBox(rect, pbox())) {
            h.hit = true;
            hurtPlayer(1);
          }
        }
      } else if (h.kind === 'rock') {
        h.vy += 2600 * dt;
        h.y += h.vy * dt;
        if (!h.hit && h.y > GROUND_Y - 20) {
          h.hit = true;
          h.life = 0;
          burst(h.x, GROUND_Y - 10, '#c8bfa6', 14, 210);
          platformShake = 0.22;
          shake = Math.max(shake, 7);
          if (Math.abs(player.x - h.x) < 54) hurtPlayer(1);
        } else if (!h.hit && overlapBox({ x: h.x - 16, y: h.y - 16, w: 32, h: 32 }, pbox())) {
          h.hit = true;
          h.life = 0;
          burst(h.x, h.y, '#c8bfa6', 10, 170);
          hurtPlayer(1);
        }
      } else if (h.kind === 'armSweep') {
        if (!h.hit && h.life > 0 && overlapBox({ x: h.x1, y: h.y - 30, w: h.x2 - h.x1, h: 60 }, pbox())) {
          h.hit = true;
          hurtPlayer(h.damage || 2);
        }
      } else if (h.kind === 'armSlam') {
        if (!h.hit && h.life > 0 && overlapBox({ x: h.x, y: GROUND_Y - 220, w: h.w, h: 220 }, pbox())) {
          h.hit = true;
          hurtPlayer(h.damage || 2);
        }
      } else if (h.kind === 'scanColumn') {
        if (!h.hit && h.life > 0 && overlapBox({ x: h.x - 20, y: h.y1, w: 40, h: h.y2 - h.y1 }, pbox())) {
          h.hit = true;
          hurtPlayer(h.damage || 1);
        }
      } else if (h.kind === 'acidMark' && h.life <= 0) {
        burst(h.x, GROUND_Y - 4, '#b7e34a', 8, 100);
      }
    }
    hazards = hazards.filter(h => h.life > 0 && (h.kind !== 'wave' || h.x > bossArena.left - 80));
  }

  // ---------- 几何 ----------
  function pbox() {
    return { x: player.x - player.w / 2, y: player.y - player.h, w: player.w, h: player.h };
  }
  function ebox(e) {
    return { x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h };
  }
  function sporeBox(sp) {
    return { x: sp.x - 30, y: sp.y - 72, w: 60, h: 72 };
  }
  function canFit(h) {
    const box = { x: player.x - player.w / 2, y: player.y - h, w: player.w, h };
    return !blocks.some(b => overlapBox(box, b));
  }
  function los(x1, y1, x2, y2) {
    const steps = 20;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = lerp(x1, x2, t);
      const y = lerp(y1, y2, t);
      for (const b of blocks) {
        if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return false;
      }
    }
    return true;
  }

  // ---------- 玩家动作 ----------
  function applyStance(s) {
    player.stance = s;
    player.h = isTopdown() ? PLAYER.hTop : s === 'stand' ? PLAYER.hStand : s === 'crouch' ? PLAYER.hCrouch : PLAYER.hProne;
  }

  function cycleStance() {
    if (isTopdown()) return;
    if (state !== 'play' || player.rollTime > 0 || player.stanceCd > 0) return;
    const next = player.stance === 'stand' ? 'crouch' : player.stance === 'crouch' ? 'prone' : 'stand';
    if (next === 'stand' && !canFit(PLAYER.hStand)) {
      showToast('上方太低，站不起来');
      return;
    }
    applyStance(next);
    player.stanceCd = 0.12;
  }

  function roll() {
    if (state !== 'play' || player.rollTime > 0 || player.rollCd > 0 || !player.onGround) return;
    player.preStance = player.stance;
    player.rollTime = PLAYER.rollTime;
    player.rollCd = 0.66;
    player.rollDir = player.facing;
    // 俯视关按当前移动方向冲刺，横版关沿朝向前滚。
    player.rollAngle = isTopdown() ? (player.moveAngle || 0) : (player.facing > 0 ? 0 : Math.PI);
    if (!isTopdown()) player.h = PLAYER.rollH;
    // 俯视关是冲刺而不是翻滚，用另一套更“擦地”的音色
    sfx(isTopdown() ? 'dash' : 'roll');
    buzz(12);
  }

  function tryJump() {
    if (player.rollTime > 0) return;
    if (!(player.onGround || player.coyote > 0)) return;
    if (player.stance !== 'stand') {
      if (!canFit(PLAYER.hStand)) {
        showToast('上方太低，无法起跳');
        return;
      }
      applyStance('stand');
    }
    player.vy = -PLAYER.jump;
    player.onGround = false;
    player.coyote = 0;
    sfx('jump');
  }

  function weaponName(w) {
    return (WEAPONS[w] || WEAPONS.rifle).name;
  }

  function weaponAmmo(w) {
    if (w === 'shotgun') return ammo;
    if (w === 'rail') return railAmmo;
    if (w === 'grenade') return grenadeAmmo;
    return Infinity;
  }

  function setWeaponAmmo(w, value) {
    const cap = (WEAPONS[w] || WEAPONS.rifle).maxAmmo;
    const next = clamp(Math.round(value), 0, cap);
    if (w === 'shotgun') ammo = next;
    else if (w === 'rail') railAmmo = next;
    else if (w === 'grenade') grenadeAmmo = next;
  }

  function addWeaponAmmo(w, n) {
    if (!WEAPONS[w] || WEAPONS[w].maxAmmo <= 0) return 0;
    if (!build.ownedWeapons.includes(w)) return 0;
    const before = weaponAmmo(w);
    setWeaponAmmo(w, before + n);
    return weaponAmmo(w) - before;
  }

  function ammoText(w) {
    return weaponAmmo(w) === Infinity ? '无限' : weaponAmmo(w) + ' 发';
  }

  // 拾取武器：还没解锁就直接给，已经有就补弹药。
  function grantWeapon(w) {
    if (!WEAPONS[w] || w === 'rifle') return false;
    const had = build.ownedWeapons.includes(w);
    if (!had) build.ownedWeapons.push(w);
    addWeaponAmmo(w, WEAPONS[w].pickup);
    weapon = w;
    onWeaponSwitched();
    showToast((had ? '补充：' : '获得武器：') + weaponName(w) + ' · ' + ammoText(w));
    if (build.ownedWeapons.length >= WEAPON_ORDER.length) unlockAchievement('arsenal');
    return true;
  }

  function switchWeapon() {
    if (state !== 'play') return;
    const owned = WEAPON_ORDER.filter(w => build.ownedWeapons.includes(w));
    const start = owned.indexOf(weapon);
    for (let i = 1; i < owned.length; i += 1) {
      const next = owned[(start + i) % owned.length];
      if (next === weapon || weaponAmmo(next) <= 0) continue;
      weapon = next;
      onWeaponSwitched();
      sfx('switchWeapon');
      showToast('切换：' + weaponName(next) + ' · ' + ammoText(next));
      return;
    }
    sfx('empty');
    showToast('特殊武器弹药耗尽');
  }

  // 切枪后的即时触发：双枪节奏蓄层、回声弹仓装填下一发回声弹。
  function onWeaponSwitched() {
    const p = player;
    if (!p) return;
    const qdTier = modTier('quickDraw');
    if (qdTier) {
      p.qdLeft = modStat('quickDraw', 'shots', 3);
      p.qdBonus = modStat('quickDraw', 'bonus', 0.15);
    }
    if (build.relic === 'echoMag' && p.echoCd <= 0) p.echoReady = true;
  }

  function showToast(t) {
    toastText = t;
    toastT = 1.6;
  }

  // ---------- 改件 / 遗物 ----------
  function hasMod(id) {
    return build.mods.includes(id);
  }

  function modById(id) {
    return MOD_POOL.find(m => m.id === id) || null;
  }

  // 已拥有的同族最高等级；0 表示没有这个家族。
  function modTier(family) {
    let best = 0;
    for (const m of MOD_POOL) {
      if (m.family !== family) continue;
      if (m.tier > best && hasMod(m.id)) best = m.tier;
    }
    return best;
  }

  function modStat(family, key, fallback) {
    const tier = modTier(family);
    if (!tier) return fallback;
    const table = MOD_FAMILIES[family] && MOD_FAMILIES[family][key];
    return table && table[tier] !== undefined ? table[tier] : fallback;
  }

  // 当前关卡能出的改件：minLevel 控制了 II / III 级改件的解锁进度。
  function availableMods() {
    return MOD_POOL.filter(m => (m.minLevel || 0) <= levelIndex);
  }

  function relicById(id) {
    return RELICS.find(r => r.id === id) || null;
  }

  function healPlayer(amount) {
    let gain = amount;
    // 补给亲和：急救喷雾 / 整备箱的恢复量按等级放大，再吃共生滤芯的 +50%
    const supply = modStat('supplyAffinity', 'heal', 0);
    if (supply > 0) gain = Math.ceil(gain * (1 + supply));
    if (build.relic === 'symbioticFilter') gain = Math.ceil(gain * 1.5);
    const before = player.hp;
    player.hp = Math.min(player.maxHp, player.hp + gain);
    return player.hp - before;
  }

  // 装备 / 替换遗物：先撤销旧遗物的一次性代价，再应用新遗物（单遗物槽）。
  function grantRelic(relic) {
    if (!relic) return false;
    const prev = relicById(build.relic);
    if (prev && prev.id === relic.id) return false;
    if (prev && prev.id === 'symbioticFilter') {
      player.maxHp = Math.min(5, player.maxHp + 1);
      player.hp = Math.min(player.hp, player.maxHp);
    }
    if (relic.id === 'symbioticFilter') {
      player.maxHp = Math.max(1, player.maxHp - 1);
      player.hp = Math.min(player.hp, player.maxHp);
    }
    build.relic = relic.id;
    player.echoReady = false;
    showToast((prev ? '替换遗物：' : '遗物：') + relic.name + ' · ' + relic.cost);
    return true;
  }

  // 遗物候选（v0.37）：首次开卡固定共生滤芯（教学）；已有遗物时给两个不重复且不等于当前遗物的候选。
  function nextRelicOffers() {
    if (!build.relic) return [RELICS[0]];
    const pool = RELICS.filter(r => r.id !== build.relic);
    const start = Math.max(0, levelIndex) % pool.length;
    const out = [pool[start]];
    if (pool.length > 1) out.push(pool[(start + 1) % pool.length]);
    return out;
  }

  // 补给亲和 III：拾取补给时释放脉冲，清除附近敌方弹体。
  function supplyPulse() {
    if (!modStat('supplyAffinity', 'pulse', 0)) return;
    let cleared = 0;
    const px = player.x;
    const py = player.y - player.h * 0.5;
    for (const b of bullets) {
      if (b.friendly || b.dead) continue;
      if (Math.hypot(b.x - px, b.y - py) < 190) {
        b.dead = true;
        cleared += 1;
      }
    }
    if (cleared > 0) {
      burst(px, py, '#7dffb0', 18, 240);
      sfx('overheat');
      showToast('补给亲和：脉冲清除 ' + cleared + ' 发敌弹');
    }
  }

  // 候选生成：每个家族只展示最值得拿的一张（未拥有的最高级优先，否则已拥有最高级作为重复卡），
  // 并按当前关卡轮换起始家族，让 6 个家族都有机会出现在三张候选里。
  function dealRewardCards() {
    const avail = availableMods();
    const familyOrder = [];
    const bestByFamily = {};
    for (const m of avail) {
      if (!bestByFamily[m.family]) {
        bestByFamily[m.family] = { unowned: null, owned: null };
        familyOrder.push(m.family);
      }
      const slot = bestByFamily[m.family];
      if (hasMod(m.id)) {
        if (!slot.owned || m.tier > slot.owned.tier) slot.owned = m;
      } else if (!slot.unowned || m.tier > slot.unowned.tier) {
        slot.unowned = m;
      }
    }
    const unowned = [];
    const ownedDup = [];
    for (const fam of familyOrder) {
      const slot = bestByFamily[fam];
      if (slot.unowned) unowned.push(slot.unowned);
      else if (slot.owned) ownedDup.push(slot.owned);
    }
    const rotate = list => {
      if (list.length <= 1) return list.slice();
      const off = ((levelIndex % list.length) + list.length) % list.length;
      return list.slice(off).concat(list.slice(0, off));
    };
    const picked = rotate(unowned).slice(0, MOD_SLOTS);
    for (const m of ownedDup) {
      if (picked.length >= MOD_SLOTS) break;
      picked.push(m);
    }
    return picked.map(m => ({
      ...m,
      duplicate: hasMod(m.id),
      slotsFull: build.mods.length >= MOD_SLOTS,
    }));
  }

  function nearReward() {
    if (!rewardNode || rewardNode.opened) return false;
    const ry = rewardNode.y === undefined ? GROUND_Y : rewardNode.y;
    const py = isTopdown() ? player.y : GROUND_Y;
    return Math.hypot(player.x - rewardNode.x, py - ry) < 86;
  }

  // v0.48 击破 Boss 武器升级三选一：当前武器 / 其余已解锁武器 / 补给兜底，最多三张。
  function buildBossRewardOptions() {
    const mkName = lv => ['I', 'II', 'III'][clamp(lv - 1, 0, 2)];
    const upgradeOpt = w => {
      const before = build.weaponMk[w] || 1;
      if (before >= 3) {
        return { kind: 'supply', label: weaponName(w), desc: '已满 MK III · 改为战术补给（回血 2 · 护盾 +1）' };
      }
      return { kind: 'upgrade', weapon: w, label: weaponName(w), desc: 'MK ' + mkName(before) + ' → MK ' + mkName(before + 1) };
    };
    const opts = [upgradeOpt(weapon)];
    for (const w of build.ownedWeapons) {
      if (w !== weapon && opts.length < 3) opts.push(upgradeOpt(w));
    }
    const extras = [
      { kind: 'supply', label: '战术补给', desc: '生命回满 · 护盾 +1' },
      { kind: 'shield', label: '护盾涂层 ×2', desc: '护盾 +2（上限 3 层）' },
    ];
    for (const ex of extras) {
      if (opts.length < 3) opts.push(ex);
    }
    return opts.slice(0, 3);
  }

  function bossRewardCardRect(i) {
    return { x: W / 2 - 420 + i * 290, y: 236, w: 270, h: 232 };
  }

  function chooseBossReward(index) {
    if (!bossReward || !bossReward[index]) return false;
    const opt = bossReward[index];
    let msg = '';
    if (opt.kind === 'upgrade' && opt.weapon) {
      const before = build.weaponMk[opt.weapon] || 1;
      build.weaponMk[opt.weapon] = Math.min(3, before + 1);
      msg = currentLevel().bossName + ' 已沉默 · ' + weaponName(opt.weapon) + ' ' + mkTag(opt.weapon);
    } else if (opt.kind === 'shield') {
      player.shield = Math.min(3, (player.shield || 0) + 2);
      msg = currentLevel().bossName + ' 已沉默 · 护盾涂层 +2';
    } else {
      player.hp = Math.min(player.maxHp, player.hp + 2);
      player.shield = Math.min(3, (player.shield || 0) + 1);
      msg = currentLevel().bossName + ' 已沉默 · 战术补给';
    }
    bossReward = null;
    bossRewardIndex = 0;
    winTimer = 1.8;
    showToast(msg);
    sfx('menuConfirm');
    return true;
  }

  function openReward() {
    if (state !== 'play' || !nearReward()) return false;
    const offers = nextRelicOffers();
    rewardPanel = {
      cards: dealRewardCards(),
      relic: offers[0] || null,
      relicAlt: offers[1] || null,
      relicTaken: false,
      relicTakenId: null,
      rerollUsed: false,
      canReroll: build.recycle >= RECYCLE_FULL,
    };
    state = 'reward';
    sfx('card');
    return true;
  }

  // 遗物槽已占用时，按 4 / 5 单独替换为对应候选（只取改件则保留原遗物）。
  function takeRelic(index = 0) {
    if (state !== 'reward' || !rewardPanel) return false;
    const relic = index === 1 ? rewardPanel.relicAlt : rewardPanel.relic;
    if (!relic || rewardPanel.relicTaken) return false;
    if (build.relic && build.relic === relic.id) return false;
    const ok = grantRelic(relic);
    if (ok) {
      rewardPanel.relicTaken = true;
      rewardPanel.relicTakenId = relic.id;
      sfx('menuConfirm');
    }
    return ok;
  }

  function closeReward() {
    if (state !== 'reward' || !rewardPanel) return false;
    const wasEvent = !!rewardPanel.event;
    rewardPanel = null;
    state = 'play';
    const interactKey = keyDisplay(keyFor('interact'));
    showToast((wasEvent ? '军需箱留在原地 · 靠近按 ' : '改件容器留在原地 · 靠近按 ') + interactKey + ' 再开');
    return true;
  }

  function chooseReward(index) {
    if (state !== 'reward' || !rewardPanel) return false;
    const card = rewardPanel.cards[index];
    if (!card) return false;
    sfx('menuConfirm');

    if (card.duplicate) {
      build.recycle = Math.min(RECYCLE_FULL, build.recycle + 1);
      showToast('重复改件：' + card.name + ' → 回收 +' + build.recycle);
    } else if (build.mods.length >= MOD_SLOTS) {
      build.recycle = Math.min(RECYCLE_FULL, build.recycle + 1);
      showToast('改件槽已满：' + card.name + ' → 回收 +' + build.recycle);
    } else {
      build.mods.push(card.id);
      showToast('已装配：' + card.name);
    }

    // 首次开卡：遗物随改件一起生效；已有遗物时需按 4 / 5 主动替换
    if (rewardPanel.relic && !rewardPanel.relicTaken && !build.relic) {
      grantRelic(rewardPanel.relic);
      rewardPanel.relicTaken = true;
      rewardPanel.relicTakenId = rewardPanel.relic.id;
    }
    if (rewardPanel.event) rewardPanel.event.opened = true;
    else if (rewardNode) rewardNode.opened = true;
    rewardPanel = null;
    state = 'play';
    // 任意家族升到 III 级即解锁「改件工程师」
    if (Object.keys(MOD_FAMILIES).some(f => modTier(f) === 3)) unlockAchievement('modded');
    return true;
  }

  function rerollReward() {
    if (state !== 'reward' || !rewardPanel) return false;
    if (!rewardPanel.canReroll || rewardPanel.rerollUsed) return false;
    build.recycle = 0;
    build.rerollUsed = true;
    rewardPanel.rerollUsed = true;
    rewardPanel.canReroll = false;
    rewardPanel.cards = dealRewardCards();
    sfx('card');
    showToast('回收满格 · 重掷一次');
    return true;
  }

  // 统一拾取结算（横版与俯视共用）：补给 / 武器 / 整备箱，附带补给亲和脉冲。
  function collectPickup(it) {
    it.taken = true;
    if (it.type === 'ammo') {
      addWeaponAmmo('shotgun', 8);
      addWeaponAmmo('rail', 2);
      addWeaponAmmo('grenade', 2);
      showToast('拾取：特殊弹药 +8 / 磁轨 +2 / 榴弹 +2');
      sfx('pickupAmmo');
    }
    if (it.type === 'weapon') {
      if (grantWeapon(it.weapon)) sfx('weaponGet');
    }
    if (it.type === 'health') {
      const gain = healPlayer(2);
      showToast('拾取：急救喷雾 · 恢复 ' + gain + ' 格');
      sfx('pickupHealth');
    }
    if (it.type === 'shield') {
      player.shield = Math.min(2, player.shield + 1);
      showToast('拾取：护盾涂层 · 抵挡下一次伤害');
      sfx('pickupHealth');
    }
    if (it.type === 'cache') {
      const gain = healPlayer(2);
      addWeaponAmmo('shotgun', 8);
      addWeaponAmmo('rail', 2);
      addWeaponAmmo('grenade', 2);
      showToast('整备箱：恢复 ' + gain + ' 格 · 弹药补满');
      sfx('pickupCache');
    }
    const pickColor = it.type === 'ammo' ? '#ffe0a8'
      : it.type === 'cache' ? '#e8843c'
        : it.type === 'shield' ? '#7dd3ff'
          : it.type === 'weapon' ? '#9ad8ff' : '#7dffb0';
    burst(it.x, it.y - 30, pickColor, 12, 160);
    supplyPulse();
  }

  // ---------- 战术支援「救援信标」与特殊奖励事件（v0.39） ----------
  // 救援信标：F / 触屏「援」部署，持续 8 秒，每 0.75 秒释放脉冲清除范围内敌弹并灼烧敌人，冷却 24 秒。
  function deploySupport() {
    if (state !== 'play' || !player) return false;
    if (beacon) return false;
    if (player.supportCd > 0) {
      showToast('救援信标冷却中 · 还需 ' + Math.ceil(player.supportCd) + ' 秒');
      sfx('empty');
      return false;
    }
    beacon = {
      x: player.x,
      y: isTopdown() ? player.y : GROUND_Y,
      t: SUPPORT_DURATION,
      pulseT: 0.25,
    };
    player.supportCd = SUPPORT_CD;
    sfx('card');
    burst(beacon.x, isTopdown() ? beacon.y : beacon.y - 36, '#7dffb0', 18, 200);
    showToast('救援信标已部署 · 清除敌弹并灼烧附近敌人');
    return true;
  }

  function beaconPulse() {
    if (!beacon) return;
    const bx = beacon.x;
    const by = isTopdown() ? beacon.y : beacon.y - 36;
    let cleared = 0;
    for (const b of bullets) {
      if (b.friendly || b.dead) continue;
      if (Math.hypot(b.x - bx, b.y - by) < 156) {
        b.dead = true;
        cleared += 1;
      }
    }
    let hit = 0;
    for (const e of enemies) {
      if (e.dead) continue;
      // 普通敌人 x 是左缘，Boss 的 x 是中心
      const ex = e.type === 'boss' ? e.x : e.x + (e.w || 0) * 0.5;
      const ey = isTopdown() ? e.y : e.y - (e.h || 0) * 0.5;
      if (Math.hypot(ex - bx, ey - by) > 156) continue;
      // 对 Boss 同样每跳只掉 1 点，避免信标变成逃课手段
      e.hp -= 1;
      e.flash = 0.12;
      markEnemyHit(e, ex - bx);
      hit += 1;
      if (e.hp <= 0) killEnemy(e, 'support');
    }
    burst(bx, by, '#7dffb0', 14, 200);
    if (cleared > 0 || hit > 0) shake = Math.max(shake, 3);
  }

  function nearEvent(ev) {
    if (!ev || ev.opened) return false;
    const py = isTopdown() ? player.y : GROUND_Y;
    return Math.hypot(player.x - ev.x, py - ev.y) < 86;
  }

  function nearestEvent() {
    for (const ev of events) if (nearEvent(ev)) return ev;
    return null;
  }

  function openEventReward(ev) {
    if (state !== 'play' || !ev || ev.opened) return false;
    const offers = nextRelicOffers();
    rewardPanel = {
      cards: dealRewardCards(),
      relic: offers[0] || null,
      relicAlt: offers[1] || null,
      relicTaken: false,
      relicTakenId: null,
      rerollUsed: false,
      canReroll: build.recycle >= RECYCLE_FULL,
      event: ev,
    };
    state = 'reward';
    sfx('card');
    return true;
  }

  function triggerEvent(ev) {
    if (state !== 'play' || !ev || ev.opened) return false;
    if (ev.type === 'crate') return openEventReward(ev);
    ev.opened = true;
    if (ev.type === 'pod') {
      const gain = healPlayer(2);
      player.shield = Math.min(2, player.shield + 1);
      // 感染体苏醒：在救援舱两侧各刷一只迅猎体
      for (const side of [-1, 1]) {
        enemies.push({
          type: 'walker',
          x: clamp(ev.x + side * 90, 40, levelWidth() - 80),
          y: isTopdown() ? ev.y : GROUND_Y,
          w: 70, h: 50, hp: 3, maxHp: 3, flash: 0, dead: false,
        });
      }
      shake = Math.max(shake, 8);
      burst(ev.x, ev.y - 40, '#7dd3ff', 26, 240);
      sfx('overheat');
      showToast('感染救援舱：恢复 ' + gain + ' 格 · 护盾 +1 · 感染体苏醒！');
      return true;
    }
    // signal：回应救援信号 → 生命回满、护盾 +1、当前武器升 1 级
    const healBefore = player.hp;
    player.hp = player.maxHp;
    player.shield = Math.min(2, player.shield + 1);
    build.weaponMk[weapon] = Math.min(3, (build.weaponMk[weapon] || 1) + 1);
    burst(ev.x, ev.y - 40, '#a9eee3', 26, 240);
    sfx('victory');
    showToast('回应救援信号：生命回满（+' + (player.hp - healBefore) + '）· 护盾 +1 · '
      + weaponName(weapon) + mkTag(weapon));
    return true;
  }

  // 回声档案收集：收录进存档并立刻落盘（重开也不会丢）。
  function collectLog(l) {
    if (!l || l.taken) return;
    l.taken = true;
    if (save.logs.indexOf(l.id) < 0) save.logs.push(l.id);
    saveGame();
    burst(l.x, l.y - 24, '#ffe0a8', 16, 200);
    sfx('pickupCache');
    showToast('档案收录：' + l.title + '（' + save.logs.length + ' / ' + ARCHIVE_LOGS.length + '）');
  }

  // ---------- 音效（全部程序化合成，不引入素材） ----------
  // 信号链：单次音效 -> 干声（master） / 混响发送 / 延迟发送 -> 总线压缩 -> 扬声器。
  let audioCtx = null;
  let audioMaster = null;
  let audioComp = null;
  let audioVerb = null;
  let audioWet = null;
  let audioDelay = null;
  let audioEchoSend = null;
  let muted = false;
  let noiseBuf = null;
  const lastSfxAt = {};

  // 程序化脉冲响应：指数衰减的噪声尾巴，够做一个地下空间的短混响。
  function makeImpulse(c, seconds, decay) {
    const len = Math.max(1, Math.floor(c.sampleRate * seconds));
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function buildAudioBus(c) {
    audioMaster = c.createGain();
    audioMaster.gain.value = muted ? 0 : 1;
    // 压缩器把爆炸与连射压在一起，避免叠加削顶；不支持时直接接扬声器。
    if (typeof c.createDynamicsCompressor === 'function') {
      audioComp = c.createDynamicsCompressor();
      try {
        audioComp.threshold.value = -20;
        audioComp.knee.value = 14;
        audioComp.ratio.value = 3.5;
        audioComp.attack.value = 0.004;
        audioComp.release.value = 0.2;
      } catch (err) { /* 某些实现只读，忽略 */ }
      audioMaster.connect(audioComp);
      audioComp.connect(c.destination);
    } else {
      audioMaster.connect(c.destination);
    }
    const tail = audioComp || audioMaster;

    // 混响：只挂一个发送总线，各音效按 wet 量送进去。
    if (typeof c.createConvolver === 'function' && typeof c.createBuffer === 'function') {
      audioVerb = c.createConvolver();
      audioVerb.buffer = makeImpulse(c, 1.3, 2.6);
      audioWet = c.createGain();
      audioWet.gain.value = 0.9;
      audioVerb.connect(audioWet);
      audioWet.connect(tail);
    }

    // 延迟：短回声给磁轨枪和狙击这类“远处”的声音一点空间。
    if (typeof c.createDelay === 'function') {
      audioDelay = c.createDelay(0.5);
      audioDelay.delayTime.value = 0.13;
      const fb = c.createGain();
      fb.gain.value = 0.24;
      audioEchoSend = c.createGain();
      audioEchoSend.gain.value = 0.9;
      audioEchoSend.connect(audioDelay);
      audioDelay.connect(fb);
      fb.connect(audioDelay);
      audioDelay.connect(tail);
    }
  }

  // wet：送混响的比例；echo：送延迟的比例。0 表示纯干声。
  function route(node, wet, echo) {
    node.connect(audioMaster);
    if (audioVerb && audioWet && wet > 0) {
      const send = audioCtx.createGain();
      send.gain.value = wet;
      node.connect(send);
      send.connect(audioVerb);
    }
    if (audioDelay && audioEchoSend && echo > 0) {
      const send = audioCtx.createGain();
      send.gain.value = echo;
      node.connect(send);
      send.connect(audioEchoSend);
    }
  }

  function ensureAudio() {
    if (audioCtx) return audioCtx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      audioCtx = new AC();
      buildAudioBus(audioCtx);
    } catch (err) {
      audioCtx = null;
    }
    return audioCtx;
  }

  // 浏览器要求用户手势后才能出声：首次按键 / 触屏时解锁。
  function resumeAudio() {
    if (muted) return;
    const c = ensureAudio();
    if (c && c.state === 'suspended') c.resume();
  }

  function toggleMute() {
    muted = !muted;
    applyVolume();
    saveGame();
    showToast(muted ? '音效：已静音（M 恢复）' : '音效：开启');
    return muted;
  }

  function tone(freq, dur, opt) {
    const o = opt || {};
    const c = audioCtx;
    if (!c) return;
    const t0 = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + dur);
    const peak = (o.gain === undefined ? 0.18 : o.gain) * (o.music ? musicGain() : sfxGain());
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    route(g, o.wet === undefined ? 0.12 : o.wet, o.echo || 0);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, opt) {
    const o = opt || {};
    const c = audioCtx;
    if (!c) return;
    const t0 = c.currentTime + (o.delay || 0);
    if (!noiseBuf) {
      const len = Math.max(1, Math.floor(c.sampleRate * 0.4));
      noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    }
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = o.filter || 1200;
    bp.Q.value = o.q === undefined ? 0.8 : o.q;
    const g = c.createGain();
    const peak = (o.gain === undefined ? 0.2 : o.gain) * (o.music ? musicGain() : sfxGain());
    g.gain.setValueAtTime(peak, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp);
    bp.connect(g);
    route(g, o.wet === undefined ? 0.18 : o.wet, o.echo || 0);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // 预警音必须闭眼可分：低位单声低鸣 / 高位双声高鸣 / 酸雨三连滴落 + 低频嗡鸣。
  const SFX = {
    rifle() { noise(0.09, { gain: 0.18, filter: 1800, q: 1.2 }); tone(180, 0.09, { type: 'square', gain: 0.10, to: 90 }); },
    shotgun() { noise(0.22, { gain: 0.26, filter: 900, q: 0.7 }); tone(110, 0.2, { type: 'sawtooth', gain: 0.14, to: 60 }); },
    hitFlesh() { noise(0.1, { gain: 0.16, filter: 420, q: 1.4 }); tone(140, 0.08, { type: 'sine', gain: 0.08, to: 80 }); },
    hitShell() { noise(0.07, { gain: 0.14, filter: 2600, q: 2.4 }); tone(880, 0.06, { type: 'triangle', gain: 0.07, to: 620 }); },
    hurt() { tone(72, 0.34, { type: 'sine', gain: 0.26, to: 44 }); noise(0.18, { gain: 0.12, filter: 320, q: 0.8 }); },
    warnLow() { tone(196, 0.26, { type: 'sine', gain: 0.22, to: 180 }); },
    warnHigh() { tone(523, 0.1, { type: 'square', gain: 0.11 }); tone(659, 0.1, { type: 'square', gain: 0.11, delay: 0.16 }); },
    warnSweep() { tone(196, 0.24, { type: 'sine', gain: 0.2, to: 180 }); tone(523, 0.09, { type: 'square', gain: 0.1, delay: 0.34 }); tone(659, 0.09, { type: 'square', gain: 0.1, delay: 0.45 }); },
    warnAcid() { for (let i = 0; i < 3; i += 1) tone(660 + i * 70, 0.09, { type: 'sine', gain: 0.1, delay: i * 0.15 }); tone(58, 0.5, { type: 'sawtooth', gain: 0.1, to: 46 }); },
    pod() { noise(0.24, { gain: 0.24, filter: 220, q: 0.6 }); tone(64, 0.26, { type: 'sine', gain: 0.22, to: 40 }); },
    stomp() { noise(0.3, { gain: 0.3, filter: 160, q: 0.7 }); tone(52, 0.34, { type: 'sine', gain: 0.28, to: 34 }); },
    overheat() { tone(523, 0.12, { type: 'triangle', gain: 0.12 }); tone(784, 0.16, { type: 'triangle', gain: 0.14, delay: 0.1 }); },
    checkpoint() { [523, 659, 784].forEach((f, i) => tone(f, 0.34, { type: 'sine', gain: 0.1, delay: i * 0.05 })); },
    card() { noise(0.08, { gain: 0.1, filter: 3200, q: 1.6 }); tone(392, 0.12, { type: 'triangle', gain: 0.08, to: 587 }); },
    pickupAmmo() { tone(740, 0.1, { type: 'triangle', gain: 0.12 }); },
    pickupHealth() { tone(587, 0.12, { type: 'sine', gain: 0.12 }); },
    pickupCache() { tone(880, 0.12, { type: 'sine', gain: 0.12 }); tone(1174, 0.12, { type: 'sine', gain: 0.1, delay: 0.07 }); },
    jump() { tone(300, 0.12, { type: 'triangle', gain: 0.1, to: 520 }); },
    roll() { noise(0.14, { gain: 0.1, filter: 700, q: 0.9 }); tone(180, 0.12, { type: 'sine', gain: 0.07, to: 120 }); },
    land() { noise(0.1, { gain: 0.12, filter: 260, q: 0.8 }); tone(90, 0.1, { type: 'sine', gain: 0.1, to: 60 }); },
    switchWeapon() { tone(520, 0.06, { type: 'square', gain: 0.08 }); tone(700, 0.07, { type: 'square', gain: 0.08, delay: 0.06 }); },
    empty() { tone(220, 0.05, { type: 'square', gain: 0.06 }); noise(0.05, { gain: 0.06, filter: 1200, q: 2 }); },
    enemyWarn() { tone(420, 0.1, { type: 'square', gain: 0.09 }); tone(420, 0.08, { type: 'square', gain: 0.07, delay: 0.14 }); },
    enemyDeath() { noise(0.18, { gain: 0.16, filter: 1200, q: 0.9 }); tone(160, 0.16, { type: 'sawtooth', gain: 0.1, to: 60 }); },
    phase() { tone(110, 0.4, { type: 'sawtooth', gain: 0.16, to: 220 }); tone(220, 0.3, { type: 'sine', gain: 0.12, delay: 0.18, to: 330 }); },
    menuMove() { tone(440, 0.05, { type: 'square', gain: 0.07 }); },
    menuConfirm() { tone(660, 0.08, { type: 'triangle', gain: 0.1 }); tone(880, 0.1, { type: 'triangle', gain: 0.09, delay: 0.06 }); },
    warnDrill() { tone(150, 0.18, { type: 'sawtooth', gain: 0.14, to: 300 }); tone(150, 0.18, { type: 'sawtooth', gain: 0.12, to: 300, delay: 0.22 }); },
    warnRock() { noise(0.12, { gain: 0.12, filter: 240, q: 0.8 }); noise(0.1, { gain: 0.1, filter: 260, q: 0.8, delay: 0.16 }); },
    drill() { noise(0.5, { gain: 0.18, filter: 900, q: 0.6 }); tone(90, 0.5, { type: 'sawtooth', gain: 0.14, to: 140 }); },
    rockFall() { noise(0.3, { gain: 0.16, filter: 320, q: 0.7 }); tone(70, 0.26, { type: 'sine', gain: 0.14, to: 44 }); },
    rail() { noise(0.12, { gain: 0.2, filter: 4200, q: 3 }); tone(1250, 0.14, { type: 'triangle', gain: 0.12, to: 480 }); },
    grenade() { noise(0.1, { gain: 0.14, filter: 700, q: 1 }); tone(150, 0.1, { type: 'square', gain: 0.09, to: 110 }); },
    explode() { noise(0.42, { gain: 0.3, filter: 260, q: 0.6 }); tone(46, 0.4, { type: 'sine', gain: 0.26, to: 28 }); },
    snipe() { tone(1500, 0.16, { type: 'sawtooth', gain: 0.14, to: 240 }); noise(0.1, { gain: 0.1, filter: 4200, q: 2.6 }); },
    weaponGet() { [523, 784, 1046].forEach((f, i) => tone(f, 0.16, { type: 'triangle', gain: 0.1, delay: i * 0.07 })); },
    // v0.19 新增：Boss 登场、胜利 / 失败、低血量心跳、俯视冲刺、增援与成就
    bossRoar() {
      noise(0.5, { gain: 0.26, filter: 180, q: 0.6, wet: 0.4 });
      tone(48, 0.55, { type: 'sawtooth', gain: 0.22, to: 30, wet: 0.35 });
      tone(120, 0.4, { type: 'square', gain: 0.08, to: 60, delay: 0.12, wet: 0.3 });
    },
    victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, { type: 'triangle', gain: 0.11, delay: i * 0.12, wet: 0.3 })); },
    gameover() { [392, 330, 262].forEach((f, i) => tone(f, 0.5, { type: 'sine', gain: 0.14, delay: i * 0.18, wet: 0.3 })); },
    lowHealth() {
      tone(64, 0.16, { type: 'sine', gain: 0.16, to: 52, wet: 0.05 });
      tone(64, 0.16, { type: 'sine', gain: 0.12, to: 52, delay: 0.22, wet: 0.05 });
    },
    dash() { noise(0.16, { gain: 0.12, filter: 1400, q: 1.1 }); tone(320, 0.14, { type: 'triangle', gain: 0.06, to: 620 }); },
    summon() { tone(140, 0.3, { type: 'sawtooth', gain: 0.12, to: 260, wet: 0.3 }); noise(0.24, { gain: 0.12, filter: 520, q: 1 }); },
    achievement() { [659, 880, 1318].forEach((f, i) => tone(f, 0.2, { type: 'triangle', gain: 0.1, delay: i * 0.08, wet: 0.25 })); },
  };

  // 连续命中同一个目标时做 30 ms 节流，避免叠成噪音。
  const SFX_THROTTLE = {
    rifle: 0.03, shotgun: 0.05, hitFlesh: 0.03, hitShell: 0.03, hurt: 0.08, explode: 0.08,
    summon: 0.4, lowHealth: 0.5, bossRoar: 1, victory: 1, gameover: 1, achievement: 1,
  };

  function sfx(name) {
    if (muted) return false;
    if (!ensureAudio()) return false;
    const play = SFX[name];
    if (!play) return false;
    const now = audioCtx.currentTime;
    const gap = SFX_THROTTLE[name] || 0;
    if (gap && lastSfxAt[name] !== undefined && now - lastSfxAt[name] < gap) return false;
    lastSfxAt[name] = now;
    play();
    return true;
  }

  // ---------- 射击 ----------
  function shoulder() {
    const p = player;
    if (p.stance === 'prone') return { x: p.x + p.facing * 20, y: p.y - 26 };
    const y = p.stance === 'crouch' ? p.y - 62 : p.y - 100;
    return { x: p.x + p.facing * 8, y };
  }

  function targetPoint(e) {
    return { e, x: e.x, y: e.y - e.h / 2 };
  }

  function targetDistance(e, s) {
    return Math.hypot(e.x - s.x, e.y - e.h / 2 - s.y);
  }

  function targetInFront(e, s, tolerance) {
    // 允许贴身目标略微越过枪口，避免近战贴脸时瞬间丢失锁定。
    return (e.x - s.x) * player.facing >= -tolerance;
  }

  function updateAimTarget() {
    if (aimMode === 'off') {
      aimTarget = null;
      return;
    }

    const s = shoulder();

    // 保持当前目标，不因为另一个敌人“更近”就频繁换锁。
    if (aimTarget && !aimTarget.e.dead) {
      const e = aimTarget.e;
      const d = targetDistance(e, s);
      const frontOk = aimMode === 'full' || targetInFront(e, s, 90);
      const visible = los(s.x, s.y, e.x, e.y - e.h / 2);
      if (d > 700 || !frontOk || !visible) aimTarget = null;
    } else {
      aimTarget = null;
    }

    if (aimTarget) return;

    let best = null;
    let bestD = 1e9;
    for (const e of enemies) {
      if (e.dead) continue;
      const d = targetDistance(e, s);
      if (d > 620 || d >= bestD) continue;
      if (aimMode === 'assist' && !targetInFront(e, s, 24)) continue;
      if (!los(s.x, s.y, e.x, e.y - e.h / 2)) continue;
      bestD = d;
      best = targetPoint(e);
    }
    aimTarget = best;
  }

  function currentAimAngle(s) {
    if (aimTarget && !aimTarget.e.dead) {
      return Math.atan2(aimTarget.y - s.y, aimTarget.x - s.x);
    }
    return player.facing > 0 ? 0 : Math.PI;
  }

  function cycleAimMode() {
    if (state !== 'play') return;
    aimMode = aimMode === 'assist' ? 'full' : aimMode === 'full' ? 'off' : 'assist';
    aimTarget = null;
    const label = aimMode === 'assist'
      ? '辅助锁定：只锁前方，手动射击'
      : aimMode === 'full'
        ? '全自动：任意方向，步枪自动开火'
        : '索敌关闭：水平射击，手动开火';
    showToast(label);
  }

  // MK 等级只改伤害 / 弹丸数 / 爆炸半径，不改基础射速。
  function weaponDamage(w) {
    const mk = build.weaponMk[w] || 1;
    if (w === 'rifle') return mk;
    if (w === 'rail') return 2 + mk;
    if (w === 'grenade') return 1 + mk;
    return 1;
  }

  function mkTag(w) {
    const mk = build.weaponMk[w] || 1;
    return mk >= 3 ? ' MK III' : mk === 2 ? ' MK II' : '';
  }

  function shoot() {
    const p = player;
    const topdown = isTopdown();
    const s = topdown ? { x: p.x, y: p.y - p.h * 0.5 } : shoulder();
    const ang = topdown ? topdownAimAngle() : currentAimAngle(s);
    // 未寄出的信：每缺 1 格生命，射击间隔缩短 7%（最多 -30%）
    const missingHp = Math.max(0, player.maxHp - player.hp);
    const letterScale = build.relic === 'unsentLetter' ? Math.max(0.7, 1 - missingHp * 0.07) : 1;
    const cdScale = (p.surplus > 0 ? modStat('rollSurplus', 'scale', 0.92) : 1) * letterScale;
    // 双枪节奏：切枪后的前 N 发按倍率增伤
    const dmgMul = p.qdLeft > 0 ? 1 + (p.qdBonus || 0) : 1;
    if (p.qdLeft > 0) p.qdLeft -= 1;
    const echoReady = !!p.echoReady && build.relic === 'echoMag';
    p.echoReady = false;
    p.muzzle = 0.06;
    p.firePose = 0.16;

    if (weapon === 'rifle') {
      p.fireCd = 0.13 * cdScale;
      sfx('rifle');
      bullets.push({
        x: s.x + Math.cos(ang) * 30, y: s.y + Math.sin(ang) * 30,
        vx: Math.cos(ang) * 1280, vy: Math.sin(ang) * 1280,
        r: 4, life: 1.1, friendly: true, damage: weaponDamage('rifle') * dmgMul,
        grav: 0, color: '#d8fff7', weapon: 'rifle',
      });
      burst(s.x + Math.cos(ang) * 34, s.y + Math.sin(ang) * 34, '#d8fff7', 3, 90);
    } else if (weapon === 'shotgun') {
      p.fireCd = 0.55 * cdScale;
      ammo -= 1;
      sfx('shotgun');
      const spreadMax = 2 + (build.weaponMk.shotgun || 1);
      for (let i = -spreadMax; i <= spreadMax; i++) {
        const a = ang + i * 0.085 + rand(-0.015, 0.015);
        bullets.push({
          x: s.x + Math.cos(a) * 28, y: s.y + Math.sin(a) * 28,
          vx: Math.cos(a) * 1080, vy: Math.sin(a) * 1080,
          r: 3.5, life: 0.42, friendly: true, damage: dmgMul, grav: 0,
          color: '#ffe0a8', weapon: 'shotgun',
        });
      }
      shake = Math.max(shake, 4);
      if (ammo <= 0) {
        ammo = 0;
        weapon = 'rifle';
        showToast('散射弹药耗尽，切回步枪');
      }
    } else if (weapon === 'rail') {
      p.fireCd = 0.7 * cdScale;
      railAmmo -= 1;
      sfx('rail');
      // 穿钉：高伤、高速、可贯穿 3 个目标，但射速慢。
      bullets.push({
        x: s.x + Math.cos(ang) * 34, y: s.y + Math.sin(ang) * 34,
        vx: Math.cos(ang) * 2100, vy: Math.sin(ang) * 2100,
        r: 5, life: 0.9, friendly: true, damage: weaponDamage('rail') * dmgMul,
        grav: 0, color: '#9ad8ff', weapon: 'rail', pierce: 3,
      });
      burst(s.x + Math.cos(ang) * 38, s.y + Math.sin(ang) * 38, '#9ad8ff', 6, 150);
      shake = Math.max(shake, 6);
      if (railAmmo <= 0) {
        railAmmo = 0;
        if (weapon === 'rail') weapon = 'rifle';
        showToast('磁轨钉耗尽，切回步枪');
      }
    } else if (weapon === 'grenade') {
      p.fireCd = 0.9 * cdScale;
      grenadeAmmo -= 1;
      sfx('grenade');
      // 榴弹：抛物线飞行，落地 / 命中后范围爆炸。
      bullets.push({
        x: s.x + Math.cos(ang) * 26, y: s.y + Math.sin(ang) * 26,
        vx: Math.cos(ang) * 760, vy: Math.sin(ang) * 760 - 120,
        r: 7, life: 1.6, friendly: true, damage: weaponDamage('grenade') * dmgMul,
        grav: 900, color: '#ffb066', weapon: 'grenade',
        explode: { radius: 110 + (build.weaponMk.grenade || 1) * 20 },
      });
      if (grenadeAmmo <= 0) {
        grenadeAmmo = 0;
        weapon = 'rifle';
        showToast('榴弹耗尽，切回步枪');
      }
    }

    // 回声弹仓：切枪后的下一发追加一枚不耗弹的回声弹（随主弹伤害倍率，不吃弹药）
    if (echoReady) {
      p.echoCd = 6;
      bullets.push({
        x: s.x + Math.cos(ang) * 26, y: s.y + Math.sin(ang) * 26 + 8,
        vx: Math.cos(ang) * 1280, vy: Math.sin(ang) * 1280,
        r: 4, life: 1.0, friendly: true, damage: Math.max(1, weaponDamage(weapon) * dmgMul),
        grav: 0, color: '#a9eee3', weapon, echo: true,
      });
      burst(s.x + Math.cos(ang) * 30, s.y + Math.sin(ang) * 30 + 8, '#a9eee3', 5, 120);
    }
  }

  // 榴弹爆炸：对落点范围内的敌人与孢子囊结算伤害。
  function explodeAt(x, y, spec) {
    const radius = (spec && spec.radius) || 120;
    const damage = (spec && spec.damage) || 2;
    const inRange = b => Math.hypot((b.x + b.w / 2) - x, (b.y + b.h / 2) - y) <= radius + Math.max(b.w, b.h) * 0.4;
    for (const e of enemies) {
      if (e.dead || !inRange(ebox(e))) continue;
      e.hp -= damage;
      e.flash = 0.12;
      markEnemyHit(e, (e.x + e.w / 2) - x);
      if (e.hp <= 0) killEnemy(e, 'grenade');
    }
    for (const sp of spores) {
      if (sp.dead || !inRange(sporeBox(sp))) continue;
      sp.hp -= damage;
      sp.flash = 0.12;
      if (sp.hp <= 0) {
        sp.dead = true;
        burst(sp.x, sp.y - 40, '#b7e34a', 22, 240);
      }
    }
    burst(x, y, '#ffb066', 26, 300);
    burst(x, y, '#ffe8b0', 12, 200);
    shake = Math.max(shake, 9);
    sfx('explode');
  }

  // ---------- 敌人 ----------
  // 俯视关的敌人 AI：八方向追击 / 环绕 / 瞄准射击，全部走平面坐标。
  function enemyUpdateTopdown(e, dt) {
    const p = player;
    const cy = p.y - p.h / 2;
    const dx = p.x - e.x;
    const dy = cy - (e.y - e.h / 2);
    const dist = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);

    if (e.type === 'walker' || e.type === 'linkCell' || e.type === 'shieldTrooper') {
      const speed = e.type === 'walker' ? 96 : e.type === 'linkCell' ? 62 : 74;
      if (dist < 780) {
        e.x += Math.cos(ang) * speed * dt;
        e.y += Math.sin(ang) * speed * dt;
        pushOutOfBlocks(e);
      }
      e.shieldFace = dx >= 0 ? 1 : -1;
      if (overlapBox(ebox(e), pbox())) hurtPlayer(1);
      return;
    }

    if (e.type === 'spitter' || e.type === 'researcher' || e.type === 'turret') {
      e.cd -= dt;
      if (e.tele > 0) {
        e.tele -= dt;
        if (e.tele <= 0) topdownShot(e, ang);
      } else if (e.cd <= 0 && dist < 900) {
        e.tele = e.type === 'researcher' ? 0.45 : 0.7;
        e.cd = e.type === 'researcher' ? 1.6 : 2.2;
        sfx('enemyWarn');
      }
      return;
    }

    if (e.type === 'drone' || e.type === 'sniperDrone') {
      // 悬浮类保持中距离，横向绕行。
      const want = 320;
      const radial = dist > want ? 1 : -1;
      e.x += (Math.cos(ang) * radial * 70 + Math.cos(ang + Math.PI / 2) * Math.sin(elapsed * 1.4 + e.x) * 40) * dt;
      e.y += (Math.sin(ang) * radial * 70 + Math.sin(ang + Math.PI / 2) * Math.sin(elapsed * 1.4 + e.x) * 40) * dt;
      pushOutOfBlocks(e);
      e.cd -= dt;
      if (e.tele > 0) {
        e.tele -= dt;
        if (e.tele <= 0) topdownShot(e, ang);
      } else if (e.cd <= 0 && dist < 900) {
        e.tele = 0.9;
        e.cd = 2.4;
        sfx('enemyWarn');
      }
      return;
    }
  }

  // 俯视关的敌方弹：直线飞行，伤害按敌人类型区分。
  function topdownShot(e, ang) {
    const heavy = e.type === 'sniperDrone';
    const speed = heavy ? 760 : 420;
    bullets.push({
      x: e.x, y: e.y - e.h / 2,
      vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
      r: heavy ? 5 : 7, life: 3, friendly: false,
      damage: heavy ? 2 : 1, grav: 0, color: heavy ? '#ff9a6a' : '#b7e34a', acid: !heavy,
    });
    burst(e.x, e.y - e.h / 2, heavy ? '#ff9a6a' : '#b7e34a', 5, 100);
    sfx(heavy ? 'snipe' : 'enemyWarn');
  }

  // v0.53：敌人受击定格与后挫——命中后 0.04 秒姿态定格、向弹道方向轻微滑退；只影响表现，不改数值。
  function markEnemyHit(e, dirX) {
    if (!e || e.dead || e.type === 'boss') return;
    e.hitStop = 0.04;
    e.recoil = 1;
    e.recoilDir = sign(dirX || 1);
  }

  function enemyUpdate(e, dt) {
    if (e.dead) return;
    if (e.type === 'boss') { bossUpdate(e, dt); return; }
    e.flash = Math.max(0, e.flash - dt);
    if (e.hitStop > 0) e.hitStop = Math.max(0, e.hitStop - dt);
    if (e.recoil > 0) e.recoil = Math.max(0, e.recoil - dt * 9);
    if (isTopdown()) { enemyUpdateTopdown(e, dt); return; }
    const dx = player.x - e.x;
    const dist = Math.hypot(dx, player.y - e.y);
    const box = ebox(e);

    if (e.type === 'walker') {
      if (dist < 620 && los(e.x, e.y - e.h / 2, player.x, player.y - player.h / 2)) {
        e.x += sign(dx) * 74 * dt;
      }
      if (overlapBox(box, pbox())) hurtPlayer(1);
    }

    if (e.type === 'spitter' || e.type === 'researcher') {
      const quick = e.type === 'researcher';
      e.cd -= dt;
      if (e.tele > 0) {
        e.tele -= dt;
        if (e.tele <= 0) spit(e);
      } else if (e.cd <= 0 && dist < (quick ? 900 : 820) && los(e.x, e.y - e.h * 0.7, player.x, player.y - player.h * 0.6)) {
        e.tele = quick ? 0.5 : 0.65;
        e.cd = quick ? 1.5 : 2.4;
        sfx('enemyWarn');
      }
    }

    if (e.type === 'linkCell') {
      // 链接细胞：慢速高血的近战块，负责压缩走位空间。
      if (dist < 680 && los(e.x, e.y - e.h / 2, player.x, player.y - player.h / 2)) {
        e.x += sign(dx) * 48 * dt;
      }
      if (overlapBox(box, pbox())) hurtPlayer(1);
    }

    if (e.type === 'shieldTrooper') {
      // 公司安保：正面举盾顶上来，逼玩家绕后或换角度射击。
      e.shieldFace = sign(dx) || 1;
      if (dist < 620 && los(e.x, e.y - e.h / 2, player.x, player.y - player.h / 2)) {
        e.x += e.shieldFace * 54 * dt;
      }
      if (overlapBox(box, pbox())) hurtPlayer(1);
    }

    if (e.type === 'sniperDrone') {
      // 狙击无人机：拉开距离悬停，长预警后打一条高速弹道。
      e.bobT = (e.bobT || 0) + dt;
      if (e.baseY === undefined) e.baseY = e.y;
      e.y = lerp(e.y, e.baseY + Math.sin(e.bobT * 1.3) * 16, Math.min(1, dt * 2));
      const away = dx > 0 ? -1 : 1;
      e.x = lerp(e.x, clamp(player.x + away * 470, 60, levelWidth() - 60), Math.min(1, dt * 0.8));
      e.cd -= dt;
      if (e.tele > 0) {
        e.tele -= dt;
        if (e.tele <= 0) sniperShot(e);
      } else if (e.cd <= 0 && dist < 1100 && los(e.x, e.y, player.x, player.y - player.h * 0.5)) {
        e.tele = 1.1;
        e.cd = 2.6;
        sfx('enemyWarn');
      }
      if (overlapBox(box, pbox())) hurtPlayer(1);
    }

    if (e.type === 'drone') {
      // 悬浮警戒球：缓慢贴向玩家高度，在中距离点射。
      e.bobT = (e.bobT || 0) + dt;
      const targetY = player.y - 200 + Math.sin(e.bobT * 1.6) * 24;
      e.y = lerp(e.y, targetY, Math.min(1, dt * 1.6));
      if (Math.abs(dx) > 140) e.x += sign(dx) * 70 * dt;
      e.cd -= dt;
      if (e.tele > 0) {
        e.tele -= dt;
        if (e.tele <= 0) droneShot(e);
      } else if (e.cd <= 0 && dist < 780 && los(e.x, e.y - e.h / 2, player.x, player.y - player.h / 2)) {
        e.tele = 0.45;
        e.cd = 2.2;
        sfx('enemyWarn');
      }
      if (overlapBox(box, pbox())) hurtPlayer(1);
    }

    if (e.type === 'turret') {
      // 精英哨戒炮：预警结束后打一轮三连发。
      if (e.burstLeft > 0) {
        e.burstCd -= dt;
        if (e.burstCd <= 0) {
          turretShot(e);
          e.burstLeft -= 1;
          e.burstCd = 0.11;
        }
      }
      e.cd -= dt;
      if (e.tele > 0) {
        e.tele -= dt;
        if (e.tele <= 0) {
          if (e.elite) {
            e.burstLeft = 3;
            e.burstCd = 0;
          } else {
            turretShot(e);
          }
        }
      } else if (e.cd <= 0 && dist < 860 && los(e.x, e.y - e.h * 0.6, player.x, player.y - player.h * 0.6)) {
        e.tele = 0.5;
        e.cd = 1.9;
        sfx('enemyWarn');
      }
    }
  }

  function spit(e) {
    const vx = clamp((player.x - e.x) / 1.05, -280, 280);
    bullets.push({
      x: e.x, y: e.y - e.h * 0.72,
      vx, vy: -430, r: 9, life: 4, friendly: false, damage: 1, grav: 1100, color: '#b7e34a', acid: true,
    });
    burst(e.x, e.y - e.h * 0.72, '#b7e34a', 5, 90);
  }

  function turretShot(e) {
    const dir = sign(player.x - e.x);
    bullets.push({
      x: e.x + dir * 26, y: e.y - e.h * 0.62,
      vx: dir * 520, vy: 0, r: 6, life: 3, friendly: false, damage: 1, grav: 0, color: '#ff7a5c',
    });
    burst(e.x + dir * 26, e.y - e.h * 0.62, '#ff7a5c', 4, 80);
  }

  // 狙击无人机：高速直线弹，命中扣 2 格，靠预警和位移躲。
  function sniperShot(e) {
    const tx = player.x;
    const ty = player.y - player.h * 0.5;
    const d = Math.max(1, Math.hypot(tx - e.x, ty - e.y));
    bullets.push({
      x: e.x, y: e.y,
      vx: ((tx - e.x) / d) * 1700, vy: ((ty - e.y) / d) * 1700,
      r: 5, life: 2, friendly: false, damage: 2, grav: 0, color: '#ff9a6a',
    });
    burst(e.x, e.y, '#ff9a6a', 6, 130);
    sfx('snipe');
  }

  function droneShot(e) {    const tx = player.x;
    const ty = player.y - player.h * 0.5;
    const d = Math.max(1, Math.hypot(tx - e.x, ty - e.y));
    bullets.push({
      x: e.x, y: e.y,
      vx: ((tx - e.x) / d) * 420, vy: ((ty - e.y) / d) * 420,
      r: 7, life: 3.2, friendly: false, damage: 1, grav: 0, color: '#a9eee3',
    });
    burst(e.x, e.y, '#a9eee3', 5, 90);
  }

  function hurtPlayer(n) {
    if (state !== 'play') return;
    if (player.invuln > 0) return;
    if (player.rollTime > 0.20 && player.rollTime < 0.44) return;

    // 护盾涂层：抵挡一次伤害并给短暂无敌
    if (player.shield > 0) {
      player.shield -= 1;
      player.invuln = 0.9;
      shake = Math.max(shake, 7);
      if (settings.flash) screenFlash = 0.12;
      burst(player.x, player.y - player.h * 0.55, '#7dd3ff', 20, 220);
      sfx('overheat');
      showToast('护盾涂层：抵挡一次伤害');
      return;
    }

    let dmg = n;
    // 硬核：任何命中都直接倒地，护盾类改件只影响普通难度。
    if (isHardcore()) dmg = player.hp;
    // 险境直觉：受击后开出一个 2 秒窗口，窗口内的下一次伤害按等级减免。
    const guardReduce = modStat('dangerInstinct', 'reduce', 0);
    if (guardReduce > 0 && player.guardWindow > 0 && !isHardcore()) {
      dmg = Math.max(0, dmg - guardReduce);
      player.guardWindow = 0;
      if (dmg === 0) showToast('险境直觉：吸收 ' + guardReduce + ' 点伤害');
    }

    player.hp -= dmg;
    player.invuln = 1.1;
    player.hurtT = 0.24;
    shake = Math.max(shake, 13);
    if (settings.flash) screenFlash = 0.2;
    if (bossArena.active && !bossArena.cleared) bossFightHits += 1;
    sfx('hurt');
    buzz(35);
    // 只剩一格血时补一声心跳，提醒玩家进入危险区间
    if (!isHardcore() && player.hp === 1) sfx('lowHealth');
    burst(player.x, player.y - player.h * 0.6, '#ff8a6a', 10, 210);

    const guardCd = modStat('dangerInstinct', 'cd', 0);
    if (guardCd > 0 && player.guardCd <= 0) {
      player.guardCd = guardCd;
      player.guardWindow = 2;
    }

    if (player.hp <= 0) {
      // 空白身份牌：每关一次，致命伤害后原地以 2 格生命复起（硬核难度不生效）
      if (build.relic === 'blankTag' && !blankTagUsed && !isHardcore()) {
        blankTagUsed = true;
        player.hp = 2;
        player.hurtT = 0;
        player.invuln = 1.8;
        if (settings.flash) screenFlash = 0.25;
        shake = Math.max(shake, 10);
        burst(player.x, player.y - player.h * 0.6, '#57d0c3', 26, 260);
        sfx('overheat');
        showToast('空白身份牌：挡下致命伤害 · 原地复起 2 格');
        return;
      }
      player.hp = 0;
      if (isHardcore()) lives = Math.max(0, lives - 1);
      state = 'dead';
      deadTimer = 1.1;
    }
  }

  function anyCheckpoint() {
    return checkpoints.some(c => c.active);
  }

  function lastCheckpoint() {
    const active = checkpoints.filter(c => c.active);
    return active.length ? active[active.length - 1] : null;
  }

  function respawn() {
    const cp = lastCheckpoint();
    deaths += 1;
    save.stats.downs += 1;
    saveGame();
    // 硬核：命数耗尽就停在结算页，不再回场。
    if (isHardcore() && lives <= 0) {
      state = 'gameover';
      sfx('gameover');
      clearRun();
      return;
    }
    player.x = cp ? cp.x : LEVEL_1.spawn.x;
    player.y = LEVEL_1.spawn.y;
    player.vx = 0;
    player.vy = 0;
    player.hp = player.maxHp;
    player.invuln = bossArena.active && !bossArena.cleared ? 2.0 : 1.5;
    player.rollTime = 0;
    applyStance('stand');
    bullets = bullets.filter(b => b.friendly);
    beams = [];
    hazards = [];
    // 重生时回收信标并清空支援冷却，避免倒地后还要等冷却
    beacon = null;
    player.supportCd = 0;
    for (const m of enemies) if (m.minion) m.dead = true;
    if (boss) boss.pendingSweep = null;
    state = 'play';
    showToast(cp ? '从检查点重新连接' : '重新连接');
  }

  // ---------- 碰撞 ----------
  function collidePlayer(dt) {
    const p = player;
    p.x += p.vx * dt;
    for (const b of blocks) {
      if (overlapBox(pbox(), b)) {
        if (p.vx > 0) p.x = b.x - p.w / 2;
        else if (p.vx < 0) p.x = b.x + b.w + p.w / 2;
        p.vx = 0;
      }
    }

    const prevBottom = p.y;
    p.vy += GRAV * dt;
    p.vy = Math.min(p.vy, 1700);
    p.y += p.vy * dt;
    p.onGround = false;

    for (const b of blocks) {
      if (overlapBox(pbox(), b)) {
        if (p.vy > 0) {
          const impact = p.vy;
          p.y = b.y;
          p.vy = 0;
          p.onGround = true;
          if (impact > 620) sfx('land');
        } else if (p.vy < 0) {
          p.y = b.y + b.h + p.h;
          p.vy = 0;
        }
      }
    }

    for (const pl of platforms) {
      if (p.vy >= 0 && prevBottom <= pl.y + 2 && p.y >= pl.y && p.x + p.w / 2 > pl.x && p.x - p.w / 2 < pl.x + pl.w) {
        const impact = p.vy;
        p.y = pl.y;
        p.x += pl.dx;
        p.vy = 0;
        p.onGround = true;
        if (impact > 620) sfx('land');
      }
    }

    p.x = clamp(p.x, 30, levelWidth() - 30);
    if (bossArena.active && !bossArena.cleared) {
      p.x = clamp(p.x, bossArena.left, bossArena.right);
    }
    if (p.y > H + 160) {
      hurtPlayer(5);
      p.y = GROUND_Y;
      p.vy = 0;
    }
  }

  // ---------- 更新 ----------
  function update(dt) {
    pollGamepad();
    pollPadCapture();
    elapsed += dt;
    // 结局页的逐行浮现计时：只在刚进入结局时归零
    if (state === 'ending' && prevState !== 'ending') endingT = 0;
    if (state === 'ending') endingT += dt;
    prevState = state;
    updateCinema(dt);
    toastT = Math.max(0, toastT - dt);
    shake = Math.max(0, shake - dt * 45);
    screenFlash = Math.max(0, screenFlash - dt * 1.6);
    platformShake = Math.max(0, platformShake - dt);
    // 死亡演出与 Boss 过载计时在状态分支之前推进，倒地 / 通关过程中也会播完
    if (corpses.length) {
      for (const c of corpses) c.t += dt;
      if (corpses.some(c => c.t >= c.dur)) corpses = corpses.filter(c => c.t < c.dur);
    }
    if (bossDeath) {
      bossDeath.t += dt;
      if (bossDeath.t >= bossDeath.dur) bossDeath = null;
    }
    briefingT = Math.max(0, briefingT - dt);
    musicUpdate(dt);

    if (state === 'win') return;
    if (state === 'dead') {
      deadTimer -= dt;
      if (deadTimer <= 0) respawn();
      updateParticles(dt);
      return;
    }
    if (state !== 'play') return;
    // v0.55：切到非步枪武器时按需拉取该武器的动作图集（只请求一次）
    if (weapon !== 'rifle') ensureHeroWeaponArt(weapon);
    if (bossReward) {
      // 三选一面板期间冻结玩法与通关倒计时，只让粒子 / 过载演出播完
      updateParticles(dt);
      return;
    }

    const p = player;
    if (p.x > runFarthest) runFarthest = p.x;
    p.invuln = Math.max(0, p.invuln - dt);
    p.fireCd = Math.max(0, p.fireCd - dt);
    p.rollCd = Math.max(0, p.rollCd - dt);
    p.stanceCd = Math.max(0, p.stanceCd - dt);
    p.muzzle = Math.max(0, p.muzzle - dt);
    p.firePose = Math.max(0, p.firePose - dt);
    p.hurtT = Math.max(0, p.hurtT - dt);
    p.surplus = Math.max(0, p.surplus - dt);
    p.echoCd = Math.max(0, p.echoCd - dt);
    p.guardWindow = Math.max(0, p.guardWindow - dt);
    p.guardCd = Math.max(0, p.guardCd - dt);
    p.supportCd = Math.max(0, p.supportCd - dt);
    // 救援信标：持续计时 + 每 0.75 秒脉冲，到时自动回收
    if (beacon) {
      beacon.t -= dt;
      beacon.pulseT -= dt;
      if (beacon.pulseT <= 0) {
        beacon.pulseT = 0.75;
        beaconPulse();
      }
      if (beacon.t <= 0) {
        burst(beacon.x, isTopdown() ? beacon.y : beacon.y - 36, '#7dffb0', 16, 160);
        beacon = null;
      }
    }
    jumpBuffer = Math.max(0, jumpBuffer - dt);
    manualFire = Math.max(0, manualFire - dt);

    // 俯视关走独立的移动与镜头分支，重力、平台、水位都不参与。
    if (isTopdown()) {
      updateTopdown(dt);
      return;
    }

    if (p.onGround) p.coyote = 0.1;
    else p.coyote = Math.max(0, p.coyote - dt);

    if (jumpBuffer > 0 && (p.onGround || p.coyote > 0) && p.rollTime <= 0) {
      tryJump();
      jumpBuffer = 0;
    }

    if (p.rollTime > 0) {
      p.rollTime -= dt;
      p.vx = p.rollDir * PLAYER.rollSpeed;
      if (p.rollTime <= 0) {
        const want = p.preStance;
        if (want === 'stand' && !canFit(PLAYER.hStand)) applyStance(canFit(PLAYER.hCrouch) ? 'crouch' : 'prone');
        else applyStance(want);
        if (modTier('rollSurplus')) p.surplus = 1.5;
      }
    } else {
      let ax = 0;
      if (keys.left) ax -= 1;
      if (keys.right) ax += 1;
      if (padMoveX) ax += padMoveX;
      if (joy.active) ax += joy.dx;
      ax = clamp(ax, -1, 1);
      if (Math.abs(ax) > 0.12) p.facing = sign(ax);
      const base = p.stance === 'stand' ? PLAYER.speed : p.stance === 'crouch' ? PLAYER.crouchSpeed : PLAYER.proneSpeed;
      const sp = inWater() ? base * 0.6 : base;
      p.vx = ax * sp;
    }

    updatePlatforms(dt);
    collidePlayer(dt);
    updateAimTarget();

    // 积水段：涨潮时持续减速并周期性掉血。
    if (inWater()) {
      waterTick -= dt;
      if (waterTick <= 0) {
        waterTick = 1.4;
        hurtPlayer(1);
        showToast('积水带电 · 尽快离开水位段');
      }
    } else {
      waterTick = 0;
    }

    // 孢子囊：挡路物，贴着走会持续吃伤害，打爆后消失。
    for (const sp of spores) {
      if (sp.dead) continue;
      sp.flash = Math.max(0, sp.flash - dt);
      if (overlapBox(sporeBox(sp), pbox())) hurtPlayer(1);
    }

    // 默认辅助模式不开火；只有旧版全自动模式允许步枪自动射击。
    const autoShoot = aimMode === 'full' && weapon === 'rifle';
    if ((autoShoot || keys.fire || manualFire > 0 || touchFireHeld || padFireHeld) && p.fireCd <= 0 && p.rollTime <= 0) shoot();

    for (const e of enemies) enemyUpdate(e, dt);

    updateCheckpoints();
    updateHints();
    triggerBossIfNeeded();

    const lvNow = currentLevel();
    // 无 Boss 或 Boss 已清空的关卡：抵达出口才完成本关。
    if (lvNow.exitX && (!lvNow.bossKind || bossArena.cleared) && winTimer <= 0 && p.x > lvNow.exitX) {
      winTimer = 1.2;
      showToast('收容区出口已开启 · 区域清理完成');
      sfx('checkpoint');
    }

    // 激光栅栏：开启时触碰到就扣血。
    for (const l of (lvNow.lasers || [])) {
      if (laserPhase(l) !== 'on') continue;
      if (overlapBox({ x: l.x - 4, y: l.y1, w: 8, h: l.y2 - l.y1 }, pbox())) {
        hurtPlayer(1);
        break;
      }
    }

    if (winTimer > 0) {
      winTimer -= dt;
      if (winTimer <= 0) {
        if (levelIndex >= LEVELS.length - 1) ensureEndingArt();
        state = levelIndex >= LEVELS.length - 1 ? 'ending' : 'win';
        sfx('victory');
        recordWin();
        // 打完最后一关，这局的续关快照就完成了
        if (levelIndex >= LEVELS.length - 1) clearRun();
      }
    }

    // 拾取
    for (const it of pickups) {
      if (it.taken) continue;
      if (Math.abs(p.x - it.x) < 46 && Math.abs(p.y - it.y) < 100) collectPickup(it);
    }
    // 回声档案：每关检查点附近一份
    for (const lg of logs) {
      if (lg.taken) continue;
      if (Math.abs(p.x - lg.x) < 46 && Math.abs(p.y - lg.y) < 110) collectLog(lg);
    }

    updateBeams(dt);
    updateHazards(dt);
    updateBullets(dt);
    updateParticles(dt);

    if (bossArena.active && !bossArena.cleared) {
      camera.x = lerp(camera.x, bossArena.cameraX, Math.min(1, dt * 5));
    } else {
      const tx = clamp(p.x - W * 0.42, 0, levelWidth() - W);
      camera.x = lerp(camera.x, tx, Math.min(1, dt * 6));
    }
  }

  function updateCheckpoints() {
    const p = player;
    for (const cp of checkpoints) {
      if (cp.active) continue;
      const near = isTopdown()
        ? Math.hypot(p.x - cp.x, (p.y - p.h / 2) - (cp.y || GROUND_Y)) < 74
        : Math.abs(p.x - cp.x) < 55 && Math.abs(p.y - GROUND_Y) < 120;
      if (!near) continue;
      cp.active = true;
      p.hp = p.maxHp;
      addWeaponAmmo('shotgun', WEAPONS.shotgun.pickup);
      addWeaponAmmo('rail', WEAPONS.rail.pickup);
      addWeaponAmmo('grenade', WEAPONS.grenade.pickup);
      showToast('检查点已激活 · 生命与弹药补满');
      sfx('checkpoint');
      recordProgress();
      save.progress.checkpoints = Math.max(save.progress.checkpoints, checkpoints.filter(c => c.active).length);
      // 顺手更新中途续关快照：下次直接从“上一个点亮的检查点”续上
      snapshotRun(checkpoints.indexOf(cp));
      burst(cp.x, isTopdown() ? (cp.y || GROUND_Y) - 24 : GROUND_Y - 70, '#e8843c', 18, 180);
    }
  }

  function triggerBossIfNeeded() {
    const lv = currentLevel();
    if (!lv.bossKind || bossArena.active) return;
    const p = player;
    const reached = isTopdown()
      ? p.x > lv.arena.left && (p.y - p.h / 2) > bossArena.top && (p.y - p.h / 2) < bossArena.bottom
      : p.x > lv.arena.left - 20;
    if (!reached) return;
    bossArena.active = true;
    bossArena.cleared = false;
    spawnBoss();
    shake = Math.max(shake, 11);
    showToast('警告：' + lv.bossName);
  }

  // ---------- 俯视关 ----------
  // 任意实体都按“x 居中、y 为下缘”的盒模型处理，贴墙时沿最小重叠方向推出。
  function pushOutOfBlocks(ent) {
    for (const b of blocks) {
      const box = ebox(ent);
      if (!overlapBox(box, b)) continue;
      const left = box.x + box.w - b.x;
      const right = b.x + b.w - box.x;
      const top = box.y + box.h - b.y;
      const bottom = b.y + b.h - box.y;
      const m = Math.min(left, right, top, bottom);
      if (m === left) ent.x = b.x - ent.w / 2;
      else if (m === right) ent.x = b.x + b.w + ent.w / 2;
      else if (m === top) ent.y = b.y;
      else ent.y = b.y + b.h + ent.h;
    }
  }

  function collidePlayerTopdown(dt) {
    const p = player;
    p.x = clamp(p.x + p.vx * dt, p.w / 2, levelWidth() - p.w / 2);
    p.y = clamp(p.y + p.vy * dt, p.h, levelHeight());
    pushOutOfBlocks(p);
    p.onGround = true;
  }

  function topdownAimAngle() {
    if (aimTarget && !aimTarget.e.dead) {
      return Math.atan2(aimTarget.y - (player.y - player.h / 2), aimTarget.x - player.x);
    }
    return player.moveAngle === undefined ? 0 : player.moveAngle;
  }

  function updateAimTargetTopdown() {
    if (aimMode === 'off') {
      aimTarget = null;
      return;
    }
    const cy = player.y - player.h / 2;
    if (aimTarget && !aimTarget.e.dead) {
      const e = aimTarget.e;
      if (Math.hypot(e.x - player.x, e.y - e.h / 2 - cy) > 640) aimTarget = null;
    }
    if (aimTarget) return;
    let best = null;
    let bestD = 640;
    for (const e of enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - player.x, e.y - e.h / 2 - cy);
      if (d < bestD) { bestD = d; best = e; }
    }
    aimTarget = best ? targetPoint(best) : null;
  }

  function updateTopdownCamera(dt) {
    const tx = clamp(player.x - W / 2, 0, Math.max(0, levelWidth() - W));
    const ty = clamp(player.y - H / 2, 0, Math.max(0, levelHeight() - H));
    camera.x = lerp(camera.x, tx, Math.min(1, dt * 6));
    camera.y = lerp(camera.y, ty, Math.min(1, dt * 6));
  }

  function updateTopdown(dt) {
    const p = player;
    let ax = 0;
    let ay = 0;
    if (keys.left) ax -= 1;
    if (keys.right) ax += 1;
    if (keys.up) ay -= 1;
    if (keys.down) ay += 1;
    if (padMoveX) ax += padMoveX;
    if (padMoveY) ay += padMoveY;
    if (joy.active) { ax += joy.dx; ay += joy.dy; }
    const len = Math.hypot(ax, ay);
    if (len > 1) { ax /= len; ay /= len; }
    if (Math.hypot(ax, ay) > 0.12) {
      p.facing = ax >= 0 ? 1 : -1;
      p.moveAngle = Math.atan2(ay, ax);
    }

    if (p.rollTime > 0) {
      p.rollTime -= dt;
      p.vx = Math.cos(p.rollAngle) * PLAYER.rollSpeed * 1.1;
      p.vy = Math.sin(p.rollAngle) * PLAYER.rollSpeed * 1.1;
      if (p.rollTime <= 0) {
        p.vx = 0;
        p.vy = 0;
        if (modTier('rollSurplus')) p.surplus = 1.5;
      }
    } else {
      p.vx = ax * PLAYER.speed * 0.86;
      p.vy = ay * PLAYER.speed * 0.86;
    }

    collidePlayerTopdown(dt);
    // 俯视关拾取：按平面距离结算（此前俯视关的补给拿不到，v0.34 一并补上）
    for (const it of pickups) {
      if (it.taken) continue;
      if (Math.hypot(p.x - it.x, p.y - it.y) < 48) collectPickup(it);
    }
    for (const lg of logs) {
      if (lg.taken) continue;
      if (Math.hypot(p.x - lg.x, p.y - lg.y) < 52) collectLog(lg);
    }
    updateAimTargetTopdown();
    if (p.x > runFarthest) runFarthest = p.x;

    const autoShoot = aimMode === 'full' && weapon === 'rifle';
    if ((autoShoot || keys.fire || manualFire > 0 || touchFireHeld || padFireHeld) && p.fireCd <= 0 && p.rollTime <= 0) shoot();

    for (const e of enemies) enemyUpdate(e, dt);

    updateCheckpoints();
    updateHints();
    triggerBossIfNeeded();
    updateHazards(dt);
    updateBullets(dt);
    updateParticles(dt);
    updateTopdownCamera(dt);

    if (winTimer > 0) {
      winTimer -= dt;
      if (winTimer <= 0) {
        if (levelIndex >= LEVELS.length - 1) ensureEndingArt();
        state = levelIndex >= LEVELS.length - 1 ? 'ending' : 'win';
        sfx('victory');
        recordWin();
        // 打完最后一关，这局的续关快照就完成了
        if (levelIndex >= LEVELS.length - 1) clearRun();
      }
    }
  }

  function updateHints() {
    const hints = [
      { x: 60, key: 'move', text: 'A / D 移动，右下摇杆也可移动' },
      { x: 300, key: 'jump', text: 'Space 跳跃；跳跃可以躲开低位横扫' },
      { x: 560, key: 'roll', text: 'Shift 翻滚，中段短暂无敌' },
      { x: 850, key: 'crouch', text: 'S 蹲下，低矮通道必须蹲着过' },
      { x: 1180, key: 'fire', text: '按 J 开火；辅助锁定只锁前方' },
      { x: 1600, key: 'checkpoint', text: '检查点会补满生命与特殊弹药' },
      { x: 2800, key: 'elite', text: '精英哨戒炮守着一件改件，清空后靠近交互开启' },
      { x: 3280, key: 'boss', text: '前方有大型感染信号，先整备' },
    ];
    for (const h of hints) {
      if (!hintsShown[h.key] && player.x > h.x) {
        hintsShown[h.key] = true;
        showToast(h.text);
      }
    }
  }

  // 命中结算：有贯穿次数就保留子弹并记录已打中的目标，否则命中即销毁。
  function consumeHit(b, e) {
    if (b.pierce > 0) {
      b.pierce -= 1;
      if (!b.hitList) b.hitList = [];
      b.hitList.push(e);
      return false;
    }
    b.dead = true;
    return true;
  }

  // 统一的敌人死亡结算：回收弹仓、精英掉落、Boss 通关都在这里。
  // 普通敌人掉落（v0.37）：概率掉弹药 / 急救喷雾 / 护盾涂层，连续 6 杀未掉必出一次保底。
  function maybeDropPickup(e) {
    if (e.type === 'boss' || e.elite) return;
    dropPity += 1;
    let type = null;
    const r = Math.random();
    if (dropPity >= 6) {
      type = player.hp <= 2 ? 'health' : (Math.random() < 0.72 ? 'ammo' : 'shield');
    } else if (r < 0.20) {
      type = 'ammo';
    } else if (r < 0.27) {
      type = player.hp <= 3 ? 'health' : 'ammo';
    } else if (r < 0.32) {
      type = 'shield';
    }
    if (!type) return;
    dropPity = 0;
    pickups.push({
      x: e.x + e.w / 2,
      y: isTopdown() ? e.y : GROUND_Y,
      type, taken: false, dropped: true,
    });
  }

  // 敌人死亡演出（v0.40）：记录一份尸体快照交给 drawCorpses() 播放切片解体，不参与任何判定。
  // 颜色按敌人类型区分冲击环与断口光，Boss 单独走 bossDeath 过载演出。
  const CORPSE_COLOR = {
    walker: '#b7e34a', spitter: '#b7e34a', researcher: '#b7e34a', linkCell: '#8fd35a',
    drone: '#57d0c3', sniperDrone: '#57d0c3', turret: '#ff9a6a', shieldTrooper: '#c9d2c6',
  };
  const CORPSE_LIMIT = 24;

  function spawnCorpse(e) {
    const dir = player && player.x < e.x ? 1 : -1;
    corpses.push({
      type: e.type, x: e.x, y: e.y, w: e.w, h: e.h,
      facing: e.facing || dir, dir, elite: !!e.elite, minion: !!e.minion,
      t: 0, dur: e.elite ? 0.86 : e.minion ? 0.42 : 0.54,
      seed: (corpses.length * 1.7 + Math.abs(e.x) * 0.013) % 6.283,
      td: isTopdown(),
    });
    if (corpses.length > CORPSE_LIMIT) corpses.splice(0, corpses.length - CORPSE_LIMIT);
  }

  function killEnemy(e, sourceWeapon) {
    if (e.dead) return;
    e.dead = true;
    maybeDropPickup(e);
    if (overloadTarget === e) {
      overloadTarget = null;
      overloadHits = 0;
    }
    sfx('enemyDeath');
    burst(e.x, e.y - e.h / 2, e.type === 'turret' ? '#ff9a6a' : e.type === 'boss' ? '#57d0c3' : '#b7e34a',
      e.type === 'boss' ? 40 : 18, e.type === 'boss' ? 320 : 220);
    shake = Math.max(shake, e.type === 'boss' ? 13 : 5);
    if (e.type === 'boss') {
      bossDeath = { kind: e.bossKind || 'resonator', x: e.x, y: e.y, w: e.w, h: e.h, t: 0, dur: 1.7 };
      screenFlash = Math.max(screenFlash, 0.38);
      buzz(60);
    } else {
      spawnCorpse(e);
    }

    // 回收弹仓：特殊武器累计击杀一定数量返还 1 发，阈值随改件等级下降。
    const recycleTier = modTier('recycleMag');
    if (recycleTier && sourceWeapon && sourceWeapon !== 'rifle' && !e.minion) {
      const need = modStat('recycleMag', 'kills', RECYCLE_MAG_KILLS);
      build.kills += 1;
      if (build.kills >= need) {
        build.kills -= need;
        const gained = addWeaponAmmo(sourceWeapon, 1);
        if (gained > 0) showToast('回收弹仓：返还 1 发' + weaponName(sourceWeapon) + '弹药');
      }
    }

    if (e.type === 'turret' && e.elite && !rewardNode) {
      rewardNode = { x: e.x, y: GROUND_Y, opened: false };
      showToast('精英哨戒炮已清空 · 改件容器落地');
    }

    if (e.type === 'boss') {
      bossArena.cleared = true;
      beams = [];
      hazards = [];
      for (const m of enemies) if (m.minion) m.dead = true;
      // v0.48：击破 Boss 不再直接升级当前武器，改为三选一强化面板，选完才开始通关倒计时
      bossReward = buildBossRewardOptions();
      bossRewardIndex = 0;
      showToast(currentLevel().bossName + ' 已沉默 · 选择一项强化');
      unlockAchievement('firstBlood');
      if (bossFightHits === 0) unlockAchievement('flawlessBoss');
    }
  }

  function updateBullets(dt) {
    trimOldest(bullets, MAX_BULLETS);
    for (const b of bullets) {
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += b.grav * dt;

      if (b.life <= 0 || b.x < -80 || b.x > levelWidth() + 80 || b.y > H + 120) {
        b.dead = true;
        if (b.explode) explodeAt(b.x, b.y, b.explode);
        continue;
      }

      let hitWall = false;
      for (const bl of blocks) {
        if (pointInRect(b.x, b.y, bl)) { hitWall = true; break; }
      }
      if (hitWall) {
        b.dead = true;
        if (b.explode) explodeAt(b.x, b.y, b.explode);
        else burst(b.x, b.y, b.color, 3, 80);
        continue;
      }

      if (b.friendly) {
        // 孢子囊会挡子弹，打爆后通道才安全。
        let hitSpore = false;
        for (const sp of spores) {
          if (sp.dead) continue;
          if (pointInRect(b.x, b.y, sporeBox(sp))) {
            b.dead = true;
            hitSpore = true;
            sp.hp -= b.damage;
            sp.flash = 0.12;
            burst(b.x, b.y, '#b7e34a', 5, 110);
            sfx('hitFlesh');
            if (sp.hp <= 0) {
              sp.dead = true;
              burst(sp.x, sp.y - 40, '#b7e34a', 22, 240);
              shake = Math.max(shake, 6);
              showToast('孢子囊破裂 · 通道清理');
              sfx('enemyDeath');
            }
            break;
          }
        }
        if (hitSpore) { if (b.explode) explodeAt(b.x, b.y, b.explode); continue; }

        for (const e of enemies) {
          if (e.dead) continue;
          // 贯穿弹打过的目标记在 hitList 里，避免同一发子弹反复命中同一个敌人。
          if (b.hitList && b.hitList.includes(e)) continue;

          // 多臂实验体的手臂判定盒伸在机体两侧，先单独判定。
          if (e.type === 'boss' && e.bossKind === 'multiarm' && e.arms) {
            const arm = e.arms.find(a => !a.dead && pointInRect(b.x, b.y, armBox(e, a)));
            if (arm) {
              arm.hp -= b.damage;
              arm.flash = 0.12;
              if (!consumeHit(b, e) && b.explode) explodeAt(b.x, b.y, b.explode);
              burst(b.x, b.y, '#d8b48a', 6, 140);
              sfx('hitShell');
              if (arm.hp <= 0) {
                arm.dead = true;
                burst(e.x + arm.side * 100, e.y - 120, '#d8b48a', 22, 260);
                shake = Math.max(shake, 8);
                if (e.arms.every(a => a.dead)) {
                  e.stagger = 1.6;
                  e.vulnerable = 2;
                  e.action = 'idle';
                  e.actionT = 1.2;
                  showToast('双臂断裂 · 核心完全暴露');
                  sfx('phase');
                } else {
                  showToast('手臂断裂 · 再拆另一条');
                }
              }
              if (b.dead) break;
              continue;
            }
          }

          if (pointInRect(b.x, b.y, ebox(e))) {
            let dmg = b.damage;
            if (e.type === 'shieldTrooper') {
              // 盾牌永远朝向玩家：正面来弹只掉 1 点，绕后或高处射击吃满伤害。
              const fromFront = b.vx * (e.shieldFace || 1) < 0;
              const fromAbove = b.y < e.y - e.h + 20;
              if (fromFront && !fromAbove) dmg = 1;
            }
            if (e.type === 'boss') {
              if (e.bossKind === 'multiarm' && armsAlive(e)) {
                // 双臂都在时本体只吃 25%；拆掉一条后压力转移，本体提升到 50%。
                const alive = e.arms.filter(a => !a.dead).length;
                dmg = Math.max(1, Math.round(dmg * (alive >= 2 ? 0.25 : 0.5)));
              } else if (e.bossKind === 'gatekeeper') {
                // 只有收起护盾的一侧吃满伤害，另一侧被装甲挡掉大半。
                const hitSide = b.x < e.x ? -1 : 1;
                if (hitSide !== e.exposedSide) {
                  dmg = Math.max(1, Math.round(dmg * 0.25));
                } else {
                  dmg = e.vulnerable > 0 ? dmg + 2 : Math.max(dmg, 2);
                }
              } else if (e.bossKind === 'hatchery') {
                // 外壳很硬，只有正中的发光核心吃满伤害。
                const dc = Math.hypot(b.x - e.x, b.y - (e.y - e.h / 2));
                if (dc <= 100) dmg = e.vulnerable > 0 ? dmg + 2 : Math.max(dmg, 2);
                else dmg = Math.max(1, Math.round(dmg * 0.4));
              } else {
                // 子弹先撞到外壳，按命中高度判断是否打中胸口核心。
                const coreY = bossCoreY(e);
                const band = e.vulnerable > 0 ? 54 : 40;
                if (Math.abs(b.y - coreY) < band) {
                  dmg = e.vulnerable > 0 ? 3 : 2;
                }
              }
            }
            // 弱点过载：连续命中同一目标累计到阈值后，这一击追加额外伤害
            let overloaded = false;
            if (modTier('weakOverload')) {
              if (overloadTarget !== e) {
                overloadTarget = e;
                overloadHits = 0;
              }
              overloadHits += 1;
              const need = modStat('weakOverload', 'need', 6);
              if (overloadHits >= need) {
                overloadHits = 0;
                const bonus = modStat('weakOverload', 'bonus', 2);
                dmg += bonus;
                overloaded = true;
              }
            }
            e.hp -= dmg;
            e.flash = 0.12;
            markEnemyHit(e, b.vx || ((e.x + e.w / 2) - b.x));
            consumeHit(b, e);
            burst(b.x, b.y, overloaded ? '#ffb066' : '#fff4d0', overloaded ? 10 : 4, overloaded ? 180 : 120);
            sfx(e.type === 'boss' || e.type === 'turret' ? 'hitShell' : 'hitFlesh');
            if (overloaded) {
              shake = Math.max(shake, 4);
              showToast('弱点过载：追加 +' + modStat('weakOverload', 'bonus', 2) + ' 伤害');
            }
            if (e.hp <= 0) killEnemy(e, b.weapon);
            if (b.explode) explodeAt(b.x, b.y, b.explode);
            if (b.dead) break;
          }
        }
      } else {
        if (overlapBox({ x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 }, pbox())) {
          b.dead = true;
          hurtPlayer(b.damage);
          burst(b.x, b.y, b.color, 8, 160);
        }
      }
    }
    bullets = bullets.filter(b => !b.dead);
  }

  function burst(x, y, color, n, spd) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const s = rand(spd * 0.3, spd);
      particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
        life: rand(0.25, 0.6), max: 0.6, r: rand(2, 5), color,
      });
    }
  }

  function updateParticles(dt) {
    trimOldest(particles, MAX_PARTICLES);
    for (const p of particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 900 * dt;
      p.vx *= 0.98;
    }
    particles = particles.filter(p => p.life > 0);
  }

  // ---------- 绘制 ----------
  function rr(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  // ---------- 程序化美术辅助 ----------
  // 全项目不引入位图，所有明暗、描边、发光都在 Canvas 上现画：
  // 统一走 hex -> rgb 的明暗推导，避免到处手写颜色导致同一物体明暗不连贯。
  function hexToRgb(hex) {
    const v = parseInt(hex.slice(1), 16);
    return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 };
  }

  function shade(hex, amt) {
    if (typeof hex !== 'string' || hex[0] !== '#') return hex;
    const c = hexToRgb(hex);
    const t = amt < 0 ? 0 : 255;
    const k = Math.abs(amt);
    const mixc = v => Math.round(v + (t - v) * k);
    return 'rgb(' + mixc(c.r) + ',' + mixc(c.g) + ',' + mixc(c.b) + ')';
  }

  function alpha(hex, a) {
    if (typeof hex !== 'string' || hex[0] !== '#') return hex;
    const c = hexToRgb(hex);
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')';
  }

  // 竖直渐变：上方受天光，下方压暗，是这一版所有“实体”的基础打光。
  function vgrad(y1, y2, top, bottom) {
    const g = ctx.createLinearGradient(0, y1, 0, y2);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    return g;
  }

  // 圆角板：渐变填充 + 一圈压暗描边 + 顶缘高光，替代原来的纯色 fillRect。
  function plate(x, y, w, h, r, base, edgeAlpha) {
    ctx.fillStyle = vgrad(y, y + h, shade(base, 0.16), shade(base, -0.34));
    rr(x, y, w, h, r);
    ctx.fill();
    ctx.strokeStyle = 'rgba(6,12,10,' + (edgeAlpha === undefined ? 0.5 : edgeAlpha) + ')';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = alpha(shade(base, 0.55), 0.5);
    ctx.fillRect(x + 3, y + 2, Math.max(0, w - 6), 2);
  }

  // v0.53：程序化拆件统一质感——墨线描边 + 上亮下暗的受光渐变 + 裁剪内高光，
  // 并可叠加状态化裂纹（cracks 0~1）与过热余烬（heat 0~1），全部由调用方给出路径与包围盒。
  function drawInkPart(pathFn, opts) {
    const o = opts || {};
    const box = o.box || { x: -20, y: -20, w: 40, h: 40 };
    ctx.save();
    if (o.glow) {
      ctx.save();
      ctx.globalAlpha = (o.glowAlpha === undefined ? 0.32 : o.glowAlpha) * (0.8 + Math.sin(elapsed * 6 + (o.seed || 0)) * 0.2);
      ctx.fillStyle = o.glow;
      ctx.beginPath();
      pathFn(ctx);
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    pathFn(ctx);
    const g = ctx.createLinearGradient(box.x, box.y, box.x, box.y + box.h);
    g.addColorStop(0, o.top || '#aab6ac');
    g.addColorStop(0.55, o.mid || o.top || '#7a857c');
    g.addColorStop(1, o.bottom || '#3f4a43');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    pathFn(ctx);
    ctx.clip();
    // 顶部受光带
    const rim = ctx.createLinearGradient(box.x, box.y, box.x, box.y + box.h * 0.55);
    rim.addColorStop(0, 'rgba(255,255,255,.28)');
    rim.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rim;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    // 裂纹：随机折线，随损坏程度增密
    const cracks = clamp(o.cracks || 0, 0, 1);
    if (cracks > 0) {
      const seed = o.seed || 1;
      ctx.strokeStyle = 'rgba(14,20,17,' + (0.4 + cracks * 0.32).toFixed(2) + ')';
      ctx.lineWidth = 1.4;
      const n = 2 + Math.round(cracks * 2);
      for (let i = 0; i < n; i += 1) {
        const h1 = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
        const h2 = Math.sin(seed * 4.1414 + i * 31.7) * 9631.1;
        const u = h1 - Math.floor(h1);
        const v = h2 - Math.floor(h2);
        let cx = box.x + box.w * (0.18 + u * 0.64);
        let cy = box.y + box.h * (0.12 + v * 0.5);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        for (let k = 1; k <= 4; k += 1) {
          const jitter = Math.sin(seed * 9.1 + i * 3.7 + k * 2.3) * box.w * 0.09;
          cx += box.w * 0.07 * (k % 2 ? 1 : -0.7);
          cy += box.h * 0.09;
          ctx.lineTo(cx + jitter * 0.4, cy);
        }
        ctx.stroke();
      }
    }
    // 过热：底部向上泛橙红余烬
    const heat = clamp(o.heat || 0, 0, 1);
    if (heat > 0) {
      const flick = 0.75 + Math.sin(elapsed * 16 + (o.seed || 0)) * 0.25;
      const hg = ctx.createLinearGradient(box.x, box.y + box.h * 0.35, box.x, box.y + box.h);
      hg.addColorStop(0, 'rgba(255,110,64,0)');
      hg.addColorStop(0.7, 'rgba(255,122,72,' + (0.32 * heat * flick).toFixed(2) + ')');
      hg.addColorStop(1, 'rgba(255,214,140,' + (0.5 * heat * flick).toFixed(2) + ')');
      ctx.fillStyle = hg;
      ctx.fillRect(box.x, box.y, box.w, box.h);
    }
    ctx.restore();
    // 墨线外轮廓
    ctx.strokeStyle = o.ink || 'rgba(12,18,15,.82)';
    ctx.lineWidth = o.line || 2.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pathFn(ctx);
    ctx.stroke();
    ctx.restore();
  }

  // v0.53：Boss 拆件状态化参数——残血 / 进入二阶段后裂纹加深，过热 / 蓄力 / 可反击窗口泛起余烬。
  function bossPartState(e) {
    if (!e) return { cracks: 0, heat: 0 };
    const hpK = clamp(1 - e.hp / Math.max(1, e.maxHp), 0, 1);
    const cracks = clamp((hpK - 0.25) * 1.3 + (e.phase >= 2 ? 0.25 : 0), 0, 1);
    const heat = clamp((e.vulnerable > 0 || e.charging > 0 ? 0.9 : e.phase >= 2 ? 0.4 + hpK * 0.35 : hpK * 0.2), 0, 1);
    return { cracks, heat };
  }

  // v0.53：Boss 核心状态化磨损——随血量 / 阶段从核心外圈长出裂纹，二阶段起泛橙白过热光。
  function drawCoreWear(x, y, r, e, color, seed) {
    const st = bossPartState(e);
    const p3 = e && e.phase >= 3;
    const cracks = clamp(st.cracks + (p3 ? 0.25 : 0), 0, 1);
    if (cracks > 0.02) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = 'rgba(255,226,178,' + (0.28 + cracks * 0.42).toFixed(2) + ')';
      ctx.lineWidth = 1.4;
      const n = 3 + Math.round(cracks * 2);
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * Math.PI * 2 + Math.sin(seed + i * 2.1) * 0.5;
        const len = r * (1.55 + 0.7 * Math.abs(Math.sin(seed * 1.7 + i)));
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02);
        ctx.lineTo(Math.cos(a + 0.14) * r * 1.3, Math.sin(a + 0.14) * r * 1.3);
        ctx.lineTo(Math.cos(a - 0.08) * len, Math.sin(a - 0.08) * len);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (e && (e.phase >= 2 || e.vulnerable > 0)) {
      const pulse = 0.5 + Math.sin(elapsed * 9 + seed) * 0.25;
      glowBall(x, y, r * 1.35, e.vulnerable > 0 ? '#ffe0b0' : (color || '#ff9a6a'), 0.28 * pulse);
    }
  }

  // 地面接触阴影：让所有贴地物体“站住”，而不是飘在背景上。
  function groundShadow(x, y, w, a) {
    ctx.save();
    ctx.globalAlpha = a === undefined ? 0.3 : a;
    ctx.fillStyle = '#050a08';
    ctx.beginPath();
    ctx.ellipse(x, y - 4, w, Math.max(4, w * 0.16), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 边缘光：沿物体受光一侧画一条细高光，剪影立刻有体积。
  function rimLight(x, y, w, h, color, side) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (side === 'right') {
      ctx.moveTo(x + w - 2, y + 6);
      ctx.lineTo(x + w - 2, y + h - 6);
    } else {
      ctx.moveTo(x + 2, y + 6);
      ctx.lineTo(x + 2, y + h - 6);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 发光球：核心、眼睛、灯都用它，避免每处重复写 radialGradient。
  function glowBall(x, y, r, color, intensity) {
    const g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r * 3);
    const a = intensity === undefined ? 0.4 : intensity;
    const c = hexToRgb(color[0] === '#' ? color : '#ffffff');
    g.addColorStop(0, 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')');
    g.addColorStop(1, 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 确定性伪随机：远景碎屑每帧重算也不会跳动，纯函数不受 Math.random 影响。
  function hash01(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  // 每关一套配色：灰盒阶段只做氛围区分，不替换图形结构。
  const THEMES = {
    // 第一关改成参考图的“白昼青绿废墟”：亮青雾、灰白岩体、青绿生物光，橙色只留给角色。
    'level-1': { bright: true, spores: true, top: '#e2f6f1', mid: '#c6e6da', bottom: '#a8cbbc', glow: 'rgba(255,255,255,.5)', fog: '236,255,250', far: '#a8c9b9', near: '#6f9184', ground: '#b9c5b9', edge: '#f7fdf9', win: 'rgba(28,72,60,.55)' },
    'level-2': { top: '#0e1518', mid: '#16232a', bottom: '#0a1013', glow: 'rgba(120,170,200,.16)', far: '#13202a', near: '#182832', ground: '#28343a', edge: '#5f7a84', win: 'rgba(120,170,200,.10)' },
    'level-3': { top: '#131a1c', mid: '#1d262a', bottom: '#0f1416', glow: 'rgba(200,235,245,.2)', far: '#1a2429', near: '#22303a', ground: '#2c3a40', edge: '#8fb4bd', win: 'rgba(200,235,245,.12)' },
    'level-4': { top: '#0f151d', mid: '#182231', bottom: '#0a0f16', glow: 'rgba(140,190,235,.2)', far: '#16202d', near: '#1d2a3a', ground: '#2a3542', edge: '#7fa0c0', win: 'rgba(140,190,235,.12)' },
    'level-5': { top: '#0c1614', mid: '#15231e', bottom: '#080f0d', glow: 'rgba(169,238,227,.16)', far: '#122019', near: '#182a22', ground: '#22332a', edge: '#7fae3c', win: 'rgba(183,227,74,.10)' },
    'level-6': { top: '#0a1210', mid: '#122019', bottom: '#060b09', glow: 'rgba(230,255,240,.22)', far: '#101c16', near: '#16261d', ground: '#22332a', edge: '#9fd8b0', win: 'rgba(230,255,240,.12)' },
  };

  function currentTheme() {
    return THEMES[currentLevel().id] || THEMES['level-1'];
  }

  // ---------- 位图场景层（L3） ----------
  // 每关一张手绘感背景，按“地平线落在脚边”的比例缩放，并随镜头做低倍率视差；
  // 图片没加载成功时，drawBackground 仍然走原来的程序化远景。
  // ---------- 位图素材按需加载（v0.36） ----------
  // 标题页只加载主角 / 头像 / 标题主视觉；进入关卡时按需加载当前关背景、敌人（首次）与当前 Boss 素材；
  // 终幕插画等真正进入结局再加载。所有请求都计入进度，标题页左下角显示载入进度。
  const assetProgress = { total: 0, done: 0 };
  const requestedAssets = new Set();
  const IMAGE_RETRIES = 2;   // v0.43：弱网 / 偶发失败时自动重试 2 次（共 3 次请求）
  let imageRetryCount = 0;

  // v0.49 图集打包：主角 13 帧 / 4 张头像 / 16 张敌人帧（含攻击帧）合并为 3 张图集，
  // 运行时按矩形切片成独立 canvas 交给原抠底 / 受击帧管线；单张素材保留作图集加载失败的回退。
  const ATLAS_MAP = {"assets/hero-crouch.webp":["assets/atlas-hero.webp",0,0,480,640],"assets/hero-fire-crouch.webp":["assets/atlas-hero.webp",480,0,480,640],"assets/hero-fire-jump.webp":["assets/atlas-hero.webp",960,0,480,640],"assets/hero-fire-prone.webp":["assets/atlas-hero.webp",1440,0,480,640],"assets/hero-fire-run.webp":["assets/atlas-hero.webp",0,640,480,640],"assets/hero-fire-stand.webp":["assets/atlas-hero.webp",480,640,480,640],"assets/hero-hurt.webp":["assets/atlas-hero.webp",960,640,480,640],"assets/hero-jump.webp":["assets/atlas-hero.webp",1440,640,480,640],"assets/hero-prone.webp":["assets/atlas-hero.webp",0,1280,480,640],"assets/hero-roll.webp":["assets/atlas-hero.webp",480,1280,480,640],"assets/hero-run-a.webp":["assets/atlas-hero.webp",960,1280,480,640],"assets/hero-run-b.webp":["assets/atlas-hero.webp",1440,1280,480,640],"assets/hero-stand.webp":["assets/atlas-hero.webp",0,1920,480,640],"assets/hero-shotgun-stand.webp":["assets/atlas-hero.webp",480,1920,480,640],"assets/hero-shotgun-fire.webp":["assets/atlas-hero.webp",960,1920,480,640],"assets/hero-rail-stand.webp":["assets/atlas-hero.webp",1440,1920,480,640],"assets/hero-rail-fire.webp":["assets/atlas-hero.webp",0,2560,480,640],"assets/hero-grenade-stand.webp":["assets/atlas-hero.webp",480,2560,480,640],"assets/hero-grenade-fire.webp":["assets/atlas-hero.webp",960,2560,480,640],"assets/portrait-captain.webp":["assets/atlas-portrait.webp",0,0,320,320],"assets/portrait-company.webp":["assets/atlas-portrait.webp",320,0,320,320],"assets/portrait-hero.webp":["assets/atlas-portrait.webp",0,320,320,320],"assets/portrait-operator.webp":["assets/atlas-portrait.webp",320,320,320,320],"assets/enemy-cell-attack.webp":["assets/atlas-enemy.webp",0,0,512,512],"assets/enemy-cell.webp":["assets/atlas-enemy.webp",512,0,512,512],"assets/enemy-drone-attack.webp":["assets/atlas-enemy.webp",1024,0,512,512],"assets/enemy-drone.webp":["assets/atlas-enemy.webp",1536,0,512,512],"assets/enemy-researcher-attack.webp":["assets/atlas-enemy.webp",0,512,512,512],"assets/enemy-researcher.webp":["assets/atlas-enemy.webp",512,512,512,512],"assets/enemy-shield-attack.webp":["assets/atlas-enemy.webp",1024,512,512,512],"assets/enemy-shield.webp":["assets/atlas-enemy.webp",1536,512,512,512],"assets/enemy-sniper-attack.webp":["assets/atlas-enemy.webp",0,1024,512,512],"assets/enemy-sniper.webp":["assets/atlas-enemy.webp",512,1024,512,512],"assets/enemy-spitter-attack.webp":["assets/atlas-enemy.webp",1024,1024,512,512],"assets/enemy-spitter.webp":["assets/atlas-enemy.webp",1536,1024,512,512],"assets/enemy-turret-attack.webp":["assets/atlas-enemy.webp",0,1536,512,512],"assets/enemy-turret.webp":["assets/atlas-enemy.webp",512,1536,512,512],"assets/enemy-walker-attack.webp":["assets/atlas-enemy.webp",1024,1536,512,512],"assets/enemy-walker.webp":["assets/atlas-enemy.webp",1536,1536,512,512],"assets/enemy-walker-dead.webp":["assets/atlas-enemy.webp",0,2048,512,512],"assets/enemy-spitter-dead.webp":["assets/atlas-enemy.webp",512,2048,512,512],"assets/enemy-turret-dead.webp":["assets/atlas-enemy.webp",1024,2048,512,512],"assets/enemy-drone-dead.webp":["assets/atlas-enemy.webp",1536,2048,512,512],"assets/enemy-researcher-dead.webp":["assets/atlas-enemy.webp",0,2560,512,512],"assets/enemy-cell-dead.webp":["assets/atlas-enemy.webp",512,2560,512,512],"assets/enemy-shield-dead.webp":["assets/atlas-enemy.webp",1024,2560,512,512],"assets/enemy-sniper-dead.webp":["assets/atlas-enemy.webp",1536,2560,512,512],"assets/story-entry.webp":["assets/atlas-story.webp",0,0,1280,720],"assets/story-truth.webp":["assets/atlas-story.webp",0,720,1280,720],"assets/story-farewell.webp":["assets/atlas-story.webp",0,1440,1280,720],"assets/hero-shotgun-run-a.webp":["assets/atlas-hero-shotgun.webp",0,0,480,640],"assets/hero-shotgun-run-b.webp":["assets/atlas-hero-shotgun.webp",480,0,480,640],"assets/hero-shotgun-jump.webp":["assets/atlas-hero-shotgun.webp",960,0,480,640],"assets/hero-shotgun-crouch.webp":["assets/atlas-hero-shotgun.webp",1440,0,480,640],"assets/hero-shotgun-roll.webp":["assets/atlas-hero-shotgun.webp",0,640,480,640],"assets/hero-shotgun-prone.webp":["assets/atlas-hero-shotgun.webp",480,640,480,640],"assets/hero-shotgun-fire-run.webp":["assets/atlas-hero-shotgun.webp",960,640,480,640],"assets/hero-shotgun-fire-jump.webp":["assets/atlas-hero-shotgun.webp",1440,640,480,640],"assets/hero-shotgun-fire-crouch.webp":["assets/atlas-hero-shotgun.webp",0,1280,480,640],"assets/hero-shotgun-fire-prone.webp":["assets/atlas-hero-shotgun.webp",480,1280,480,640],"assets/hero-rail-run-a.webp":["assets/atlas-hero-rail.webp",0,0,480,640],"assets/hero-rail-run-b.webp":["assets/atlas-hero-rail.webp",480,0,480,640],"assets/hero-rail-jump.webp":["assets/atlas-hero-rail.webp",960,0,480,640],"assets/hero-rail-crouch.webp":["assets/atlas-hero-rail.webp",1440,0,480,640],"assets/hero-rail-roll.webp":["assets/atlas-hero-rail.webp",0,640,480,640],"assets/hero-rail-prone.webp":["assets/atlas-hero-rail.webp",480,640,480,640],"assets/hero-rail-fire-run.webp":["assets/atlas-hero-rail.webp",960,640,480,640],"assets/hero-rail-fire-jump.webp":["assets/atlas-hero-rail.webp",1440,640,480,640],"assets/hero-rail-fire-crouch.webp":["assets/atlas-hero-rail.webp",0,1280,480,640],"assets/hero-rail-fire-prone.webp":["assets/atlas-hero-rail.webp",480,1280,480,640],"assets/hero-grenade-run-a.webp":["assets/atlas-hero-grenade.webp",0,0,480,640],"assets/hero-grenade-run-b.webp":["assets/atlas-hero-grenade.webp",480,0,480,640],"assets/hero-grenade-jump.webp":["assets/atlas-hero-grenade.webp",960,0,480,640],"assets/hero-grenade-crouch.webp":["assets/atlas-hero-grenade.webp",1440,0,480,640],"assets/hero-grenade-roll.webp":["assets/atlas-hero-grenade.webp",0,640,480,640],"assets/hero-grenade-prone.webp":["assets/atlas-hero-grenade.webp",480,640,480,640],"assets/hero-grenade-fire-run.webp":["assets/atlas-hero-grenade.webp",960,640,480,640],"assets/hero-grenade-fire-jump.webp":["assets/atlas-hero-grenade.webp",1440,640,480,640],"assets/hero-grenade-fire-crouch.webp":["assets/atlas-hero-grenade.webp",0,1280,480,640],"assets/hero-grenade-fire-prone.webp":["assets/atlas-hero-grenade.webp",480,1280,480,640],"assets/boss-resonator-arm.webp":["assets/atlas-boss-resonator.webp",0,0,640,640],"assets/boss-resonator-body.webp":["assets/atlas-boss-resonator.webp",640,0,640,640],"assets/boss-resonator-idle.webp":["assets/atlas-boss-resonator.webp",1280,0,640,640],"assets/boss-resonator-stagger.webp":["assets/atlas-boss-resonator.webp",1920,0,640,640],"assets/boss-resonator-strike.webp":["assets/atlas-boss-resonator.webp",0,640,640,640],"assets/boss-resonator-windup.webp":["assets/atlas-boss-resonator.webp",640,640,640,640],"assets/boss-resonator-sweep-windup.webp":["assets/atlas-boss-resonator.webp",1280,640,640,640],"assets/boss-resonator-sweep-strike.webp":["assets/atlas-boss-resonator.webp",1920,640,640,640],"assets/boss-resonator-low-windup.webp":["assets/atlas-boss-resonator.webp",0,1280,640,640],"assets/boss-resonator-low-strike.webp":["assets/atlas-boss-resonator.webp",640,1280,640,640],"assets/boss-resonator-high-windup.webp":["assets/atlas-boss-resonator.webp",1280,1280,640,640],"assets/boss-resonator-high-strike.webp":["assets/atlas-boss-resonator.webp",1920,1280,640,640],"assets/boss-resonator-volley-windup.webp":["assets/atlas-boss-resonator.webp",0,1920,640,640],"assets/boss-resonator-volley-strike.webp":["assets/atlas-boss-resonator.webp",640,1920,640,640],"assets/boss-resonator-quake-rain-windup.webp":["assets/atlas-boss-resonator.webp",1280,1920,640,640],"assets/boss-resonator-quake-rain-strike.webp":["assets/atlas-boss-resonator.webp",1920,1920,640,640],"assets/boss-resonator-pod-windup.webp":["assets/atlas-boss-resonator.webp",0,2560,640,640],"assets/boss-resonator-pod-strike.webp":["assets/atlas-boss-resonator.webp",640,2560,640,640],"assets/boss-resonator-stomp-windup.webp":["assets/atlas-boss-resonator.webp",1280,2560,640,640],"assets/boss-resonator-stomp-strike.webp":["assets/atlas-boss-resonator.webp",1920,2560,640,640],"assets/boss-ironchew-body.webp":["assets/atlas-boss-ironchew.webp",0,0,640,640],"assets/boss-ironchew-windup.webp":["assets/atlas-boss-ironchew.webp",640,0,640,480],"assets/boss-ironchew-strike.webp":["assets/atlas-boss-ironchew.webp",1280,0,640,480],"assets/boss-ironchew-drill-windup.webp":["assets/atlas-boss-ironchew.webp",0,640,640,480],"assets/boss-ironchew-drill-strike.webp":["assets/atlas-boss-ironchew.webp",640,640,640,480],"assets/boss-ironchew-rockfall-windup.webp":["assets/atlas-boss-ironchew.webp",1280,640,640,480],"assets/boss-ironchew-rockfall-strike.webp":["assets/atlas-boss-ironchew.webp",0,1120,640,480],"assets/boss-multiarm-arm.webp":["assets/atlas-boss-multiarm.webp",0,0,480,640],"assets/boss-multiarm-body.webp":["assets/atlas-boss-multiarm.webp",640,0,640,640],"assets/boss-multiarm-windup.webp":["assets/atlas-boss-multiarm.webp",1280,0,640,640],"assets/boss-multiarm-strike.webp":["assets/atlas-boss-multiarm.webp",0,640,640,640],"assets/boss-multiarm-slam-windup.webp":["assets/atlas-boss-multiarm.webp",640,640,640,640],"assets/boss-multiarm-slam-strike.webp":["assets/atlas-boss-multiarm.webp",1280,640,640,640],"assets/boss-multiarm-sweep-low-windup.webp":["assets/atlas-boss-multiarm.webp",0,1280,640,640],"assets/boss-multiarm-sweep-low-strike.webp":["assets/atlas-boss-multiarm.webp",640,1280,640,640],"assets/boss-multiarm-sweep-high-windup.webp":["assets/atlas-boss-multiarm.webp",1280,1280,640,640],"assets/boss-multiarm-sweep-high-strike.webp":["assets/atlas-boss-multiarm.webp",0,1920,640,640],"assets/boss-gatekeeper-pod.webp":["assets/atlas-boss-gatekeeper.webp",0,0,480,640],"assets/boss-gatekeeper-shield.webp":["assets/atlas-boss-gatekeeper.webp",640,0,480,640],"assets/boss-gatekeeper-windup.webp":["assets/atlas-boss-gatekeeper.webp",1280,0,640,480],"assets/boss-gatekeeper-strike.webp":["assets/atlas-boss-gatekeeper.webp",0,640,640,480],"assets/boss-gatekeeper-charge-windup.webp":["assets/atlas-boss-gatekeeper.webp",640,640,640,480],"assets/boss-gatekeeper-charge-strike.webp":["assets/atlas-boss-gatekeeper.webp",1280,640,640,480],"assets/boss-gatekeeper-scan-windup.webp":["assets/atlas-boss-gatekeeper.webp",0,1120,640,480],"assets/boss-gatekeeper-scan-strike.webp":["assets/atlas-boss-gatekeeper.webp",640,1120,640,480],"assets/boss-gatekeeper-volley-windup.webp":["assets/atlas-boss-gatekeeper.webp",1280,1120,640,480],"assets/boss-gatekeeper-volley-strike.webp":["assets/atlas-boss-gatekeeper.webp",0,1600,640,480],"assets/boss-hatchery-ring.webp":["assets/atlas-boss-hatchery.webp",0,0,640,640],"assets/boss-hatchery-strike.webp":["assets/atlas-boss-hatchery.webp",640,0,640,640],"assets/boss-hatchery-windup.webp":["assets/atlas-boss-hatchery.webp",1280,0,640,640],"assets/boss-hatchery-pulse-windup.webp":["assets/atlas-boss-hatchery.webp",0,640,640,640],"assets/boss-hatchery-pulse-strike.webp":["assets/atlas-boss-hatchery.webp",640,640,640,640],"assets/boss-hatchery-spray-windup.webp":["assets/atlas-boss-hatchery.webp",1280,640,640,640],"assets/boss-hatchery-spray-strike.webp":["assets/atlas-boss-hatchery.webp",0,1280,640,640],"assets/boss-hatchery-summon-windup.webp":["assets/atlas-boss-hatchery.webp",640,1280,640,640],"assets/boss-hatchery-summon-strike.webp":["assets/atlas-boss-hatchery.webp",1280,1280,640,640],"assets/boss-echo-body.webp":["assets/atlas-boss-echo.webp",0,0,480,640],"assets/boss-echo-idle.webp":["assets/atlas-boss-echo.webp",480,0,480,640],"assets/boss-echo-stagger.webp":["assets/atlas-boss-echo.webp",960,0,480,640],"assets/boss-echo-strike.webp":["assets/atlas-boss-echo.webp",1440,0,480,640],"assets/boss-echo-windup.webp":["assets/atlas-boss-echo.webp",0,640,480,640],"assets/boss-echo-dash-windup.webp":["assets/atlas-boss-echo.webp",480,640,480,640],"assets/boss-echo-dash-strike.webp":["assets/atlas-boss-echo.webp",960,640,480,640],"assets/boss-echo-sweep-windup.webp":["assets/atlas-boss-echo.webp",1440,640,480,640],"assets/boss-echo-sweep-strike.webp":["assets/atlas-boss-echo.webp",0,1280,480,640],"assets/boss-echo-volley-windup.webp":["assets/atlas-boss-echo.webp",480,1280,480,640],"assets/boss-echo-volley-strike.webp":["assets/atlas-boss-echo.webp",960,1280,480,640],"assets/boss-echo-spike-windup.webp":["assets/atlas-boss-echo.webp",1440,1280,480,640],"assets/boss-echo-spike-strike.webp":["assets/atlas-boss-echo.webp",0,1920,480,640]};

  const atlasSheets = {};
  function loadOneImage(src, onok, onfail) {
    let attempt = 0;
    const img = new Image();
    img.onload = () => onok(img);
    img.onerror = () => {
      if (attempt < IMAGE_RETRIES) {
        attempt += 1;
        imageRetryCount += 1;
        img.src = src + (src.indexOf('?') >= 0 ? '&' : '?') + 'retry=' + attempt;
        return;
      }
      onfail();
    };
    img.src = src;
    return img;
  }

  function loadAtlas(atlasSrc, ok, fail) {
    let entry = atlasSheets[atlasSrc];
    if (!entry) {
      entry = { img: null, loaded: false, failed: false, attempt: 0, waiters: [] };
      atlasSheets[atlasSrc] = entry;
      const img = new Image();
      entry.img = img;
      img.onload = () => {
        entry.loaded = true;
        const list = entry.waiters; entry.waiters = [];
        for (const fn of list) fn(entry);
      };
      img.onerror = () => {
        if (entry.attempt < IMAGE_RETRIES) {
          entry.attempt += 1;
          imageRetryCount += 1;
          img.src = atlasSrc + (atlasSrc.indexOf('?') >= 0 ? '&' : '?') + 'retry=' + entry.attempt;
          return;
        }
        entry.failed = true;
        const list = entry.waiters; entry.waiters = [];
        for (const fn of list) fn(null);
      };
      img.src = atlasSrc;
    }
    if (entry.loaded) ok(entry);
    else if (entry.failed) fail();
    else entry.waiters.push(loaded => (loaded ? ok(loaded) : fail()));
  }

  function sliceAtlas(entry, region) {
    const x = region[1], y = region[2], w = region[3], h = region[4];
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(entry.img, x, y, w, h, 0, 0, w, h);
    return c;
  }

  function requestImage(src, onload) {
    if (typeof Image !== 'function' || typeof document === 'undefined') return null;
    if (requestedAssets.has(src)) return null;
    requestedAssets.add(src);
    assetProgress.total += 1;
    let settled = false;
    const done = () => { if (settled) return; settled = true; assetProgress.done += 1; };
    const ok = img => {
      if (settled) return;
      settled = true;
      assetProgress.done += 1;
      try { onload(img); } catch (err) { /* 忽略单张处理失败，缺图自动回退 */ }
    };
    const region = ATLAS_MAP[src];
    if (region) {
      loadAtlas(region[0], entry => {
        if (settled) return;
        let sliced = null;
        try { sliced = sliceAtlas(entry, region); } catch (err2) { sliced = null; }
        if (sliced) ok(sliced);
        else loadOneImage(src, ok, done);
      }, () => {
        if (settled) return;
        // 图集加载失败时回退单张素材，玩法不缺图
        loadOneImage(src, ok, done);
      });
      return null;
    }
    return loadOneImage(src, ok, done);
  }

  const BACKDROPS = {
    'level-1': { src: 'assets/bg-level1.webp', fit: 800 },
    'level-2': { src: 'assets/bg-level2b.webp', fit: 820 },
    'level-3': { src: 'assets/bg-level3.webp', fit: 860 },
    'level-4': { src: 'assets/bg-level4.webp', fit: 765 },
    'level-5': { src: 'assets/bg-level5.webp', fit: 760 },
    'level-6': { src: 'assets/bg-level6.webp', fit: 810 },
  };
  const sceneArt = {};

  function ensureSceneArt(levelId) {
    if (sceneArt[levelId]) return;
    const def = BACKDROPS[levelId];
    if (!def) return;
    requestImage(def.src, img => { sceneArt[levelId] = img; });
  }

  // 标题页载入进度：只在仍有未完成请求时显示，全部就绪后自动消失。
  function drawAssetProgress() {
    if (assetProgress.total === 0 || assetProgress.done >= assetProgress.total) return;
    const w = 220;
    const h = 6;
    const x = 28;
    const y = H - 42;
    const k = clamp(assetProgress.done / assetProgress.total, 0, 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9faa9f';
    ctx.font = '600 12px "PingFang SC", sans-serif';
    ctx.fillText('素材载入中 ' + assetProgress.done + ' / ' + assetProgress.total, x, y - 10);
    ctx.fillStyle = 'rgba(87,208,195,.2)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#57d0c3';
    ctx.fillRect(x, y, w * k, h);
  }

  // ---------- 剧情插画 / 无线电头像（v0.35） ----------
  // 三张关键剧情插画：标题主视觉 / 终幕真相 / 终幕告别；四张无线电头像。
  const STORY_ART = {
    entry: 'assets/story-entry.webp',
    truth: 'assets/story-truth.webp',
    farewell: 'assets/story-farewell.webp',
  };
  const storyArt = {};
  const PORTRAIT_SPRITES = {
    hero: 'assets/portrait-hero.webp',
    operator: 'assets/portrait-operator.webp',
    captain: 'assets/portrait-captain.webp',
    company: 'assets/portrait-company.webp',
  };
  const portraitArt = {};

  // 标题主视觉在启动时加载；终幕两张插画等进入结局时再加载。
  function ensureTitleArt() {
    requestImage(STORY_ART.entry, img => { storyArt.entry = img; });
  }

  function ensureEndingArt() {
    requestImage(STORY_ART.truth, img => { storyArt.truth = img; });
    requestImage(STORY_ART.farewell, img => { storyArt.farewell = img; });
  }

  function loadPortraits() {
    Object.keys(PORTRAIT_SPRITES).forEach(key => {
      requestImage(PORTRAIT_SPRITES[key], img => { portraitArt[key] = img; });
    });
  }

  // 等比裁切铺满（cover），用于整屏插画背景
  function drawCoverImage(img, dx, dy, dw, dh) {
    const ia = img.width / img.height;
    const da = dw / dh;
    let sw = img.width;
    let sh = img.height;
    let sx = 0;
    let sy = 0;
    if (ia > da) {
      sw = img.height * da;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / da;
      sy = (img.height - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  function artPresent() {
    return !!sceneArt[currentLevel().id];
  }

  function drawBackdropArt(img, cfg, th) {
    // 按每关标定的成片高度铺满画面：地标落在脚边，图的下沿被地面方块盖住
    const dh = cfg.fit;
    const dw = dh * (img.width / img.height);
    const span = Math.max(1, levelWidth() - W);
    const room = Math.max(0, dw - W);
    const pan = clamp((camera.x / span) * room, 0, room);
    ctx.drawImage(img, -pan, 0, dw, dh);
    // 地面接缝：靠近脚边压一层主题底色，避免图里的前景家具直接切在脚边
    const blend = ctx.createLinearGradient(0, GROUND_Y - 92, 0, GROUND_Y + 6);
    blend.addColorStop(0, alpha(th.bottom, 0));
    blend.addColorStop(1, alpha(th.bottom, 0.3));
    ctx.fillStyle = blend;
    ctx.fillRect(0, GROUND_Y - 92, W, 98);
  }

  // 统一色调与颗粒：让位图背景、程序化方块和主角看起来在同一条胶片上
  function drawFilm() {
    if (state === 'title') return;
    const th = currentTheme();
    ctx.save();
    try { ctx.globalCompositeOperation = 'soft-light'; } catch (err) { /* 旧浏览器忽略 */ }
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.bright ? 'rgba(120,232,216,.09)' : 'rgba(96,190,178,.16)');
    g.addColorStop(1, th.bright ? 'rgba(12,44,36,.2)' : 'rgba(8,26,34,.34)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    // 细颗粒：数量压得很低，只负责打散大色块
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 64; i += 1) {
      ctx.fillRect(hash01(i * 1.7 + Math.floor(elapsed * 60)) * W, hash01(i * 3.1 + Math.floor(elapsed * 60) * 0.7) * H, 1, 1);
    }
    ctx.restore();
  }

  function drawBackground() {
    const th = currentTheme();
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.top);
    g.addColorStop(0.55, th.mid);
    g.addColorStop(1, th.bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 远处天光
    const gl = ctx.createRadialGradient(W * 0.68, H * 0.18, 20, W * 0.68, H * 0.18, 420);
    gl.addColorStop(0, th.glow);
    gl.addColorStop(1, th.fog ? 'rgba(' + th.fog + ',0)' : 'rgba(120,190,170,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(0, 0, W, H);

    // 天幕上的信号残影：几圈很淡的同心弧，暗示“回声”还在回传。
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = th.edge;
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(W * 0.68, H * 0.18, 170 + i * 66 + Math.sin(elapsed * 0.6 + i) * 7, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
    }
    ctx.restore();

    const artCfg = BACKDROPS[currentLevel().id];
    const art = artCfg ? sceneArt[currentLevel().id] : null;
    if (art) drawBackdropArt(art, artCfg, th);

    if (!art) {
    // 远山：山体压暗，山脊单独描一条受光线
    const off1 = -(camera.x * 0.12) % 900;
    for (let i = -1; i < 4; i++) {
      const bx = off1 + i * 900;
      const peaks = [[bx, 610, bx + 260, 300, bx + 500, 610], [bx + 360, 610, bx + 640, 360, bx + 900, 610]];
      peaks.forEach(([x1, y1, x2, y2, x3, y3], k) => {
        ctx.fillStyle = vgrad(y2, y1 + 10, shade(th.far, 0.1), shade(th.far, -0.55));
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.closePath();
        ctx.fill();
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = th.bright ? shade(th.far, -0.2) : th.edge;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x2, y2 + 4);
        ctx.lineTo(x1 + 90, 610);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x2, y2 + 4);
        ctx.lineTo(x3 - 70, 610);
        ctx.stroke();
        ctx.restore();
      });
    }

    // 中景废墟：楼体带渐变，窗户按时间轻微呼吸
    const off2 = -(camera.x * 0.32) % 760;
    for (let i = -1; i < 4; i++) {
      const bx = off2 + i * 760;
      const towers = [[bx + 60, 380, 120, 270], [bx + 220, 440, 90, 210], [bx + 360, 340, 150, 310]];
      towers.forEach(([x, y, w, h], k) => {
        ctx.fillStyle = vgrad(y, y + h, shade(th.near, -0.02), shade(th.near, -0.55));
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = th.bright ? alpha(shade(th.near, -0.28), 0.5) : alpha(th.edge, 0.25);
        ctx.fillRect(x, y, w, 2);
        ctx.fillStyle = th.win;
        for (let r = 0; r < Math.floor(h / 46); r += 1) {
          for (let c = 0; c < Math.floor(w / 44); c += 1) {
            const lit = Math.sin(elapsed * 0.8 + i * 3 + k * 5 + r * 2 + c) > 0.4;
            if (!lit) continue;
            ctx.fillRect(x + 16 + c * 44, y + 26 + r * 46, 12, 24);
          }
        }
      });
      // 天线剪影
      ctx.strokeStyle = shade(th.near, -0.3);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 430, 340);
      ctx.lineTo(bx + 430, 300);
      ctx.stroke();
      ctx.fillStyle = Math.sin(elapsed * 2.2 + i) > 0 ? '#ff7a5c' : 'rgba(255,122,92,.25)';
      ctx.beginPath();
      ctx.arc(bx + 430, 298, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 白色菌伞：第一关的标志性植被，远看是一簇簇发光的伞盖
    if (th.spores) {
      const off4 = -(camera.x * 0.42) % 760;
      for (let i = -1; i < 3; i += 1) {
        const bx = off4 + i * 760;
        for (let k = 0; k < 3; k += 1) {
          const hs = hash01(i * 9 + k * 3.7);
          const x = bx + 140 + k * 220 + hs * 30;
          const stemH = 54 + hs * 30;
          const capR = 22 + hs * 12;
          const baseY = 646;
          ctx.save();
          ctx.globalAlpha = 0.4;
          // 菌柄
          ctx.fillStyle = '#e3ece3';
          rr(x - 6, baseY - stemH, 12, stemH, 5);
          ctx.fill();
          // 菌盖
          ctx.fillStyle = '#f2f6ef';
          ctx.beginPath();
          ctx.ellipse(x, baseY - stemH, capR, capR * 0.66, 0, Math.PI, 0);
          ctx.fill();
          // 菌褶：几道向下的青绿光线
          ctx.strokeStyle = 'rgba(96,216,198,.75)';
          ctx.lineWidth = 2;
          for (let g2 = -2; g2 <= 2; g2 += 1) {
            ctx.beginPath();
            ctx.moveTo(x + g2 * capR * 0.26, baseY - stemH + 2);
            ctx.lineTo(x + g2 * capR * 0.34, baseY - stemH + 12);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    }

    // 雾气：三层缓慢漂移的半透明带，把远近层融合到一起；已有位图背景时只留薄薄一层
    const fogRgb = th.fog || '140,200,180';
    const fogLayers = art ? 1 : 3;
    for (let i = 0; i < fogLayers; i += 1) {
      const drift = ((elapsed * (5 + i * 3) + i * 300 - camera.x * (0.08 + i * 0.05)) % (W + 400)) - 200;
      const fy = 430 + i * 70 + Math.sin(elapsed * 0.4 + i) * 8;
      const fg = ctx.createLinearGradient(drift - 260, 0, drift + 460, 0);
      const fa = art ? 0.05 : (th.bright ? 0.1 : 0.05) + i * 0.018;
      fg.addColorStop(0, 'rgba(' + fogRgb + ',0)');
      fg.addColorStop(0.5, 'rgba(' + fogRgb + ',' + fa.toFixed(3) + ')');
      fg.addColorStop(1, 'rgba(' + fogRgb + ',0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, fy, W, 60 + i * 16);
    }

    // 近景树影：只保留剪影，避免抢主体的对比度
    const off3 = -(camera.x * 0.55) % 520;
    if (!art && th.bright) {
      // 白昼关：近景换成阔叶灌木，不用针叶树尖，贴近参考图的植被感
      for (let i = -1; i < 5; i += 1) {
        const bx = off3 + i * 520;
        ctx.fillStyle = shade(th.near, -0.24);
        for (let k = 0; k < 3; k += 1) {
          const cxx = bx + 70 + k * 78 + hash01(i * 5 + k) * 36;
          const cyy = 610 - k * 22;
          ctx.beginPath();
          ctx.ellipse(cxx, cyy, 64 - k * 10, 38 - k * 6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (!art) {
      ctx.fillStyle = shade(th.near, -0.55);
      for (let i = -1; i < 5; i++) {
        const bx = off3 + i * 520;
        ctx.beginPath();
        ctx.moveTo(bx, 720);
        ctx.lineTo(bx + 40, 300);
        ctx.lineTo(bx + 110, 720);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(bx + 260, 720);
        ctx.lineTo(bx + 320, 360);
        ctx.lineTo(bx + 400, 720);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 空气中漂浮的孢子尘：位置由 hash 决定，随镜头做最慢一档视差
    ctx.save();
    for (let i = 0; i < 30; i += 1) {
      const hx = hash01(i * 3.7);
      const hb = hash01(i * 9.1 + 4);
      const px = ((hx * (W + 200) - camera.x * 0.18 + elapsed * 12 * (0.4 + hb)) % (W + 200) + W + 200) % (W + 200) - 100;
      const py = 90 + hb * 520 + Math.sin(elapsed * 0.8 + i) * 10;
      ctx.globalAlpha = (th.bright ? 0.2 : 0.1) + hb * 0.22;
      ctx.fillStyle = i % 7 === 0 ? '#b7e34a' : (th.bright ? '#ffffff' : '#d8fff7');
      ctx.beginPath();
      ctx.arc(px, py, 1.2 + hb * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawAcidMark(x, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(183,227,74,.18)';
    ctx.strokeStyle = '#b7e34a';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y - 4, 44, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x - 8, GROUND_Y - 60);
    ctx.lineTo(x, GROUND_Y - 48);
    ctx.lineTo(x + 8, GROUND_Y - 60);
    ctx.stroke();
    ctx.restore();
  }

  // 救援信标（v0.39）：范围内淡光晕 + 扩散脉冲环 + 底座 / 天线 / 顶灯 + 剩余时间条。
  function drawBeacon() {
    if (!beacon) return;
    const td = isTopdown();
    const bx = beacon.x;
    const baseY = td ? beacon.y : beacon.y;
    const cy = td ? beacon.y : beacon.y - 36;
    const phase = 1 - clamp(beacon.pulseT / 0.75, 0, 1);
    const ringR = 30 + phase * 126;
    ctx.save();
    const glow = ctx.createRadialGradient(bx, cy, 4, bx, cy, 156);
    glow.addColorStop(0, 'rgba(125,255,176,.18)');
    glow.addColorStop(1, 'rgba(125,255,176,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bx, cy, 156, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = alpha('#7dffb0', 0.6 * (1 - phase) + 0.1);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx, cy, ringR, 0, Math.PI * 2);
    ctx.stroke();
    // 底座
    ctx.fillStyle = '#1c3428';
    rr(bx - 20, baseY - 22, 40, 14, 4);
    ctx.fill();
    ctx.strokeStyle = '#7dffb0';
    ctx.lineWidth = 2;
    ctx.stroke();
    // 天线杆与顶灯
    if (!td) {
      ctx.beginPath();
      ctx.moveTo(bx, baseY - 22);
      ctx.lineTo(bx, baseY - 56);
      ctx.stroke();
    }
    const blink = 0.6 + Math.sin(elapsed * 9) * 0.4;
    ctx.fillStyle = alpha('#c8ffe0', blink);
    ctx.beginPath();
    ctx.arc(bx, td ? baseY - 15 : baseY - 58, 7, 0, Math.PI * 2);
    ctx.fill();
    // 剩余时间条
    const left = clamp(beacon.t / SUPPORT_DURATION, 0, 1);
    ctx.fillStyle = 'rgba(8,20,14,.7)';
    rr(bx - 24, baseY - 84, 48, 5, 2);
    ctx.fill();
    ctx.fillStyle = '#7dffb0';
    rr(bx - 24, baseY - 84, 48 * left, 5, 2);
    ctx.fill();
    ctx.restore();
  }

  // 敌人死亡演出（v0.40）：有立绘时按竖条切片解体，缺图时退化成程序化碎片块。
  // 只用渲染层留存的尸体快照，不依赖敌人对象，也不改掉落 / 判定 / 计时。
  function drawCorpses() {
    for (const c of corpses) {
      const k = clamp(c.t / c.dur, 0, 1);
      const td = c.td || isTopdown();
      const floating = c.type === 'drone' || c.type === 'sniperDrone';
      const accent = CORPSE_COLOR[c.type] || '#b7e34a';
      const img = enemyArt[c.type] || null;
      const deadImg = enemyDeadArt[c.type] || null;
      const ease = 1 - (1 - k) * (1 - k);
      const ringX = td ? c.x : c.x + c.w / 2;
      const ringY = td ? c.y - c.h * 0.22 : c.y + c.h;
      // 地面冲击环
      ctx.save();
      ctx.globalAlpha = Math.max(0, 0.55 * (1 - k * 1.15));
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(ringX, ringY, (c.elite ? 26 : 14) + ease * (c.elite ? 48 : 30), 6 + ease * 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // v0.52：倒地帧演出——击退滑落定格（0~0.18）→ 伏地残骸与余尘（0.18~0.66）→ 淡出。
      if (deadImg) {
        const dw = (td ? c.w * (c.elite ? 1.8 : 1.5) : c.w * (c.elite ? 1.85 : 1.55));
        const dh = dw / (deadImg.width / deadImg.height);
        const fade = 1 - clamp((k - 0.66) / 0.34, 0, 1);
        const p = clamp(k / 0.18, 0, 1);
        const settle = 1 - p;
        const ax = td ? c.x : c.x + c.w / 2;
        const ay = td ? c.y - 2 : c.y + c.h;
        const flip = (c.facing || 1) < 0 ? -1 : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, fade);
        ctx.translate(ax + (td ? -c.dir : c.dir) * settle * 12, ay);
        if (flip < 0) ctx.scale(-1, 1);
        // 落地压扁：从略高略扁回落到贴地
        const sx = 1 + settle * 0.08;
        const sy = 1 - settle * 0.12;
        ctx.scale(sx, sy);
        try {
          ctx.filter = 'brightness(' + (clamp(k / 0.18, 0, 1) > 0 ? (1.55 - (1 - settle) * 0.55) : 1.05).toFixed(2) + ')';
        } catch (err3) { /* 忽略 */ }
        ctx.drawImage(deadImg, -dw / 2, -dh, dw, dh);
        ctx.restore();
        // 倒地后扬起的余尘 / 孢子
        const pt = clamp((k - 0.08) / 0.92, 0, 1);
        if (pt > 0 && pt < 1) {
          ctx.save();
          for (let i = 0; i < 5; i += 1) {
            const seed = c.seed + i * 1.7;
            const px = ax + Math.sin(seed * 2.7) * dw * 0.34 + Math.sin(seed + pt * 3) * 6;
            const py = (td ? ay : ringY) - 6 - pt * (12 + (i % 3) * 6);
            ctx.globalAlpha = Math.max(0, (1 - pt) * 0.5);
            ctx.fillStyle = accent;
            ctx.beginPath();
            ctx.arc(px, py, 1.6 + (i % 2) * 1.1, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        continue;
      }

      if (!img) {
        // 缺图回退：四块程序化碎片外抛下坠
        const p = clamp((k - 0.16) / 0.84, 0, 1);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - k);
        ctx.fillStyle = alpha(accent, 0.7);
        const baseY = td ? c.y - c.h * 0.5 : c.y - c.h;
        for (let i = 0; i < 4; i += 1) {
          const bw = Math.max(8, c.w / 3.2);
          const bh = Math.max(6, c.h / 3.4);
          const ox = (i - 1.5) * (10 + p * 26) + Math.sin(c.seed + i * 2.1) * 6;
          const oy = p * (14 + i * 8) + Math.cos(c.seed + i) * 3;
          rr(ringX + ox - bw / 2, baseY + c.h * 0.5 + oy - bh / 2, bw, bh, 3);
          ctx.fill();
        }
        ctx.restore();
        continue;
      }

      const dh = td ? c.h * (floating ? 1.35 : 1.12) : c.h * (floating ? 1.5 : 1.3);
      const dw = dh * (img.width / img.height);
      const ax = td ? c.x : c.x + c.w / 2;
      const ay = td ? c.y - 2 : c.y + c.h;
      const flip = (c.facing || 1) < 0 ? -1 : 1;

      // 阶段 1（0~0.16）：受击定格，高亮帧 + 后挫
      if (k < 0.16) {
        const p = k / 0.16;
        const hit = enemyHitArt[c.type] || img;
        ctx.save();
        ctx.translate(ax + c.dir * p * 12, ay);
        if (flip < 0) ctx.scale(-1, 1);
        ctx.rotate(c.dir * p * 0.08);
        ctx.scale(1 + p * 0.06, 1 - p * 0.06);
        try { ctx.filter = 'brightness(1.7)'; } catch (err3) { /* 忽略 */ }
        ctx.drawImage(hit, -dw / 2, -dh, dw, dh);
        ctx.restore();
        continue;
      }

      // 阶段 2（0.16~1）：五列竖条切片，各自外抛 / 下坠 / 旋转并淡出
      const p = clamp((k - 0.16) / 0.84, 0, 1);
      const cols = 5;
      const sw = img.width / cols;
      const colW = dw / cols;
      const fade = 1 - clamp((k - 0.62) / 0.38, 0, 1);
      ctx.save();
      ctx.translate(ax, ay);
      if (flip < 0) ctx.scale(-1, 1);
      try { ctx.filter = 'brightness(' + Math.max(0.55, 1.25 - p * 0.7).toFixed(2) + ')'; } catch (err4) { /* 忽略 */ }
      for (let i = 0; i < cols; i += 1) {
        const rel = (i - (cols - 1) / 2) / ((cols - 1) / 2);
        const seed = c.seed + i * 1.9;
        const ox = rel * p * (c.elite ? 34 : 24) + Math.sin(seed * 3.1) * 5 * p;
        const oy = p * (c.elite ? 46 : 32) * (0.55 + (i % 2) * 0.45) - p * Math.sin(seed) * 8;
        ctx.save();
        ctx.translate(-dw / 2 + colW * (i + 0.5) + ox, -dh / 2 + oy);
        ctx.rotate(rel * p * (c.elite ? 0.5 : 0.34) + Math.sin(seed) * 0.1 * p);
        ctx.globalAlpha = Math.max(0, fade);
        ctx.drawImage(img, sw * i, 0, sw, img.height, -colW / 2, -dh / 2, colW, dh);
        // 断口发光条：前段给一条高亮切缝
        if (p < 0.45) {
          ctx.fillStyle = alpha(accent, 0.65 * (1 - p / 0.45));
          ctx.fillRect(-colW / 2, -dh / 2, 2, dh);
        }
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // Boss 击破演出（v0.40）：三重冲击环 + 径向过载光 + 竖向信号撕裂 + 残片上升，与 1.8 秒通关倒计时同步。
  function drawBossDeath() {
    if (!bossDeath) return;
    const d = bossDeath;
    const k = clamp(d.t / d.dur, 0, 1);
    const td = isTopdown();
    const cx = d.x;
    const cy = td ? d.y - d.h * 0.5 : d.y - 130;
    ctx.save();
    // 中心过载光
    const burstR = 90 + k * 240;
    const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, burstR);
    g.addColorStop(0, 'rgba(233,255,246,' + (0.55 * (1 - k)).toFixed(3) + ')');
    g.addColorStop(0.45, 'rgba(125,255,176,' + (0.28 * (1 - k)).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(125,255,176,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - burstR, cy - burstR, burstR * 2, burstR * 2);
    // 三重冲击环（先垫一圈暗描边，白昼关亮背景下也能看清）
    for (let i = 0; i < 3; i += 1) {
      const pk = clamp((k - i * 0.09) / 0.62, 0, 1);
      if (pk <= 0 || pk >= 1) continue;
      const r = 40 + pk * (180 + i * 70);
      ctx.strokeStyle = 'rgba(6,18,14,' + (0.32 * (1 - pk)).toFixed(3) + ')';
      ctx.lineWidth = 8 - i * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = alpha(i === 0 ? '#e9fff6' : '#57d0c3', 0.82 * (1 - pk));
      ctx.lineWidth = 4 - i;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 竖向信号撕裂条
    if (k < 0.72) {
      const gp = k / 0.72;
      for (let i = 0; i < 9; i += 1) {
        const seed = i * 2.37 + d.x * 0.01;
        const gx = cx + Math.sin(seed * 4.1) * (120 + gp * 130);
        const gw = 3 + (i % 3) * 3;
        const gh = (90 + (i % 4) * 40) * (1 - gp * 0.4);
        const gy = cy - gh / 2 + Math.cos(seed * 2.3) * 70 + gp * 26;
        ctx.fillStyle = 'rgba(6,18,14,' + (0.22 * (1 - gp)).toFixed(3) + ')';
        ctx.fillRect(gx - gw / 2 - 2, gy, gw + 4, gh);
        ctx.fillStyle = alpha(i % 2 ? '#e9fff6' : '#57d0c3', 0.5 * (1 - gp));
        ctx.fillRect(gx - gw / 2, gy, gw, gh);
      }
    }
    // 上升残片光点
    for (let i = 0; i < 16; i += 1) {
      const seed = i * 1.93 + d.x * 0.007;
      const a = clamp(k * 1.4 - (i % 4) * 0.08, 0, 1);
      if (a <= 0) continue;
      const px = cx + Math.sin(seed * 3.7) * (30 + k * 150);
      const py = cy + Math.cos(seed * 2.1) * 40 - k * (90 + (i % 5) * 28);
      ctx.fillStyle = alpha(i % 3 === 0 ? '#e9fff6' : '#9affc4', 0.7 * (1 - k));
      ctx.fillRect(px, py, 4 + (i % 3) * 2, 4 + (i % 2) * 3);
    }
    ctx.restore();
  }

  // ---------- 俯视关渲染 ----------
  function drawTopdownWorld() {
    // 地板与网格
    ctx.fillStyle = '#12211c';
    ctx.fillRect(0, 0, levelWidth(), levelHeight());
    ctx.strokeStyle = 'rgba(87,208,195,.07)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= levelWidth(); x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, levelHeight());
      ctx.stroke();
    }
    for (let y = 0; y <= levelHeight(); y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(levelWidth(), y);
      ctx.stroke();
    }

    // 墙体与掩体
    for (const b of blocks) {
      ctx.fillStyle = '#26332c';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = 'rgba(127,174,60,.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
    }

    // 检查点
    for (const cp of checkpoints) {
      const cy = (cp.y || GROUND_Y) - 24;
      ctx.strokeStyle = cp.active ? '#e8843c' : 'rgba(232,132,60,.4)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cp.x, cy, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = cp.active ? '#e8843c' : 'rgba(232,132,60,.25)';
      ctx.beginPath();
      ctx.arc(cp.x, cy, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // 拾取物
    for (const it of pickups) {
      if (it.taken) continue;
      const isAmmo = it.type === 'ammo';
      const isCache = it.type === 'cache';
      const isWeapon = it.type === 'weapon';
      const isShield = it.type === 'shield';
      const edge = isCache ? '#e8843c' : isWeapon ? '#9ad8ff' : isShield ? '#7dd3ff' : isAmmo ? '#ffe0a8' : '#7dffb0';
      const bob = Math.sin(elapsed * 3 + it.x) * 3;
      ctx.fillStyle = 'rgba(20,32,26,.8)';
      ctx.beginPath();
      ctx.arc(it.x, it.y + bob, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = edge;
      ctx.font = '700 13px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isCache ? '补' : isAmmo ? '弹' : isWeapon ? '武' : isShield ? '盾' : '+', it.x, it.y + 5 + bob);
    }
    // 回声档案收集点
    for (const lg of logs) {
      if (lg.taken) continue;
      const bob = Math.sin(elapsed * 2.6 + lg.x) * 3;
      const near = Math.abs(player.x - lg.x) < 70 && Math.abs(player.y - lg.y) < 120;
      ctx.fillStyle = 'rgba(28,22,12,.85)';
      rr(lg.x - 15, lg.y - 48 + bob, 30, 24, 5);
      ctx.fill();
      ctx.strokeStyle = near ? '#ffe0a8' : '#e8843c';
      ctx.lineWidth = near ? 2.5 : 1.8;
      ctx.stroke();
      ctx.fillStyle = '#ffcf9a';
      ctx.font = '700 13px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('档', lg.x, lg.y - 31 + bob);
    }
    // 特殊奖励事件（v0.39）：救援舱 / 军需箱 / 救援信号
    for (const ev of events) {
      if (ev.opened) continue;
      const info = EVENT_LABEL[ev.type];
      const bob = Math.sin(elapsed * 2.4 + ev.x) * 3;
      const near = nearEvent(ev);
      ctx.fillStyle = 'rgba(16,24,20,.85)';
      ctx.beginPath();
      ctx.arc(ev.x, ev.y + bob, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = near ? '#ffe0a8' : info.color;
      ctx.lineWidth = near ? 3 : 2;
      ctx.stroke();
      ctx.fillStyle = info.color;
      ctx.font = '700 15px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(info.char, ev.x, ev.y + 5 + bob);
      if (near) {
        ctx.fillStyle = '#ffe0a8';
        ctx.font = '600 13px "PingFang SC", sans-serif';
        ctx.fillText('按 ' + keyDisplay(keyFor('interact')) + ' ' + info.hint, ev.x, ev.y - 48);
      }
    }

    // 改件容器
    if (rewardNode && !rewardNode.opened) {
      const near = nearReward();
      ctx.fillStyle = '#26302a';
      ctx.beginPath();
      ctx.arc(rewardNode.x, rewardNode.y - 26, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = near ? '#ffe0a8' : '#b7e34a';
      ctx.lineWidth = near ? 3 : 2;
      ctx.stroke();
      ctx.fillStyle = '#b7e34a';
      ctx.font = '700 14px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('件', rewardNode.x, rewardNode.y - 21);
      if (near) {
        ctx.fillStyle = '#ffe0a8';
        ctx.font = '600 13px "PingFang SC", sans-serif';
        ctx.fillText('按 ' + keyDisplay(keyFor('interact')) + ' 开启改件容器', rewardNode.x, rewardNode.y - 52);
      }
    }

    // 死亡演出与敌人
    drawCorpses();
    for (const e of enemies) if (!e.dead) drawTopdownEnemy(e);

    // 玩家
    drawTopdownPlayer();
    drawBeacon();
    drawBossDeath();

    // 子弹
    for (const b of bullets) {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 粒子
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 锁定框
    if (aimTarget) {
      const t = aimTarget;
      ctx.strokeStyle = 'rgba(87,208,195,.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(t.x - 26, t.y - 26, 52, 52);
    }
  }

  function drawTopdownEnemy(e) {
    const cx = e.x;
    const cy = e.y - e.h / 2;
    if (e.type === 'boss') {
      drawHatchery(e);
      return;
    }
    // v0.38：俯视关也接位图立绘（预警 / 贴脸切攻击帧），缺图时退回矢量圆点
    const base = enemyArt[e.type];
    if (base) {
      const useAttack = !!enemyAttackArt[e.type] && enemyAttackPose(e);
      const hitK = e.flash > 0 ? clamp(e.flash / 0.12, 0, 1) : 0;
      const img = useAttack ? enemyAttackArt[e.type]
        : (hitK > 0 && enemyHitArt[e.type] ? enemyHitArt[e.type] : base);
      const floating = e.type === 'drone' || e.type === 'sniperDrone';
      const k = useAttack && ENEMY_ATTACK_CFG[e.type] ? ENEMY_ATTACK_CFG[e.type].k : 1;
      const h = e.h * (floating ? 1.35 : 1.12) * k;
      const w = h * (img.width / img.height);
      const facing = player.x < cx ? -1 : 1;
      const stopK = (e.hitStop || 0) > 0 ? 1 : 0;
      const kick = (e.recoil || 0) * (e.recoilDir || 1) * 6;
      const bob = stopK ? 0 : Math.sin(elapsed * 3.2 + e.x * 0.03) * (floating ? 3 : 1);
      // 落地投影先画在脚下，再把立绘底边贴到判定盒底部
      ctx.fillStyle = 'rgba(4,10,8,.3)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + e.h * 0.28, Math.max(16, e.w * 0.34), 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      try { ctx.filter = hitK > 0 ? 'brightness(1.8)' : 'brightness(1.22)'; } catch (err2) { /* 忽略 */ }
      ctx.translate(cx + kick, cy + e.h * 0.5 + bob - 2);
      if (hitK > 0) {
        ctx.scale(1 + 0.06 * hitK, 1 - 0.07 * hitK);
        if (stopK) ctx.rotate((e.recoilDir || 1) * -0.05 * hitK);
      }
      if (facing < 0) ctx.scale(-1, 1);
      ctx.drawImage(img, -w * 0.5, -h, w, h);
      ctx.restore();
    } else {
      const body = e.flash > 0 ? '#fff6dc' : e.type === 'walker' ? '#b9b09b'
        : e.type === 'spitter' || e.type === 'researcher' ? '#c9c2ad'
          : e.type === 'linkCell' ? '#7fae3c'
            : e.type === 'shieldTrooper' ? '#6f7d86' : '#9fb6ae';
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(18, e.w * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,32,26,.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 朝向玩家的枪口 / 盾牌
    const a = Math.atan2((player.y - player.h / 2) - cy, player.x - cx);
    if (e.type === 'spitter' || e.type === 'researcher' || e.type === 'sniperDrone' || e.type === 'drone') {
      ctx.strokeStyle = '#ff9a6a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
      ctx.stroke();
    }
    if (e.type === 'shieldTrooper') {
      ctx.strokeStyle = '#c9d2c6';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, 26, a - 0.9, a + 0.9);
      ctx.stroke();
    }
    if (e.tele > 0) {
      ctx.strokeStyle = 'rgba(255,122,92,.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (e.hp < e.maxHp) {
      const w = Math.max(36, e.w * 0.8);
      ctx.fillStyle = 'rgba(20,28,22,.7)';
      ctx.fillRect(cx - w / 2, cy - 34, w, 5);
      ctx.fillStyle = '#b7e34a';
      ctx.fillRect(cx - w / 2, cy - 34, w * (e.hp / e.maxHp), 5);
    }
  }

  function drawTopdownPlayer() {
    const p = player;
    const cx = p.x;
    const cy = p.y - p.h / 2;
    const ang = p.rollTime > 0 ? p.rollAngle : topdownAimAngle();

    // 翻滚残影
    if (p.rollTime > 0) {
      ctx.fillStyle = 'rgba(169,238,227,.22)';
      ctx.beginPath();
      ctx.arc(cx - Math.cos(ang) * 22, cy - Math.sin(ang) * 22, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = p.invuln > 0 ? '#a9eee3' : '#d8fff7';
    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b3a31';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 枪口
    const gunColor = weapon === 'shotgun' ? '#c9a26a' : weapon === 'rail' ? '#7fb6d8' : weapon === 'grenade' ? '#a8a06a' : '#cfd8ce';
    ctx.strokeStyle = gunColor;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * 34, cy + Math.sin(ang) * 34);
    ctx.stroke();
    if (p.muzzle > 0) {
      ctx.save();
      ctx.translate(cx + Math.cos(ang) * 40, cy + Math.sin(ang) * 40);
      ctx.rotate(ang);
      drawMuzzleFlash(0, 0);
      ctx.restore();
    }
  }

  function drawWorld() {
    if (isTopdown()) {
      drawTopdownWorld();
      return;
    }
    const th = currentTheme();
    for (const b of blocks) {
      // 悬空方块在地面上留一道投影，落地关系更清楚
      if (b.y + b.h <= GROUND_Y + 1) {
        ctx.fillStyle = 'rgba(4,10,8,.34)';
        ctx.fillRect(b.x + 8, b.y + b.h, Math.max(0, b.w - 16), 14);
      }
      const groundArt = artPresent() && th.bright && b.y === GROUND_Y;
      ctx.fillStyle = groundArt
        ? vgrad(b.y, b.y + b.h, shade(th.ground, 0.06), shade(th.ground, -0.52))
        : vgrad(b.y, b.y + b.h, shade(th.ground, 0.42), shade(th.ground, -0.34));
      ctx.fillRect(b.x, b.y, b.w, b.h);
      // 石面斑驳：确定性椭圆斑块，让大色块有“被风化过”的层次（有背景图的地面改用裂缝/碎石）
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x, b.y, b.w, b.h);
      ctx.clip();
      if (!groundArt) {
        for (let mi = 0; mi < Math.max(4, Math.floor(b.w / 46)); mi += 1) {
          const mx = b.x + hash01(b.x * 0.7 + mi * 3.1) * b.w;
          const my = b.y + hash01(b.x * 1.3 + mi * 5.7) * b.h;
          const mr = 10 + hash01(b.x + mi * 7.7) * 22;
          ctx.fillStyle = alpha(shade(th.ground, mi % 2 ? 0.22 : -0.3), 0.16);
          ctx.beginPath();
          ctx.ellipse(mx, my, mr, mr * 0.5, hash01(mi + b.x) * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 湿石板地面：裂缝 + 碎石 + 湿痕，避免地面变成一条灰带
      if (groundArt) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(b.x, b.y, b.w, b.h);
        ctx.clip();
        ctx.strokeStyle = 'rgba(18,34,28,.34)';
        ctx.lineWidth = 1.4;
        for (let ci = 0; ci < Math.floor(b.w / 120); ci += 1) {
          const sx = b.x + 40 + hash01(b.x + ci * 3) * (b.w - 80);
          let cy2 = b.y + 2;
          let cxx = sx;
          ctx.beginPath();
          ctx.moveTo(cxx, cy2);
          for (let seg = 0; seg < 3; seg += 1) {
            cxx += (hash01(sx + seg) - 0.5) * 26;
            cy2 += 12 + hash01(sx + seg * 2) * 14;
            ctx.lineTo(cxx, cy2);
          }
          ctx.stroke();
        }
        for (let pi = 0; pi < Math.floor(b.w / 60); pi += 1) {
          const px2 = b.x + 20 + hash01(b.x + pi * 5.1) * (b.w - 40);
          const py2 = b.y + 14 + hash01(b.x + pi * 2.3) * (b.h - 26);
          const pr = 1.5 + hash01(pi) * 2.4;
          ctx.fillStyle = 'rgba(30,52,44,.32)';
          ctx.beginPath();
          ctx.ellipse(px2, py2 + 1, pr * 1.3, pr * 0.7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(226,238,226,.55)';
          ctx.beginPath();
          ctx.ellipse(px2, py2, pr, pr * 0.6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(40,86,74,.18)';
        for (let wi = 0; wi < Math.floor(b.w / 220); wi += 1) {
          const wx = b.x + 40 + hash01(b.x + wi * 7.3) * (b.w - 120);
          ctx.beginPath();
          ctx.ellipse(wx, b.y + 34, 40 + hash01(wi) * 30, 9, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      // 底部接触阴影
      ctx.fillStyle = 'rgba(6,16,12,.26)';
      ctx.fillRect(b.x, b.y + b.h - 7, b.w, 7);
      // 顶面受光带 + 高光细线
      ctx.fillStyle = alpha(th.edge, 0.8);
      ctx.fillRect(b.x, b.y, b.w, 4);
      ctx.fillStyle = alpha(shade(th.edge, 0.5), 0.65);
      ctx.fillRect(b.x, b.y, b.w, 1);
      // 地面碎屑：确定性分布，保证跑道有材质而不脏
      if (b.y === GROUND_Y) {
        ctx.fillStyle = 'rgba(190,215,200,.07)';
        for (let gx = b.x + 20; gx < b.x + b.w; gx += 37) {
          const hy = hash01(gx);
          ctx.fillRect(gx, b.y + 10 + hy * (b.h - 20), 6 + hy * 10, 2);
        }
      }
      // 边缘压暗，避免方块糊成一片
      ctx.strokeStyle = 'rgba(4,10,8,.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
      // 材质接缝：每 80 px 一道，越往下越暗
      ctx.strokeStyle = 'rgba(0,0,0,.22)';
      ctx.lineWidth = 1;
      for (let x = b.x + 40; x < b.x + b.w; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, b.y + 4);
        ctx.lineTo(x, b.y + b.h);
        ctx.stroke();
      }
      // 铆钉：只画在能看见的上沿，数量随宽度走
      const rivets = Math.min(10, Math.floor(b.w / 90));
      for (let i = 0; i < rivets; i += 1) {
        const rx = b.x + 45 + i * 90;
        if (rx > b.x + b.w - 20) break;
        ctx.fillStyle = alpha(th.edge, 0.35);
        ctx.beginPath();
        ctx.arc(rx, b.y + 12, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // 白昼关：方块顶部爬一层青绿苔藓，呼应“植被吞没废墟”
      if (th.bright) {
        ctx.fillStyle = 'rgba(52,118,98,.5)';
        for (let gx = b.x + 18; gx < b.x + b.w - 6; gx += 54) {
          const hh = 4 + hash01(gx) * 7;
          ctx.beginPath();
          ctx.moveTo(gx - 7, b.y + 1);
          ctx.quadraticCurveTo(gx, b.y - hh, gx + 7, b.y + 1);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // 有背景图时，地面接缝再压一层不规则植被与草叶，遮住方块和画面之间的直线切口
    if (artPresent() && th.bright) {
      const left = camera.x - 80;
      for (let gx = Math.floor(left / 84) * 84; gx < left + W + 160; gx += 84) {
        const hh = 10 + hash01(gx) * 16;
        const ww = 52 + hash01(gx + 7) * 46;
        ctx.fillStyle = 'rgba(26,64,52,.5)';
        ctx.beginPath();
        ctx.moveTo(gx - ww / 2, GROUND_Y + 2);
        ctx.quadraticCurveTo(gx - ww * 0.2, GROUND_Y - hh, gx, GROUND_Y - hh * 0.7);
        ctx.quadraticCurveTo(gx + ww * 0.25, GROUND_Y - hh * 1.1, gx + ww / 2, GROUND_Y + 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(40,92,74,.55)';
      ctx.lineWidth = 2;
      for (let gx = Math.floor(left / 26) * 26; gx < left + W + 60; gx += 26) {
        const hh = 8 + hash01(gx * 1.3) * 14;
        ctx.beginPath();
        ctx.moveTo(gx, GROUND_Y + 2);
        ctx.quadraticCurveTo(gx + 2, GROUND_Y - hh * 0.6, gx + (hash01(gx) - 0.5) * 12, GROUND_Y - hh);
        ctx.stroke();
      }
    }

    // 低矮通道警示
    ctx.fillStyle = 'rgba(232,176,74,.18)';
    ctx.fillRect(900, 528, 250, 8);
    ctx.fillStyle = '#d9b25a';
    ctx.font = '600 12px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('低矮通道 · 蹲下通过', 1025, 492);

    const pj = platformShake > 0 ? Math.sin(elapsed * 70) * 4 : 0;
    for (const p of platforms) {
      // 平台在地面上的投影
      ctx.fillStyle = 'rgba(4,10,8,.26)';
      ctx.fillRect(p.x + 10, GROUND_Y + 2, Math.max(0, p.w - 20), 10);
      ctx.fillStyle = vgrad(p.y + pj, p.y + pj + p.h, th.bright ? '#a9bcb1' : '#59736a', th.bright ? '#40534c' : '#22322b');
      ctx.fillRect(p.x, p.y + pj, p.w, p.h);
      ctx.fillStyle = alpha(th.edge, 0.75);
      ctx.fillRect(p.x, p.y + pj, p.w, 3);
      // 底面桁架：几道斜撑，让平台看起来是搭出来的
      ctx.strokeStyle = 'rgba(0,0,0,.35)';
      ctx.lineWidth = 1.5;
      for (let x = p.x + 12; x < p.x + p.w - 8; x += 34) {
        ctx.beginPath();
        ctx.moveTo(x, p.y + pj + p.h);
        ctx.lineTo(x + 16, p.y + pj + 3);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(200,225,210,.35)';
      for (let x = p.x + 6; x < p.x + p.w - 4; x += 46) {
        ctx.beginPath();
        ctx.arc(x, p.y + pj + 7, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      if (th.bright) {
        ctx.fillStyle = 'rgba(52,118,98,.55)';
        for (let gx = p.x + 10; gx < p.x + p.w - 6; gx += 40) {
          const hh = 3 + hash01(gx) * 5;
          ctx.beginPath();
          ctx.moveTo(gx - 5, p.y + pj + 1);
          ctx.quadraticCurveTo(gx, p.y + pj - hh, gx + 5, p.y + pj + 1);
          ctx.closePath();
          ctx.fill();
        }
      }
      if (p.move) {
        const blink = 0.55 + Math.sin(elapsed * 6) * 0.35;
        ctx.fillStyle = 'rgba(232,132,60,' + blink.toFixed(2) + ')';
        ctx.fillRect(p.x, p.y + pj, 6, p.h);
        ctx.fillRect(p.x + p.w - 6, p.y + pj, 6, p.h);
      }
    }

    // 激光栅栏：关闭时完全不可见，预警虚线闪烁，开启时是高亮光幕。
    for (const l of (currentLevel().lasers || [])) {
      const st = laserPhase(l);
      if (st === 'off') continue;
      ctx.save();
      if (st === 'on') {
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = '#ff7a5c';
        ctx.lineWidth = 6;
        ctx.shadowColor = '#ff7a5c';
        ctx.shadowBlur = 16;
      } else {
        ctx.globalAlpha = 0.45 + Math.sin(elapsed * 20) * 0.2;
        ctx.strokeStyle = '#ffb15c';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
      }
      ctx.beginPath();
      ctx.moveTo(l.x, l.y1);
      ctx.lineTo(l.x, l.y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 水位段：涨潮时平面上升，没过脚面就会减速掉血。
    const water = currentLevel().water;
    if (water) {
      const wy = waterYAt();
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = '#2e6f6a';
      ctx.fillRect(water.x1, wy, water.x2 - water.x1, GROUND_Y + 18 - wy);
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = '#8fd8cd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let wx = water.x1; wx <= water.x2; wx += 24) {
        const yy = wy + Math.sin(wx * 0.05 + elapsed * 2) * 2;
        if (wx === water.x1) ctx.moveTo(wx, yy);
        else ctx.lineTo(wx, yy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 可破坏孢子囊
    for (const sp of spores) {
      if (sp.dead) continue;
      const sway = Math.sin(elapsed * 2 + sp.x) * 3;
      groundShadow(sp.x, sp.y + 2, 26, 0.26);
      if (sp.flash > 0) {
        ctx.fillStyle = '#fff6dc';
      } else {
        const sac = ctx.createRadialGradient(sp.x + sway - 8, sp.y - 54, 4, sp.x + sway, sp.y - 40, 40);
        sac.addColorStop(0, 'rgba(226,255,150,.95)');
        sac.addColorStop(0.6, 'rgba(183,227,74,.85)');
        sac.addColorStop(1, 'rgba(96,136,40,.9)');
        ctx.fillStyle = sac;
      }
      ctx.beginPath();
      ctx.ellipse(sp.x + sway, sp.y - 40, 28, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(60,90,30,.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 半透明内囊与孢子点
      ctx.fillStyle = 'rgba(240,255,190,.35)';
      ctx.beginPath();
      ctx.ellipse(sp.x + sway - 7, sp.y - 48, 10, 14, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(40,70,24,.55)';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.arc(sp.x + sway + i * 12, sp.y - 48 + i * 9, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (sp.hp < sp.maxHp) {
        ctx.fillStyle = 'rgba(20,28,22,.7)';
        ctx.fillRect(sp.x - 26, sp.y - 88, 52, 5);
        ctx.fillStyle = '#b7e34a';
        ctx.fillRect(sp.x - 26, sp.y - 88, 52 * (sp.hp / sp.maxHp), 5);
      }
    }

    // 检查点
    for (const cp of checkpoints) {
      const cpPulse = 0.5 + Math.sin(elapsed * 3 + cp.x) * 0.5;
      groundShadow(cp.x, GROUND_Y + 2, 20, 0.24);
      ctx.strokeStyle = cp.active ? '#e8843c' : '#5c6b61';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cp.x, GROUND_Y);
      ctx.lineTo(cp.x, GROUND_Y - 96);
      ctx.stroke();
      ctx.fillStyle = cp.active ? '#e8843c' : '#4a5a50';
      ctx.beginPath();
      ctx.moveTo(cp.x, GROUND_Y - 96);
      ctx.lineTo(cp.x + 44, GROUND_Y - 82);
      ctx.lineTo(cp.x, GROUND_Y - 66);
      ctx.closePath();
      ctx.fill();
      if (cp.active) {
        const glow = ctx.createRadialGradient(cp.x, GROUND_Y - 50, 4, cp.x, GROUND_Y - 50, 90);
        glow.addColorStop(0, 'rgba(232,132,60,.25)');
        glow.addColorStop(1, 'rgba(232,132,60,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(cp.x - 90, GROUND_Y - 140, 180, 180);
        // 激活后的信号环：从旗顶向外扩散
        ctx.strokeStyle = 'rgba(255,189,134,' + (cpPulse * 0.5).toFixed(2) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cp.x, GROUND_Y - 96, 14 + cpPulse * 10, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Boss 战场封锁
    if (bossArena.active && !bossArena.cleared) {
      ctx.fillStyle = 'rgba(232,132,60,.10)';
      ctx.fillRect(3418, 400, 12, 250);
      ctx.strokeStyle = 'rgba(232,132,60,.7)';
      ctx.lineWidth = 2;
      for (let y = 410; y < 650; y += 22) {
        ctx.beginPath();
        ctx.moveTo(3418, y);
        ctx.lineTo(3430, y + 12);
        ctx.stroke();
      }
    }

    // Boss 横扫光束
    for (const bm of beams) {
      const a = Math.max(0, bm.life / bm.max);
      ctx.globalAlpha = 0.35 + a * 0.65;
      ctx.fillStyle = bm.color;
      ctx.fillRect(bm.x1, bm.y - 6, bm.x2 - bm.x1, 12);
      ctx.globalAlpha = 1;
    }

    // 二阶段组合：酸雨落点与地面震荡波
    if (boss && !boss.dead && boss.action === 'tele' && boss.attack === 'quakeRain') {
      const pulse = 0.55 + Math.sin(elapsed * 18) * 0.2;
      for (const targetX of boss.rainTargets) drawAcidMark(targetX, pulse);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = '#ff9a6a';
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.moveTo(bossArena.left, GROUND_Y - 12);
      ctx.lineTo(boss.x - 96, GROUND_Y - 12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffe0a8';
      ctx.font = '600 14px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('离开落点 · 跳过震荡波', boss.x - 310, GROUND_Y - 72);
      ctx.restore();
    }

    // 二阶段：两段扫描预警（先跳低位，再卧高位）
    if (boss && !boss.dead && boss.action === 'tele' && boss.attack === 'sweep') {
      const pulse = 0.5 + Math.sin(elapsed * 20) * 0.25;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.setLineDash([18, 10]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ff7a5c';
      ctx.beginPath();
      ctx.moveTo(bossArena.left, 620);
      ctx.lineTo(boss.x, 620);
      ctx.stroke();
      ctx.strokeStyle = '#ffb15c';
      ctx.beginPath();
      ctx.moveTo(bossArena.left, 575);
      ctx.lineTo(boss.x, 575);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffe0a8';
      ctx.font = '600 14px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('先跳过低位 · 再卧倒躲高位', boss.x - 320, 545);
      ctx.restore();
    }

    // 二阶段：荚囊落点
    if (boss && !boss.dead && boss.action === 'tele' && boss.attack === 'pod') {
      const pulse = 0.55 + Math.sin(elapsed * 16) * 0.2;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = 'rgba(183,227,74,.22)';
      ctx.strokeStyle = '#b7e34a';
      ctx.lineWidth = 2;
      for (const px of boss.podXs) {
        ctx.beginPath();
        ctx.ellipse(px, GROUND_Y - 2, 40, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#ffe0a8';
      ctx.font = '600 14px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('荚囊投放 · 离开阴影', boss.podXs[0] + 90, GROUND_Y - 70);
      ctx.restore();
    }

    // 二阶段：重踩落点
    if (boss && !boss.dead && boss.action === 'tele' && boss.attack === 'stomp') {
      const pulse = 0.45 + Math.sin(elapsed * 22) * 0.25;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = 'rgba(255,122,92,.22)';
      ctx.fillRect(boss.stompX - 90, GROUND_Y - 60, 180, 60);
      ctx.strokeStyle = '#ff7a5c';
      ctx.lineWidth = 3;
      ctx.strokeRect(boss.stompX - 90, GROUND_Y - 60, 180, 60);
      ctx.fillStyle = '#ffe0a8';
      ctx.font = '600 14px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('重踩 · 离开落点', boss.stompX, GROUND_Y - 76);
      ctx.restore();
    }

    for (const h of hazards) {
      if (h.kind === 'acidMark') {
        drawAcidMark(h.x, 0.25 + 0.65 * (h.life / h.max));
      } else if (h.kind === 'wave') {
        ctx.save();
        ctx.globalAlpha = Math.min(1, h.life * 3);
        ctx.fillStyle = '#ff9a6a';
        ctx.beginPath();
        ctx.moveTo(h.x - 26, GROUND_Y);
        ctx.lineTo(h.x - 13, GROUND_Y - 32);
        ctx.lineTo(h.x, GROUND_Y);
        ctx.lineTo(h.x + 13, GROUND_Y - 24);
        ctx.lineTo(h.x + 26, GROUND_Y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (h.kind === 'stompCrack') {
        ctx.save();
        ctx.globalAlpha = Math.max(0, h.life / h.max);
        ctx.strokeStyle = '#ff9a6a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = -2; i <= 2; i += 1) {
          ctx.moveTo(h.x + i * 26, GROUND_Y);
          ctx.lineTo(h.x + i * 26 + 14, GROUND_Y - 26 - Math.abs(i) * 4);
        }
        ctx.stroke();
        ctx.restore();
      } else if (h.kind === 'scanColumn') {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, h.life / h.max)) * 0.85;
        const beam = ctx.createLinearGradient(h.x - 20, 0, h.x + 20, 0);
        beam.addColorStop(0, 'rgba(154,216,255,0)');
        beam.addColorStop(0.5, '#d8f2ff');
        beam.addColorStop(1, 'rgba(154,216,255,0)');
        ctx.fillStyle = beam;
        ctx.fillRect(h.x - 20, h.y1, 40, h.y2 - h.y1);
        ctx.restore();
      } else if (h.kind === 'rock') {
        ctx.save();
        // 落点阴影：越接近地面越实。
        const near = clamp(1 - (GROUND_Y - 20 - h.y) / 600, 0.15, 1);
        ctx.globalAlpha = 0.25 + 0.5 * near;
        ctx.fillStyle = '#1a201c';
        ctx.beginPath();
        ctx.ellipse(h.x, GROUND_Y - 6, 30 * near, 9 * near, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#c8bfa6';
        ctx.beginPath();
        ctx.arc(h.x, h.y, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#8b8674';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 拾取物
    for (const it of pickups) {
      if (it.taken) continue;
      const bob = Math.sin(elapsed * 3 + it.x) * 4;
      const isAmmo = it.type === 'ammo';
      const isCache = it.type === 'cache';
      const isWeapon = it.type === 'weapon';
      const isShield = it.type === 'shield';
      const edge = isCache ? '#e8843c' : isWeapon ? '#9ad8ff' : isShield ? '#7dd3ff' : isAmmo ? '#ffe0a8' : '#7dffb0';
      // 地面投影 + 光晕，让补给在暗背景里能被一眼看到
      ctx.fillStyle = 'rgba(4,10,8,.28)';
      ctx.beginPath();
      ctx.ellipse(it.x, it.y - 4, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      const halo = ctx.createRadialGradient(it.x, it.y - 20 + bob, 2, it.x, it.y - 20 + bob, 44);
      halo.addColorStop(0, alpha(edge, 0.22));
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(it.x - 44, it.y - 64 + bob, 88, 88);
      ctx.fillStyle = vgrad(it.y - 34 + bob, it.y - 6 + bob,
        shade(isCache ? '#5a4230' : isAmmo ? '#4e4a34' : isWeapon ? '#2f4a5c' : isShield ? '#31506a' : '#35503f', 0.2),
        shade(isCache ? '#2a1e16' : isAmmo ? '#262619' : isWeapon ? '#16242e' : isShield ? '#152530' : '#1d2a22', -0.1));
      rr(it.x - 18, it.y - 34 + bob, 36, 28, 5);
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      ctx.stroke();
      // 顶面高光
      ctx.fillStyle = alpha(edge, 0.35);
      ctx.fillRect(it.x - 14, it.y - 31 + bob, 28, 2);
      ctx.fillStyle = isCache ? '#ffbd86' : isAmmo ? '#ffe0a8' : isWeapon ? '#9ad8ff' : isShield ? '#7dd3ff' : '#7dffb0';
      ctx.font = '700 14px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isCache ? '补' : isAmmo ? '弹' : isWeapon ? '武' : isShield ? '盾' : '+', it.x, it.y - 14 + bob);
      if (isWeapon) {
        ctx.fillStyle = 'rgba(154,216,255,.85)';
        ctx.font = '600 12px "PingFang SC", sans-serif';
        ctx.fillText(weaponName(it.weapon), it.x, it.y - 44 + bob);
      }
    }
    // 回声档案收集点
    for (const lg of logs) {
      if (lg.taken) continue;
      const bob = Math.sin(elapsed * 2.6 + lg.x) * 3;
      const near = Math.hypot(player.x - lg.x, player.y - lg.y) < 90;
      ctx.fillStyle = 'rgba(28,22,12,.88)';
      rr(lg.x - 15, lg.y - 44 + bob, 30, 24, 5);
      ctx.fill();
      ctx.strokeStyle = near ? '#ffe0a8' : '#e8843c';
      ctx.lineWidth = near ? 2.5 : 1.8;
      ctx.stroke();
      ctx.fillStyle = '#ffcf9a';
      ctx.font = '700 13px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('档', lg.x, lg.y - 27 + bob);
    }
    // 特殊奖励事件（v0.39）：救援舱 / 军需箱 / 救援信号
    for (const ev of events) {
      if (ev.opened) continue;
      const info = EVENT_LABEL[ev.type];
      const ey = ev.y === undefined ? GROUND_Y : ev.y;
      const bob = Math.sin(elapsed * 2.4 + ev.x) * 3;
      const near = nearEvent(ev);
      ctx.fillStyle = 'rgba(16,24,20,.88)';
      rr(ev.x - 24, ey - 58 + bob, 48, 44, 8);
      ctx.fill();
      ctx.strokeStyle = near ? '#ffe0a8' : info.color;
      ctx.lineWidth = near ? 3 : 2;
      ctx.stroke();
      ctx.fillStyle = info.color;
      ctx.font = '700 18px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(info.char, ev.x, ey - 29 + bob);
      if (near) {
        ctx.fillStyle = '#ffe0a8';
        ctx.font = '600 14px "PingFang SC", sans-serif';
        ctx.fillText('按 ' + keyDisplay(keyFor('interact')) + ' ' + info.hint, ev.x, ey - 86);
      }
    }

    // 改件容器（精英哨戒炮掉落）
    if (rewardNode && !rewardNode.opened) {
      const bob = Math.sin(elapsed * 2.4) * 3;
      const near = nearReward();
      ctx.fillStyle = '#26302a';
      rr(rewardNode.x - 26, GROUND_Y - 46 + bob, 52, 46, 6);
      ctx.fill();
      ctx.strokeStyle = near ? '#ffe0a8' : '#b7e34a';
      ctx.lineWidth = near ? 3 : 2;
      ctx.stroke();
      ctx.fillStyle = '#b7e34a';
      ctx.font = '700 16px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('件', rewardNode.x, GROUND_Y - 16 + bob);
      if (near) {
        ctx.fillStyle = '#ffe0a8';
        ctx.font = '600 14px "PingFang SC", sans-serif';
        ctx.fillText('按 ' + keyDisplay(keyFor('interact')) + ' 开启改件容器', rewardNode.x, GROUND_Y - 62);
      }
    }

    drawCorpses();
    for (const e of enemies) if (!e.dead) drawEnemy(e);
    drawPlayer();
    drawBeacon();
    drawBossDeath();

    // 自动索敌锁定标记
    const lock = aimTarget;
    if (lock) {
      const x = lock.x, y = lock.y, s = 20, c = 8;
      ctx.strokeStyle = 'rgba(87,208,195,.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - s, y - s + c); ctx.lineTo(x - s, y - s); ctx.lineTo(x - s + c, y - s);
      ctx.moveTo(x + s - c, y - s); ctx.lineTo(x + s, y - s); ctx.lineTo(x + s, y - s + c);
      ctx.moveTo(x - s, y + s - c); ctx.lineTo(x - s, y + s); ctx.lineTo(x - s + c, y + s);
      ctx.moveTo(x + s - c, y + s); ctx.lineTo(x + s, y + s); ctx.lineTo(x + s, y + s - c);
      ctx.stroke();
    }

    for (const b of bullets) {
      ctx.globalAlpha = b.acid ? 0.95 : 1;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 多臂实验体：培养舱里的半机械躯体，两条可破坏手臂挡在核心前。
  function drawMultiarm(e) {
    const x = e.x;
    const y = e.y;
    const phase2 = e.phase === 2;
    const hasBody = !!bossArt.multiarmBody;

    // 有立绘时：手臂垫在躯干后面，臂力条单独补（随动作帧一起位移）
    const armT = hasBody ? multiarmPoseTransform(e) : null;
    // 逐帧动作图里双臂连在躯干上：只有两臂都未折断时才用，断臂时回退拆件，避免断臂“复活”
    const act = (hasBody && (e.arms || []).every(a => !a.dead))
      ? bossActionArt(e, 'multiarmWindup', 'multiarmStrike') : null;
    const cfg = act ? BOSS_ACTION_CFG[act.key] : null;
    if (hasBody) {
      if (act) {
        drawMultiarmActionArt(e, act, cfg);
      } else {
        drawMultiarmArmsArt(e);
        drawMultiarmBodyArt(e);
      }
      for (const arm of (e.arms || [])) {
        if (arm.dead || arm.hp >= arm.maxHp) continue;
        const bx = act ? x + arm.side * cfg.bar[0] : x + armT.dx + arm.side * 94;
        const by = act ? y + cfg.bar[1] : y - 186 + armT.dy;
        ctx.fillStyle = 'rgba(20,28,22,.7)';
        ctx.fillRect(bx - 26, by, 52, 6);
        ctx.fillStyle = '#d8b48a';
        ctx.fillRect(bx - 26, by, 52 * (arm.hp / arm.maxHp), 6);
      }
    }

    if (!hasBody) {
    // 底座：金属渐变 + 接触阴影
    groundShadow(x, y + 4, 62, 0.34);
    ctx.fillStyle = vgrad(y - 44, y, '#6b7a70', '#3a463f');
    rr(x - 54, y - 40, 108, 40, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(16,24,20,.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(200,225,210,.25)';
    ctx.fillRect(x - 50, y - 38, 100, 2);

    // 躯干：上亮下暗 + 装甲接缝
    ctx.fillStyle = e.flash > 0 ? '#fff6dc' : vgrad(y - 186, y - 36, '#dde4d7', '#8d9a8f');
    rr(x - 62, y - 186, 124, 150, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,52,44,.55)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,52,44,.28)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - 62, y - 186 + i * 36);
      ctx.lineTo(x - 44, y - 186 + i * 36);
      ctx.moveTo(x + 44, y - 186 + i * 36);
      ctx.lineTo(x + 62, y - 186 + i * 36);
      ctx.stroke();
    }
    // 侧面线缆
    ctx.strokeStyle = 'rgba(60,72,60,.55)';
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + side * 58, y - 176);
      ctx.quadraticCurveTo(x + side * 74, y - 120, x + side * 66, y - 60);
      ctx.stroke();
    }

    // 培养管：玻璃感（外亮内暗 + 气泡）
    const tube = ctx.createLinearGradient(x - 40, 0, x + 40, 0);
    tube.addColorStop(0, 'rgba(169,238,227,.42)');
    tube.addColorStop(0.45, 'rgba(169,238,227,.12)');
    tube.addColorStop(1, 'rgba(169,238,227,.34)');
    ctx.fillStyle = tube;
    rr(x - 40, y - 176, 80, 116, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(169,238,227,.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(232,255,247,.35)';
    for (let i = 0; i < 4; i += 1) {
      const rise = ((elapsed * 22 + i * 34) % 108);
      ctx.beginPath();
      ctx.arc(x - 22 + (i * 15) % 44, y - 70 - rise, 2 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }

    // 手臂
    for (const arm of (e.arms || [])) {
      const side = arm.side;
      const active = !arm.dead;
      const shoulderX = x + side * 56;
      const shoulderY = y - 152;
      const handX = active
        ? x + side * (e.action === 'tele' && e.attack === 'sweepLow' ? 150 : 118)
        : x + side * 74;
      const handY = active ? y - 30 : y - 62;

      ctx.strokeStyle = arm.flash > 0 ? '#fff6dc' : active ? '#c9a679' : '#5c5a50';
      ctx.lineWidth = 15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY);
      ctx.lineTo(x + side * 96, y - 96);
      ctx.lineTo(handX, handY);
      ctx.stroke();
      // 手臂受光面：在主线外侧叠一条更细的亮线
      if (active) {
        ctx.strokeStyle = 'rgba(240,226,196,.5)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(shoulderX + side * 3, shoulderY - 3);
        ctx.lineTo(x + side * 96 + side * 3, y - 98);
        ctx.lineTo(handX + side * 2, handY - 4);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';

      // 爪：多根指节
      ctx.fillStyle = active ? '#a08f6c' : '#4e4c44';
      ctx.beginPath();
      ctx.arc(handX, handY, 16, 0, Math.PI * 2);
      ctx.fill();
      if (active) {
        ctx.strokeStyle = '#e6d6b2';
        ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.moveTo(handX + side * 8, handY + i * 6);
          ctx.lineTo(handX + side * 26, handY + i * 10);
          ctx.stroke();
        }
      } else {
        // v0.53：断臂残端——肩座处补撕裂残端与跳动火花
        ctx.save();
        ctx.translate(shoulderX, shoulderY);
        drawArmStump(e, side);
        ctx.restore();
      }

      // 手臂血条
      if (active && arm.hp < arm.maxHp) {
        ctx.fillStyle = 'rgba(20,28,22,.7)';
        ctx.fillRect(shoulderX - 26, shoulderY - 22, 52, 6);
        ctx.fillStyle = '#d8b48a';
        ctx.fillRect(shoulderX - 26, shoulderY - 22, 52 * (arm.hp / arm.maxHp), 6);
      }
    }
    }

    // 核心：跟着动作帧位移，蓄力时搏动更快；逐帧动作图的核心按标定坐标叠加
    const coreX = act ? x + cfg.core[0] : x + (armT ? armT.dx : 0);
    const coreY = act ? y + cfg.core[1] : bossCoreY(e) + (armT ? armT.dy : 0);
    const windupNow = act ? act.key === 'multiarmWindup' : (armT && armT.pose === 'windup');
    const pulse = 1 + Math.sin(elapsed * (windupNow ? 10 : 4)) * (windupNow ? 0.14 : 0.08);
    const glow = ctx.createRadialGradient(coreX, coreY, 4, coreX, coreY, 52);
    glow.addColorStop(0, phase2 ? 'rgba(255,122,92,.45)' : 'rgba(87,208,195,.4)');
    glow.addColorStop(1, 'rgba(87,208,195,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(coreX - 60, coreY - 60, 120, 120);
    if (bossArt.multiarmBody) {
      // 立绘已经有核心孔：只叠一层状态色，避免把美术的孔盖成一坨
      ctx.fillStyle = armsAlive(e) ? 'rgba(87,208,195,.5)' : 'rgba(255,177,92,.72)';
      ctx.beginPath();
      ctx.arc(coreX, coreY, 13 * pulse, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = armsAlive(e) ? '#5f8f84' : '#ffb15c';
      ctx.beginPath();
      ctx.arc(coreX, coreY, (phase2 ? 22 : 18) * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#d8fff7';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawCoreWear(coreX, coreY, bossArt.multiarmBody ? 13 : (phase2 ? 22 : 18), e, phase2 ? '#ff7a5c' : '#57d0c3', 29);
    // 约束环：平时是两道青绿色弧，破防后转为金色并加速
    const ringR = (phase2 ? 32 : 28) + Math.sin(elapsed * 3) * 2;
    ctx.strokeStyle = armsAlive(e) ? 'rgba(169,238,227,.45)' : 'rgba(255,177,92,.85)';
    ctx.lineWidth = 2.5;
    const spin = armsAlive(e) ? elapsed * 0.8 : elapsed * 2.4;
    for (let i = 0; i < 2; i += 1) {
      ctx.beginPath();
      ctx.arc(coreX, coreY, ringR, spin + i * Math.PI, spin + i * Math.PI + 2.1);
      ctx.stroke();
    }

    if (!armsAlive(e)) {
      ctx.fillStyle = '#fff0b8';
      ctx.font = '600 12px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('核心暴露', coreX, bossArt.multiarmBody ? y - 238 + (armT ? armT.dy : 0) : y - 208);
    }

    // 招式预警
    if (e.action === 'tele') {
      if (e.attack === 'sweepLow' || e.attack === 'sweepHigh') {
        const bandY = e.attack === 'sweepLow' ? 616 : 566;
        ctx.save();
        ctx.globalAlpha = 0.35 + Math.sin(elapsed * 18) * 0.2;
        ctx.fillStyle = '#ffb15c';
        ctx.fillRect(x - 520, bandY - 26, 610, 52);
        ctx.restore();
        ctx.fillStyle = '#ffd9c0';
        ctx.font = '600 13px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(e.attack === 'sweepLow' ? '跳跃' : '蹲伏', x - 260, bandY - 36);
      } else if (e.attack === 'slam') {
        ctx.save();
        ctx.globalAlpha = 0.4 + Math.sin(elapsed * 18) * 0.2;
        ctx.fillStyle = 'rgba(255,122,92,.35)';
        ctx.fillRect(e.slamX - 90, GROUND_Y - 220, 180, 220);
        ctx.restore();
        ctx.fillStyle = '#ffd9c0';
        ctx.font = '600 13px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('重砸', e.slamX, GROUND_Y - 232);
      }
    }
  }

  // 门神：两台护卫机一左一右，只有收起护盾的一侧会亮起核心。
  function drawGatekeeper(e) {
    const x = e.x;
    const y = e.y;
    const phase2 = e.phase === 2;
    const bodyFill = e.flash > 0 ? '#fff6dc' : '#9aa7b0';

    // 轨道底座与中央核心柱（v0.53 统一墨线部件 + 状态裂纹 / 余烬）
    const gateState = bossPartState(e);
    groundShadow(x, y + 4, 128, 0.34);
    drawInkPart(() => rr(x - 118, y - 34, 236, 34, 8), {
      box: { x: x - 118, y: y - 34, w: 236, h: 34 },
      top: '#67757e', mid: '#4a5760', bottom: '#283239',
      cracks: gateState.cracks, heat: gateState.heat * 0.35, seed: 59, line: 2.2,
    });
    // 导轨灯带
    ctx.fillStyle = 'rgba(154,216,255,.35)';
    ctx.fillRect(x - 110, y - 12, 220, 2);
    drawInkPart(() => rr(x - 26, y - 210, 52, 176, 10), {
      box: { x: x - 26, y: y - 210, w: 52, h: 176 },
      top: '#77858f', mid: '#56646d', bottom: '#333e45',
      cracks: gateState.cracks, heat: gateState.heat * 0.5, seed: 61, line: 2.2,
    });
    // 中央柱的能量槽
    for (let i = 0; i < 5; i += 1) {
      const ly = y - 192 + i * 32;
      ctx.fillStyle = 'rgba(154,216,255,' + (0.2 + 0.16 * Math.sin(elapsed * 3 + i)).toFixed(2) + ')';
      ctx.fillRect(x - 14, ly, 28, 6);
    }
    // 连接两侧机体的线缆
    ctx.strokeStyle = 'rgba(40,54,62,.75)';
    ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + side * 24, y - 150);
      ctx.quadraticCurveTo(x + side * 54, y - 158, x + side * 74, y - 150);
      ctx.stroke();
    }

    if (bossArt.gatekeeperPod) {
      drawGatekeeperArt(e);
    } else {
    for (const side of [-1, 1]) {
      const px = x + side * 78;
      const open = e.exposedSide === side;

      ctx.fillStyle = open
        ? vgrad(y - 220, y - 34, phase2 ? '#ffe9dd' : '#eef4fa', phase2 ? '#d8a898' : '#9fb2c2')
        : vgrad(y - 220, y - 34, shade('#9aa7b0', 0.12), shade('#9aa7b0', -0.32));
      if (e.flash > 0) ctx.fillStyle = bodyFill;
      rr(px - 44, y - 220, 88, 186, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(40,54,62,.55)';
      ctx.lineWidth = 3;
      ctx.stroke();
      // 机体装甲分块
      ctx.strokeStyle = 'rgba(40,54,62,.3)';
      ctx.lineWidth = 1.5;
      for (let i = 1; i <= 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(px - 44, y - 220 + i * 46);
        ctx.lineTo(px + 44, y - 220 + i * 46);
        ctx.stroke();
      }
      // 散热口
      ctx.fillStyle = 'rgba(20,30,36,.35)';
      for (let i = 0; i < 3; i += 1) {
        ctx.fillRect(px - 28 + i * 22, y - 60, 14, 5);
      }

      // 护盾板：收起时滑到机体下缘，开启时整块盖住机体。
      const plateY = open ? y - 92 : y - 216;
      ctx.fillStyle = open
        ? vgrad(plateY, plateY + 44, '#a9d4ee', '#4f88ad')
        : vgrad(plateY, plateY + 176, '#dfe6da', '#8b968a');
      rr(px - 50, plateY, 100, open ? 44 : 176, 8);
      ctx.fill();
      ctx.strokeStyle = '#6d7a82';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 盾面高光与铆钉
      ctx.fillStyle = 'rgba(255,255,255,.4)';
      ctx.fillRect(px - 44, plateY + 6, 4, (open ? 44 : 176) - 14);
      ctx.fillStyle = 'rgba(20,30,36,.3)';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(px + 30, plateY + 18 + i * 56, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (open) {
        const pulse = 1 + Math.sin(elapsed * 6) * 0.12;
        const cy = y - 150;
        const glow = ctx.createRadialGradient(px, cy, 4, px, cy, 46);
        glow.addColorStop(0, 'rgba(255,154,106,.5)');
        glow.addColorStop(1, 'rgba(255,154,106,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(px - 46, cy - 46, 92, 92);
        ctx.fillStyle = '#ff9a6a';
        ctx.beginPath();
        ctx.arc(px, cy, 16 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffe0d0';
        ctx.lineWidth = 2;
        ctx.stroke();
        drawCoreWear(px, cy, 16 * pulse, e, '#ff9a6a', 53);
      } else {
        ctx.fillStyle = '#6d7a82';
        ctx.beginPath();
        ctx.arc(px, y - 150, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    }

    // 招式预警
    if (e.action === 'tele') {
      ctx.textAlign = 'center';
      if (e.attack === 'scan') {
        ctx.save();
        ctx.globalAlpha = 0.35 + Math.sin(elapsed * 18) * 0.2;
        ctx.fillStyle = '#9ad8ff';
        ctx.fillRect(e.scanX - 20, 300, 40, GROUND_Y - 300);
        ctx.restore();
        ctx.fillStyle = '#d8f2ff';
        ctx.font = '600 13px "PingFang SC", sans-serif';
        ctx.fillText('扫描射线 · 横向拉开', e.scanX, 292);
      } else if (e.attack === 'charge') {
        const startX = e.chargeDir < 0 ? x - 620 : x;
        ctx.save();
        ctx.globalAlpha = 0.28 + Math.sin(elapsed * 16) * 0.15;
        ctx.fillStyle = '#ff9a6a';
        ctx.fillRect(startX, GROUND_Y - 250, 620, 250);
        ctx.restore();
        ctx.fillStyle = '#ffd9c0';
        ctx.font = '600 13px "PingFang SC", sans-serif';
        ctx.fillText('冲撞 · 跳过或翻滚', x + e.chargeDir * 300, GROUND_Y - 262);
      }
    }

    // 暴露侧提示
    ctx.fillStyle = '#ffd9c0';
    ctx.font = '600 12px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(e.exposedSide < 0 ? '◀ 左侧护盾收起' : '右侧护盾收起 ▶', x, y - 246);
  }

  // 门神：左右两台护卫机各一张立绘，护盾是独立部件——合上时整块盖住机体，
  // 收起时缩进底座只露上缘，露出的橙色核心仍由代码绘制。
  // 动作帧：蓄力后仰，冲撞前倾并前冲，受击整体后挫并换高亮受击帧。
  function drawGatekeeperArt(e) {
    const podBase = bossArt.gatekeeperPod;
    const shieldBase = bossArt.gatekeeperShield;
    if (!podBase) return;
    // 逐帧动作图：整幅双机（画面默认左机开盾、右机有盾），露右侧时水平镜像
    const act = bossActionArt(e, 'gatekeeperWindup', 'gatekeeperStrike');
    if (act) {
      const cfg = BOSS_ACTION_CFG[act.key];
      const pose = bossPose(e);
      const hitK = bossHitK(e);
      const h = cfg.h;
      const w = h * (act.img.width / act.img.height);
      const open = e.exposedSide > 0 ? 1 : -1;
      const shakeX = pose === 'hit' ? Math.sin(elapsed * 85) * 3 * hitK : 0;
      ctx.save();
      ctx.translate(e.x + shakeX, e.y + 2);
      if (open > 0) ctx.scale(-1, 1);
      ctx.save();
      applyBossMove(ctx, bossMovePose(e));
      ctx.drawImage(act.img, -w * cfg.ax, -h, w, h);
      ctx.restore();
      ctx.restore();
      // 暴露侧核心：位置随画面镜像同步，0 血线提示仍由外层绘制
      const cx = e.x + open * cfg.coreSide + shakeX;
      const cy = e.y + 2 + cfg.coreY;
      const pulse = 1 + Math.sin(elapsed * (pose === 'windup' ? 11 : 6)) * 0.12;
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 46);
      glow.addColorStop(0, 'rgba(255,154,106,.5)');
      glow.addColorStop(1, 'rgba(255,154,106,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - 46, cy - 46, 92, 92);
      ctx.fillStyle = '#ff9a6a';
      ctx.beginPath();
      ctx.arc(cx, cy, 12 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe0d0';
      ctx.lineWidth = 2;
      ctx.stroke();
      drawCoreWear(cx, cy, 12 * pulse, e, '#ff9a6a', 57);
      return;
    }
    const pod = bossFrameArt('gatekeeperPod', e);
    const shield = shieldBase ? bossFrameArt('gatekeeperShield', e) : null;
    const x = e.x;
    const y = e.y;
    const pose = bossPose(e);
    const hitK = bossHitK(e);
    const face = bossFacing(e);
    const jolt = hitK > 0 ? Math.sin(hitK * Math.PI) : 0;
    const ph = 190;
    const pw = ph * (pod.width / pod.height);
    const sh = 176;
    const sw = shield ? sh * (shield.width / shield.height) : 0;
    const bodyY = pose === 'windup' ? 3 : pose === 'stagger' ? 4 : 0;
    const lungeX = (pose === 'strike' && e.attack === 'charge') ? (e.chargeDir || -1) * 8 : 0;
    const lean = pose === 'windup' ? -face * 0.025
      : (pose === 'strike' && e.attack === 'charge') ? (e.chargeDir || -1) * 0.045
      : pose === 'hit' ? -face * 0.03 * jolt : 0;
    const squash = pose === 'windup' ? 0.97 : pose === 'stagger' ? 0.94 : 1;
    const shakeX = pose === 'hit' ? Math.sin(elapsed * 85) * 3 * hitK : 0;
    for (const side of [-1, 1]) {
      const lx = side * 72;
      const open = e.exposedSide === side;
      ctx.save();
      ctx.translate(x + lungeX + shakeX, y + bodyY);
      ctx.rotate(lean);
      if (squash !== 1) ctx.scale(1 + (1 - squash) * 0.4, squash);
      // 机体：护盾合上时压暗，受击时换高亮受击帧
      ctx.save();
      ctx.translate(lx, 2);
      if (e.flash > 0 && !bossHitArt.gatekeeperPod) {
        try { ctx.filter = 'brightness(1.6)'; } catch (err11) { /* 忽略 */ }
      } else if (!open && e.flash <= 0) {
        try { ctx.filter = 'brightness(.82)'; } catch (err12) { /* 忽略 */ }
      }
      ctx.drawImage(pod, -pw / 2, -ph, pw, ph);
      ctx.restore();
      if (open && shield) {
        // 护盾收起：只画最上面一截，压在机体下缘，像缩进底座
        const cut = shieldBase.height * (44 / sh);
        ctx.drawImage(shield, 0, 0, shield.width, cut, lx - sw / 2, -96, sw, 44);
      }
      if (open) {
        const cy = -130;
        const pulse = 1 + Math.sin(elapsed * (pose === 'windup' ? 11 : 6)) * 0.12;
        const glow = ctx.createRadialGradient(lx, cy, 4, lx, cy, 46);
        glow.addColorStop(0, 'rgba(255,154,106,.5)');
        glow.addColorStop(1, 'rgba(255,154,106,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(lx - 46, cy - 46, 92, 92);
        ctx.fillStyle = '#ff9a6a';
        ctx.beginPath();
        ctx.arc(lx, cy, 12 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffe0d0';
        ctx.lineWidth = 2;
        ctx.stroke();
        drawCoreWear(lx, cy, 12 * pulse, e, '#ff9a6a', 57);
      } else if (shield) {
        ctx.drawImage(shield, lx - sw / 2, -216, sw, sh);
      }
      ctx.restore();
    }
  }

  // 回声领队动作帧：蓄力后仰、冲锋前倾突进、硬直下沉、受击后挫；
  // 躯干立绘与胸口核心共用同一套位移，避免核心光晕和身体错位。
  function echoPoseTransform(e) {
    const pose = bossPose(e);
    const face = bossFacing(e);
    const hitK = bossHitK(e);
    let dy = 0;
    if (pose === 'windup') dy = 4;
    else if (pose === 'stagger') dy = 7;
    const dx = pose === 'strike' ? face * 8 : 0;
    let lean = 0;
    if (pose === 'windup') lean = -face * 0.04;
    else if (pose === 'strike') lean = face * 0.06;
    else if (pose === 'stagger') lean = face * 0.035;
    else if (pose === 'hit') lean = -face * 0.035 * Math.sin(hitK * Math.PI);
    const squash = pose === 'stagger' ? 0.92 : pose === 'hit' ? 0.96 : pose === 'windup' ? 0.97 : 1;
    return { pose, face, dx, dy, lean, squash, hitK };
  }

  // 回声领队：整身立绘，三阶段叠裂纹与橙光；核心、预警仍由代码画。
  function drawEchoBodyArt(e) {
    const p3 = e.phase === 3;
    const t = echoPoseTransform(e);
    const act = bossActionArt(e, 'echoWindup', 'echoStrike');
    const cfg = act ? BOSS_ACTION_CFG[act.key] : null;
    // 待机 / 硬直整帧（v0.46）：优先画整幅待机或硬直图，缺图落回原躯干立绘；
    // 蓄力 / 出招仍用动作帧，受击瞬间自动换同画幅高亮帧。
    const poseKey = e.stagger > 0 ? 'echoStagger' : 'echoIdle';
    const whole = !act && bossArt[poseKey] ? { key: poseKey, cfg: BOSS_POSE_CFG[poseKey] } : null;
    const img = act ? act.img : whole ? bossFrameArt(whole.key, e) : bossFrameArt('echoBody', e);
    if (!img) return;
    const bh = act ? cfg.h : whole ? whole.cfg.h : 250;
    const bw = bh * (img.width / img.height);
    // 待机立绘的披风向右拖长，包围盒中心偏右；把人物往右挪 0.21 个身宽，
    // 让图里的胸口核心（距左 0.29 身宽）正好落在 e.x 上，和判定、核心光晕对齐。
    // 动作帧与整帧按各自标定的核心锚点 ax 对齐，核心同样落在 e.x 上。
    const drawX = act ? -bw * cfg.ax : whole ? -bw * whole.cfg.ax : -bw / 2 + bw * 0.21;
    groundShadow(e.x, e.y + 4, (whole ? whole.cfg.shadow : 66) + (t.pose === 'windup' ? 4 : 0), 0.34);
    ctx.save();
    ctx.translate(e.x + t.dx, e.y + 2 + t.dy);
    if (t.lean) ctx.rotate(t.lean);
    if (t.squash !== 1) ctx.scale(1 + (1 - t.squash) * 0.4, t.squash);
    if (t.hitK > 0) ctx.translate(Math.sin(elapsed * 85) * 4 * t.hitK, 0);
    if (e.flash > 0 && !act && !bossHitArt[whole ? whole.key : 'echoBody']) {
      try { ctx.filter = 'brightness(1.6)'; } catch (err14) { /* 忽略 */ }
    } else if (p3 && e.flash <= 0) {
      try { ctx.filter = 'saturate(.72) brightness(1.04)'; } catch (err15) { /* 忽略 */ }
    }
    if (act) {
      ctx.save();
      applyBossMove(ctx, bossMovePose(e));
      ctx.drawImage(img, drawX, -bh, bw, bh);
      ctx.restore();
    } else {
      ctx.drawImage(img, drawX, -bh, bw, bh);
    }
    // 面罩与天线补光：图里是静态发光体，位置按图里面罩的比例标定（硬直时降到弱光）
    if (act) glowBall(cfg.visor[0], cfg.visor[1], 6, p3 ? '#ff9a6a' : '#a9eee3', 0.32);
    else if (whole) glowBall(whole.cfg.visor[0], whole.cfg.visor[1], 6, p3 ? '#ff9a6a' : '#a9eee3', e.stagger > 0 ? 0.16 : 0.32);
    else glowBall(bw * 0.02, -bh + bh * 0.10, 6, p3 ? '#ff9a6a' : '#a9eee3', 0.32);
    // 三阶段：胸口裂纹 + 橙色渗出，提示外壳已经裂开
    if (p3) {
      const a = 0.45 + Math.sin(elapsed * 5) * 0.2;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,154,106,' + a.toFixed(2) + ')';
      ctx.lineWidth = 2.5;
      const cracks = [
        [-10, -180, -44, -198, -58, -186],
        [-8, -178, -30, -154, -52, -142],
        [12, -180, 40, -196, 58, -182],
        [10, -176, 34, -152, 48, -136],
        [-2, -200, 4, -222, -6, -238],
      ];
      for (const c of cracks) {
        ctx.beginPath();
        ctx.moveTo(c[0], c[1]);
        ctx.lineTo(c[2], c[3]);
        ctx.quadraticCurveTo(c[4], c[3], c[4], c[5]);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // 环形孵化心：外环硬壳 + 中心发光核心，俯视关里是唯一的圆形 Boss。
  // 动作帧：蓄力收环并加速自转，出招张开，硬直收缩抖动；受击整体位移并换高亮受击帧。
  function drawHatchery(e) {
    const cx = e.x;
    const cy = e.y - e.h / 2;
    const phase2 = e.phase === 2;
    const pose = bossPose(e);
    const hitK = bossHitK(e);
    const pulse = 1 + Math.sin(elapsed * (pose === 'windup' ? 10 : 3.4)) * (pose === 'windup' ? 0.12 : 0.06);
    const ringScale = pose === 'windup' ? 0.94 + Math.sin(elapsed * 22) * 0.012
      : pose === 'strike' ? 1.1
      : pose === 'stagger' ? 0.9 + Math.sin(elapsed * 40) * 0.015
      : 1;
    const spinSpeed = pose === 'windup' ? 0.16 : pose === 'strike' ? 0.42 : pose === 'stagger' ? 0.02 : 0.05;
    const shakeX = pose === 'hit' ? Math.sin(elapsed * 90) * 4 * hitK : 0;
    const shakeY = pose === 'hit' ? Math.cos(elapsed * 70) * 3 * hitK : 0;

    groundShadow(cx, e.y + 4, 108, 0.3);
    ctx.save();
    ctx.translate(cx + shakeX, cy + shakeY);

    if (bossArt.hatcheryRing) {
      // 俯视外环：待机与硬直用环图随姿态缩放/自转；蓄力/出招改画逐帧动作环图，
      // 两帧都以中央孔心为锚点，孔心始终套住程序化核心
      const act = bossActionArt(e, 'hatcheryWindup', 'hatcheryStrike');
      if (act) {
        const cfg = BOSS_ACTION_CFG[act.key];
        const h = cfg.s;
        const w = h * (act.img.width / act.img.height);
        const sc = pose === 'windup' ? 1 + Math.sin(elapsed * 22) * 0.015 : 1 + Math.sin(elapsed * 30) * 0.02;
        const mv = bossMovePose(e);
        ctx.save();
        ctx.translate(mv && mv.dx ? mv.dx : 0, mv && mv.dy ? mv.dy : 0);
        ctx.rotate(elapsed * spinSpeed * 0.35 + (mv && mv.rot ? mv.rot : 0));
        ctx.scale(sc * (mv && mv.sx ? mv.sx : 1), sc * (mv && mv.sy ? mv.sy : 1));
        ctx.drawImage(act.img, -cfg.hole[0] * w, -cfg.hole[1] * h, w, h);
        ctx.restore();
      } else {
        const s = 276 * ringScale;
        const ringImg = bossFrameArt('hatcheryRing', e);
        ctx.save();
        ctx.rotate(elapsed * spinSpeed);
        if (e.flash > 0 && !bossHitArt.hatcheryRing) {
          try { ctx.filter = 'brightness(1.5)'; } catch (err13) { /* 忽略 */ }
        }
        ctx.drawImage(ringImg, -s / 2, -s / 2, s, s);
        ctx.restore();
      }
    } else {
    // 外环硬壳：中心偏暗、边缘受光
    const shellGrad = ctx.createRadialGradient(-30, -40, 20, 0, 0, 124);
    shellGrad.addColorStop(0, e.flash > 0 ? '#fff6dc' : phase2 ? '#7d8c62' : '#6c7d58');
    shellGrad.addColorStop(0.75, e.flash > 0 ? '#fff6dc' : phase2 ? '#4a5940' : '#3f4d36');
    shellGrad.addColorStop(1, '#26301f');
    ctx.fillStyle = shellGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7fae3c';
    ctx.lineWidth = 4;
    ctx.stroke();

    // 外缘的骨刺：缓慢自转，让外壳有生命感
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 + elapsed * 0.06;
      const len = 128 + Math.sin(elapsed * 1.6 + i) * 6;
      ctx.strokeStyle = 'rgba(183,227,74,.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 116, Math.sin(a) * 116);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }

    // 六个壳节
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + elapsed * 0.12;
      const sx = Math.cos(a) * 96;
      const sy = Math.sin(a) * 96;
      const segGrad = ctx.createRadialGradient(sx - 8, sy - 8, 4, sx, sy, 28);
      segGrad.addColorStop(0, e.flash > 0 ? '#fff6dc' : '#8da26a');
      segGrad.addColorStop(1, e.flash > 0 ? '#fff6dc' : '#4c5c3a');
      ctx.fillStyle = segGrad;
      ctx.beginPath();
      ctx.arc(sx, sy, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,42,28,.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 壳节上的裂口，透出内部光
      ctx.strokeStyle = alpha(phase2 ? '#ff9a6a' : '#b7e34a', 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 14, a + 0.4, a + 1.8);
      ctx.stroke();
    }

    }

    // 核心
    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 92);
    glow.addColorStop(0, phase2 ? 'rgba(255,154,106,.55)' : 'rgba(183,227,74,.5)');
    glow.addColorStop(1, 'rgba(183,227,74,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = phase2 ? '#ff9a6a' : '#b7e34a';
    ctx.beginPath();
    ctx.arc(0, 0, (pose === 'strike' ? 54 : pose === 'windup' ? 50 : 46) * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#eaffb0';
    ctx.lineWidth = 3;
    ctx.stroke();
    drawCoreWear(0, 0, 58 * pulse, e, phase2 ? '#ff9a6a' : '#b7e34a', 67);
    ctx.restore();

    // 招式预警
    ctx.textAlign = 'center';
    if (e.action === 'tele') {
      ctx.save();
      ctx.globalAlpha = 0.3 + Math.sin(elapsed * 16) * 0.18;
      ctx.strokeStyle = '#b7e34a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 70 + (1 - e.actionT) * 120, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#d8ff9a';
      ctx.font = '600 13px "PingFang SC", sans-serif';
      ctx.fillText(e.attack === 'spray' ? '环形酸液 · 拉开距离' : e.attack === 'pulse' ? '慢速脉冲 · 找缺口' : '投放增援', cx, cy - 138);
    }
    ctx.fillStyle = '#eaffb0';
    ctx.font = '600 12px "PingFang SC", sans-serif';
    ctx.fillText('核心', cx, cy + 4);
  }

  // 回声领队：人形轮廓 + 旧式救援装备，第三阶段外壳裂开露出生态核心。
  function drawEchoLeader(e) {
    const x = e.x;
    const y = e.y;
    const p3 = e.phase === 3;
    const bodyFill = e.flash > 0 ? '#fff6dc' : p3 ? '#8a7f74' : '#7d8a82';
    const glow = p3 ? '#ff9a6a' : '#a9eee3';

    if (bossArt.echoBody) {
      drawEchoBodyArt(e);
    } else {
    // 腿与披风
    groundShadow(x, y + 4, 56, 0.34);
    ctx.fillStyle = vgrad(y - 96, y, '#54605a', '#28322e');
    rr(x - 54, y - 96, 34, 96, 8);
    ctx.fill();
    ctx.fillStyle = vgrad(y - 96, y, '#63706a', '#313c37');
    rr(x + 20, y - 96, 34, 96, 8);
    ctx.fill();
    // 靴底
    ctx.fillStyle = '#1d2622';
    rr(x - 56, y - 12, 38, 12, 4);
    ctx.fill();
    rr(x + 18, y - 12, 38, 12, 4);
    ctx.fill();

    // 披风：下缘随时间起伏，靠渐变做出布料的厚度
    const wave = Math.sin(elapsed * 2.4) * 8;
    const capeGrad = ctx.createLinearGradient(x - 70, y - 226, x + 66, y - 90);
    capeGrad.addColorStop(0, 'rgba(169,238,227,.3)');
    capeGrad.addColorStop(0.6, 'rgba(120,180,170,.16)');
    capeGrad.addColorStop(1, 'rgba(60,90,84,.1)');
    ctx.fillStyle = capeGrad;
    ctx.beginPath();
    ctx.moveTo(x - 70, y - 226);
    ctx.lineTo(x + 66, y - 226);
    ctx.lineTo(x + 50 + wave * 0.4, y - 118);
    ctx.quadraticCurveTo(x + 20, y - 96 + wave * 0.5, x - 20, y - 104);
    ctx.quadraticCurveTo(x - 46, y - 112, x - 56 - wave * 0.3, y - 128);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(169,238,227,.22)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 躯干
    ctx.fillStyle = e.flash > 0 ? '#fff6dc' : vgrad(y - 226, y - 88, shade(bodyFill, 0.2), shade(bodyFill, -0.4));
    rr(x - 58, y - 226, 116, 138, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,40,36,.55)';
    ctx.lineWidth = 3;
    ctx.stroke();
    // 胸甲分块与肩甲
    ctx.strokeStyle = 'rgba(30,40,36,.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 58, y - 184);
    ctx.lineTo(x - 26, y - 196);
    ctx.moveTo(x + 58, y - 184);
    ctx.lineTo(x + 26, y - 196);
    ctx.stroke();
    ctx.fillStyle = p3 ? '#6d6058' : '#66736b';
    ctx.beginPath();
    ctx.ellipse(x - 52, y - 210, 18, 13, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 52, y - 210, 18, 13, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // 胸口指示灯
    glowBall(x, y - 200, 4, p3 ? '#ff9a6a' : '#a9eee3', 0.3);

    // 旧式救援背带
    ctx.strokeStyle = '#c96b4f';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x - 44, y - 210);
    ctx.lineTo(x + 30, y - 118);
    ctx.stroke();

    // 头部与通讯天线
    ctx.fillStyle = '#5b655b';
    rr(x - 30, y - 262, 60, 40, 10);
    ctx.fill();
    ctx.fillStyle = glow;
    ctx.fillRect(x - 16, y - 248, 32, 7);
    ctx.strokeStyle = '#9faa9f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 24, y - 260);
    ctx.lineTo(x + 44, y - 296);
    ctx.stroke();
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x + 45, y - 298, 5, 0, Math.PI * 2);
    ctx.fill();
    }

    // 核心：跟着动作帧位移，蓄力时搏动更快；整帧待机 / 硬直按各自标定坐标叠加
    const bodyT = bossArt.echoBody ? echoPoseTransform(e) : null;
    const echoWholeKey = e.stagger > 0 ? 'echoStagger' : 'echoIdle';
    const echoActionKey = bossActionKey(e, 'echoWindup', 'echoStrike');
    const echoWholeCfg = !echoActionKey && bossArt[echoWholeKey]
      ? BOSS_POSE_CFG[echoWholeKey] : null;
    // 动作帧（含专属招式整帧）按各自标定的核心高度叠加光晕，保证视觉核心与判定带不脱节。
    const echoActionCfg = echoActionKey && bossArt[echoActionKey] && BOSS_ACTION_CFG[echoActionKey]
      ? BOSS_ACTION_CFG[echoActionKey] : null;
    const coreX = x + (bodyT ? bodyT.dx : 0);
    const coreY = (echoWholeCfg ? echoWholeCfg.cy : echoActionCfg ? echoActionCfg.cy : bossCoreY(e)) + (bodyT ? bodyT.dy : 0);
    const pulse = 1 + Math.sin(elapsed * (bodyT && bodyT.pose === 'windup' ? 10 : 5)) * (bodyT && bodyT.pose === 'windup' ? 0.14 : 0.1);
    const glowGrad = ctx.createRadialGradient(coreX, coreY, 4, coreX, coreY, 56);
    glowGrad.addColorStop(0, p3 ? 'rgba(255,154,106,.5)' : 'rgba(169,238,227,.45)');
    glowGrad.addColorStop(1, 'rgba(169,238,227,0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(coreX - 60, coreY - 60, 120, 120);
    ctx.fillStyle = bossArt.echoBody
      ? (p3 ? 'rgba(255,154,106,.85)' : 'rgba(169,238,227,.8)')
      : glow;
    ctx.beginPath();
    ctx.arc(coreX, coreY, (bossArt.echoBody ? 10 : p3 ? 22 : 17) * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#eafff7';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawCoreWear(coreX, coreY, (bossArt.echoBody ? 10 : p3 ? 22 : 17) * pulse, e, p3 ? '#ff9a6a' : '#a9eee3', 79);

    // 招式预警
    ctx.textAlign = 'center';
    if (e.action === 'tele') {
      if (e.attack === 'dash') {
        const startX = e.chargeDir < 0 ? x - 620 : x;
        ctx.save();
        ctx.globalAlpha = 0.28 + Math.sin(elapsed * 16) * 0.15;
        ctx.fillStyle = '#ff9a6a';
        ctx.fillRect(startX, GROUND_Y - 260, 620, 260);
        ctx.restore();
        ctx.fillStyle = '#ffd9c0';
        ctx.font = '600 13px "PingFang SC", sans-serif';
        ctx.fillText('冲锋 · 跳过或翻滚', x + e.chargeDir * 300, GROUND_Y - 272);
      } else if (e.attack === 'sweep') {
        ctx.save();
        ctx.globalAlpha = 0.32 + Math.sin(elapsed * 18) * 0.18;
        ctx.fillStyle = '#a9eee3';
        ctx.fillRect(x - 540, 616 - 26, 640, 52);
        ctx.restore();
        ctx.fillStyle = '#d8fff7';
        ctx.font = '600 13px "PingFang SC", sans-serif';
        ctx.fillText('跳跃', x - 260, 616 - 36);
      } else if (e.attack === 'spike') {
        for (const sx of (e.spikeXs || [])) {
          ctx.save();
          ctx.globalAlpha = 0.3 + Math.sin(elapsed * 18) * 0.16;
          ctx.fillStyle = '#9ad8ff';
          ctx.fillRect(sx - 18, 300, 36, GROUND_Y - 300);
          ctx.restore();
        }
        ctx.fillStyle = '#d8f2ff';
        ctx.font = '600 13px "PingFang SC", sans-serif';
        ctx.fillText('地面尖刺 · 站错位就扣血', x, y - 300);
      }
    }
  }

  // 铁啮：矮宽履带车 + 可旋转钻头，弱点在车体中央的动力核心。
  function drawIronchew(e) {
    const x = e.x;
    const y = e.y;
    const phase2 = e.phase === 2;
    const dir = e.chargeDir || -1;

    // 履带：接地面压暗，履带块随移动滚动
    groundShadow(x, y + 4, 100, 0.34);
    if (!bossArt.ironchewBody) {
    ctx.fillStyle = vgrad(y - 44, y, '#4d5851', '#232c27');
    rr(x - 96, y - 44, 192, 44, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(14,20,17,.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const roll = (e.charging > 0 ? elapsed * 120 : elapsed * 10) % 26;
    ctx.fillStyle = '#5b675e';
    for (let i = -4; i <= 4; i += 1) {
      rr(x + i * 26 - 8 + roll, y - 36, 16, 30, 6);
      ctx.fill();
    }
    // 负重轮
    ctx.fillStyle = 'rgba(160,175,165,.35)';
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.arc(x + i * 36, y - 20, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // 车体：装甲渐变 + 接缝
    ctx.fillStyle = e.flash > 0 ? '#fff6dc' : vgrad(y - 142, y - 42, shade('#7c8779', 0.22), shade('#7c8779', -0.36));
    rr(x - 84, y - 142, 150, 100, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,40,34,.55)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(30,40,34,.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 84, y - 100);
    ctx.lineTo(x + 66, y - 100);
    ctx.moveTo(x - 40, y - 142);
    ctx.lineTo(x - 40, y - 42);
    ctx.stroke();
    // 侧挂灯与散热片
    ctx.fillStyle = 'rgba(255,177,92,.5)';
    ctx.fillRect(x - 80, y - 90, 8, 14);
    ctx.fillStyle = 'rgba(20,28,24,.35)';
    for (let i = 0; i < 4; i += 1) {
      ctx.fillRect(x + 20, y - 128 + i * 16, 30, 4);
    }

    // 舱盖与警示灯
    ctx.fillStyle = '#5b655b';
    rr(x - 30, y - 172, 76, 34, 8);
    ctx.fill();
    glowBall(x + 8, y - 155, 9, phase2 ? '#ff7a5c' : '#ffb15c', 0.35);
    }

    // 有立绘时用车体位图盖住上面的矢量履带与舱盖
    if (bossArt.ironchewBody) drawIronchewBodyArt(e);

    // 钻头（朝突进方向）：长度与 drillBox 对齐，突进时高速旋转
    const spin = e.charging > 0 ? elapsed * 26 : elapsed * 2;
    const drilling = e.charging > 0;
    const drillLen = 84;
    const drillHalf = 30;
    ctx.save();
    // 突进帧：钻头再向外探 6px，和车体前倾一起做出“咬进地层”的姿态
    const drillOut = e.charging > 0 ? 6 : (e.action === 'tele' && e.attack === 'drill' ? 2 : 0);
    ctx.translate(x + dir * (84 + drillOut), y - 72);
    ctx.scale(dir, 1);
    // 锥体：上缘受光、下缘压暗（v0.53 走统一墨线部件，蓄力 / 过热时底部泛橙并带裂纹）
    const drillState = bossPartState(e);
    drawInkPart(() => {
      ctx.beginPath();
      ctx.moveTo(0, -drillHalf);
      ctx.lineTo(drillLen, 0);
      ctx.lineTo(0, drillHalf);
      ctx.closePath();
    }, {
      box: { x: 0, y: -drillHalf, w: drillLen, h: drillHalf * 2 },
      top: '#d3d9cd', mid: '#96a094', bottom: '#4b554e',
      cracks: drillState.cracks,
      heat: Math.max(drillState.heat, e.charging > 0 ? 0.85 : (e.action === 'tele' && e.attack === 'drill' ? 0.55 : 0), phase2 ? 0.35 : 0),
      seed: 23, line: 2.2,
    });
    // 螺旋刃：深色斜带 + 受光窄边，裁剪在锥体内随旋转向前滚动
    ctx.save();
    ctx.clip();
    const scroll = (spin % 1) * 20;
    ctx.lineCap = 'butt';
    ctx.strokeStyle = 'rgba(38,48,42,.5)';
    ctx.lineWidth = 11;
    for (let i = -2; i < 7; i += 1) {
      const bx = i * 20 + scroll;
      ctx.beginPath();
      ctx.moveTo(bx - 16, -36);
      ctx.lineTo(bx + 20, 36);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,252,240,.3)';
    ctx.lineWidth = 3;
    for (let i = -2; i < 7; i += 1) {
      const bx = i * 20 + scroll + 8;
      ctx.beginPath();
      ctx.moveTo(bx - 16, -36);
      ctx.lineTo(bx + 20, 36);
      ctx.stroke();
    }
    ctx.restore();
    // 收边与上缘高光
    ctx.strokeStyle = '#333d37';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -drillHalf);
    ctx.lineTo(drillLen, 0);
    ctx.lineTo(0, drillHalf);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,235,.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(4, -drillHalf + 5);
    ctx.lineTo(drillLen - 6, -2);
    ctx.stroke();
    // 安装座：画在锥体之后压住接缝，让钻头咬进车头（统一墨线部件质感）
    drawInkPart(() => rr(-14, -26, 22, 52, 6), {
      box: { x: -14, y: -26, w: 22, h: 52 },
      top: '#4c5951', mid: '#3b453f', bottom: '#252e29',
      cracks: drillState.cracks, heat: drillState.heat * 0.6, seed: 27, line: 2,
    });
    ctx.fillStyle = '#657167';
    rr(-9, -21, 11, 42, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,238,226,.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, -18);
    ctx.lineTo(-4, 18);
    ctx.stroke();
    // 突进时的旋转残影
    if (drilling) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#ffe0a8';
      ctx.lineWidth = 2;
      for (let i = 0; i < 2; i += 1) {
        ctx.beginPath();
        ctx.arc(20, 0, 36 + i * 10, -0.6, 0.6);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    // 动力核心（弱点）
    const coreY = bossCoreY(e);
    const pulse = 1 + Math.sin(elapsed * 4) * 0.08;
    const coreGlow = ctx.createRadialGradient(x, coreY, 4, x, coreY, 48);
    coreGlow.addColorStop(0, phase2 ? 'rgba(255,122,92,.45)' : 'rgba(255,177,92,.35)');
    coreGlow.addColorStop(1, 'rgba(255,177,92,0)');
    ctx.fillStyle = coreGlow;
    ctx.fillRect(x - 52, coreY - 48, 104, 96);
    ctx.fillStyle = phase2 ? '#ff7a5c' : '#ffb15c';
    ctx.beginPath();
    ctx.arc(x, coreY, (phase2 ? 24 : 20) * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe0a8';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawCoreWear(x, coreY, (phase2 ? 24 : 20) * pulse, e, phase2 ? '#ff7a5c' : '#ffb15c', 17);

    if (e.vulnerable > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, coreY, (phase2 ? 42 : 36) + Math.sin(elapsed * 12) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff0b8';
      ctx.font = '600 12px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('核心过热', x, coreY - 60);
    }

    // 突进中的钻头判定可视化：贴地的危险带，跳起即可越过。
    if (e.charging > 0) {
      const box = drillBox(e);
      ctx.save();
      ctx.globalAlpha = 0.3 + Math.sin(elapsed * 22) * 0.1;
      ctx.fillStyle = '#ff7a5c';
      rr(box.x, box.y, box.w, box.h, 10);
      ctx.fill();
      ctx.restore();
    }

    // 突进预警：地面指示线
    if (e.action === 'tele' && e.attack === 'drill') {
      ctx.save();
      ctx.globalAlpha = 0.4 + Math.sin(elapsed * 18) * 0.25;
      ctx.strokeStyle = '#ffb15c';
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.moveTo(x + dir * 40, y - 6);
      ctx.lineTo(x + dir * 560, y - 6);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffd9c0';
      ctx.font = '600 13px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('突进', x + dir * 300, y - 20);
      ctx.restore();
    }

    // 落石预警
    if (e.action === 'tele' && e.attack === 'rockfall' && e.rockXs) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = '#c8bfa6';
      ctx.lineWidth = 2;
      for (const rx of e.rockXs) {
        ctx.beginPath();
        ctx.ellipse(rx, GROUND_Y - 6, 30, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ---------- 敌人立绘 ----------
  // 每种敌人一张位图，运行时抠图后按判定盒缩放；预警线仍用程序化绘制，保证可读性。
  const ENEMY_SPRITES = {
    walker: 'assets/enemy-walker.webp',
    spitter: 'assets/enemy-spitter.webp',
    turret: 'assets/enemy-turret.webp',
    drone: 'assets/enemy-drone.webp',
    researcher: 'assets/enemy-researcher.webp',
    linkCell: 'assets/enemy-cell.webp',
    shieldTrooper: 'assets/enemy-shield.webp',
    sniperDrone: 'assets/enemy-sniper.webp',
  };
  // 攻击 / 蓄力动作帧（v0.35）：每种敌人多一张开火 / 扑击位图，预警或贴脸时替换立绘。
  const ENEMY_ATTACK_SPRITES = {
    walker: 'assets/enemy-walker-attack.webp',
    spitter: 'assets/enemy-spitter-attack.webp',
    turret: 'assets/enemy-turret-attack.webp',
    drone: 'assets/enemy-drone-attack.webp',
    researcher: 'assets/enemy-researcher-attack.webp',
    linkCell: 'assets/enemy-cell-attack.webp',
    shieldTrooper: 'assets/enemy-shield-attack.webp',
    sniperDrone: 'assets/enemy-sniper-attack.webp',
  };
  // k：攻击帧相对待机立绘的缩放系数（像素扫描两图包围盒高度比，保证换帧时体型一致）
  const ENEMY_ATTACK_CFG = {
    walker: { k: 0.98 },
    spitter: { k: 0.985 },
    turret: { k: 0.794 },
    drone: { k: 0.938 },
    researcher: { k: 1.086 },
    linkCell: { k: 1.787 },
    shieldTrooper: { k: 0.698 },
    sniperDrone: { k: 0.953 },
  };
  // 倒地帧（v0.52）：每种敌人一张倒地 / 残骸位图，死亡演出优先画倒地帧，缺图回退竖条切片。
  const ENEMY_DEAD_SPRITES = {
    walker: 'assets/enemy-walker-dead.webp',
    spitter: 'assets/enemy-spitter-dead.webp',
    turret: 'assets/enemy-turret-dead.webp',
    drone: 'assets/enemy-drone-dead.webp',
    researcher: 'assets/enemy-researcher-dead.webp',
    linkCell: 'assets/enemy-cell-dead.webp',
    shieldTrooper: 'assets/enemy-shield-dead.webp',
    sniperDrone: 'assets/enemy-sniper-dead.webp',
  };
  const enemyArt = {};
  const enemyHitArt = {};
  const enemyAttackArt = {};
  const enemyDeadArt = {};

  // 敌人素材首次进入战斗时加载一次（立绘 + 攻击帧 + 倒地帧）。
  let enemyArtRequested = false;
  function ensureEnemyArt() {
    if (enemyArtRequested) return;
    enemyArtRequested = true;
    Object.keys(ENEMY_SPRITES).forEach(type => {
      requestImage(ENEMY_SPRITES[type], img => {
        const keyed = keyOutImage(img);
        if (keyed) {
          enemyArt[type] = keyed;
          enemyHitArt[type] = makeHitFrame(keyed);
        }
      });
    });
    Object.keys(ENEMY_ATTACK_SPRITES).forEach(type => {
      requestImage(ENEMY_ATTACK_SPRITES[type], img => {
        const keyed = keyOutImage(img);
        if (keyed) enemyAttackArt[type] = keyed;
      });
    });
    Object.keys(ENEMY_DEAD_SPRITES).forEach(type => {
      requestImage(ENEMY_DEAD_SPRITES[type], img => {
        const keyed = keyOutImage(img);
        if (keyed) enemyDeadArt[type] = keyed;
      });
    });
  }

  // 何时换攻击帧：远程敌人预警瞄准时；近战敌人贴到玩家身前时。
  function enemyAttackPose(e) {
    if (e.tele > 0) return true;
    if (e.type === 'walker' || e.type === 'linkCell' || e.type === 'shieldTrooper') {
      const dx = Math.abs(player.x - (e.x + e.w / 2));
      const dy = Math.abs((player.y - player.h * 0.5) - (e.y - e.h * 0.5));
      return dx < 104 && dy < 86;
    }
    return false;
  }

  function drawEnemyBitmap(e) {
    const base = enemyArt[e.type];
    if (!base) return false;
    const useAttack = !!enemyAttackArt[e.type] && enemyAttackPose(e);
    const hitK = e.flash > 0 ? clamp(e.flash / 0.12, 0, 1) : 0;
    // 攻击帧没有单独的高亮受击帧，受击时直接用提亮代替换图，避免动作被打断
    const img = useAttack ? enemyAttackArt[e.type]
      : (hitK > 0 && enemyHitArt[e.type] ? enemyHitArt[e.type] : base);
    const floating = e.type === 'drone' || e.type === 'sniperDrone';
    const k = useAttack && ENEMY_ATTACK_CFG[e.type] ? ENEMY_ATTACK_CFG[e.type].k : 1;
    const h = e.h * (floating ? 1.5 : 1.3) * k;
    const w = h * (img.width / img.height);
    // v0.53：hit-stop 期间冻结待机浮动与蓄力晃动，并叠一层后挫位移 / 压扁与轻微后仰
    const stopK = (e.hitStop || 0) > 0 ? 1 : 0;
    const kick = (e.recoil || 0) * (e.recoilDir || 1) * 6;
    const bob = stopK ? 0 : Math.sin(elapsed * 3.2 + e.x * 0.03) * (useAttack ? 0.6 : (floating ? 4 : 1.4));
    // 动作帧：受击后缩 + 压扁；待机时开火预警后仰蓄力并轻微鼓动（换攻击帧后不再叠加）
    const wind = e.tele > 0 && !stopK ? Math.sin(elapsed * 26) * 0.035 : 0;
    ctx.save();
    // 立绘比程序化剪影暗一档，轻微提亮以贴合白昼场景（不支持 filter 的浏览器自动忽略）
    try {
      ctx.filter = hitK > 0 ? (useAttack ? 'brightness(1.9)' : 'brightness(1.1)') : 'brightness(1.26)';
    } catch (err2) { /* 忽略 */ }
    ctx.translate(e.x + e.w / 2 + kick - (e.facing || 1) * hitK * 4, e.y + e.h);
    if ((e.facing || 1) < 0) ctx.scale(-1, 1);
    if (hitK > 0) {
      const punch = 1 + (stopK ? 0.05 : 0) * hitK;
      ctx.scale((1 + 0.06 * hitK) * punch, (1 - 0.07 * hitK) * (1 + (stopK ? 0.03 : 0) * hitK));
      if (stopK) ctx.rotate((e.recoilDir || 1) * -0.05 * hitK);
    } else if (e.tele > 0 && !useAttack) {
      ctx.rotate(-0.04 - wind);
      ctx.scale(1 - 0.02 - wind * 0.4, 1 + 0.03 + wind * 0.5);
    }
    ctx.drawImage(img, -w * 0.5, -h + bob, w, h);
    ctx.restore();
    return true;
  }

  // 位图敌人同样要有“要开火了”的提示：线越亮、越长，越接近出手
  function drawEnemyTelegraph(e) {
    if (!(e.tele > 0)) return;
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h * 0.5;
    const px = player.x + player.w / 2;
    const py = player.y - player.h * 0.55;
    const full = e.type === 'sniperDrone' ? 1.1 : 0.7;
    const t = clamp(1 - e.tele / full, 0, 1);
    if (e.type === 'sniperDrone') {
      ctx.save();
      ctx.globalAlpha = 0.16 + t * 0.5;
      ctx.strokeStyle = '#ff5a4a';
      ctx.lineWidth = 1 + t * 1.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (e.type === 'spitter' || e.type === 'researcher') {
      ctx.save();
      ctx.globalAlpha = 0.12 + t * 0.32;
      ctx.strokeStyle = '#b7e34a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.restore();
      glowBall(cx + 10, cy - 6, 5 + t * 4, '#b7e34a', 0.3);
      return;
    }
    if (e.type === 'turret') {
      ctx.save();
      ctx.globalAlpha = 0.1 + t * 0.28;
      ctx.strokeStyle = '#ffd479';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + (e.facing || 1) * 24, cy - 2);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.restore();
      glowBall(cx + (e.facing || 1) * 24, cy - 2, 4 + t * 4, '#ffd479', 0.35);
    }
  }

  // 铁啮：位图车体直接盖在矢量履带上，钻头与核心仍由原代码绘制（钻头需要旋转）。
  // 动作帧：蓄力后仰，突进前倾并抖动，硬直下沉，受击后挫；附带履带扬尘与舱顶蒸汽。
  function drawIronchewBodyArt(e) {
    const pose = bossPose(e);
    const hitK = bossHitK(e);
    const dir = e.chargeDir || -1;
    const act = bossActionArt(e, 'ironchewWindup', 'ironchewStrike');
    if (act) {
      const cfg = BOSS_ACTION_CFG[act.key];
      const w = cfg.w;
      const h = w * (act.img.height / act.img.width);
      const jitter = pose === 'strike' && e.charging > 0 ? Math.sin(elapsed * 70) * 1.8 : 0;
      ctx.save();
      // 底边贴地，朝向按突进方向镜像；钻头座中心对齐程序化钻头根部 (-86, -72)
      ctx.translate(e.x + jitter, e.y + 2);
      if (dir > 0) ctx.scale(-1, 1);
      const dx = -86 - cfg.socket[0] * w;
      ctx.save();
      applyBossMove(ctx, bossMovePose(e));
      ctx.drawImage(act.img, dx, -h, w, h);
      ctx.restore();
      // 舱顶警示灯：图里是静态灯罩，这里补一层会呼吸的光
      glowBall(cfg.lamp[0], cfg.lamp[1], 7, e.phase === 2 ? '#ff7a5c' : '#ffb15c', 0.42);
      ctx.restore();
    } else {
    const img = bossFrameArt('ironchewBody', e);
    if (!img) return;
    const w = 232;
    const h = w * (img.height / img.width);
    const bodyY = pose === 'stagger' ? 4 : pose === 'windup' ? 2 : 0;
    const lean = pose === 'windup' ? -dir * 0.04
      : pose === 'strike' ? dir * 0.055
      : pose === 'stagger' ? -dir * 0.02
      : pose === 'hit' ? -dir * 0.035 * Math.sin(hitK * Math.PI) : 0;
    const squash = pose === 'stagger' ? 0.95 : pose === 'hit' ? 0.97 : 1;
    const jitter = pose === 'strike' && e.charging > 0 ? Math.sin(elapsed * 70) * 1.8 : 0;
    ctx.save();
    if (e.flash > 0 && !bossHitArt.ironchewBody) {
      try { ctx.filter = 'brightness(1.5)'; } catch (err4) { /* 忽略 */ }
    }
    ctx.translate(e.x + jitter, e.y + 2 + bodyY);
    ctx.rotate(lean);
    if (squash !== 1) ctx.scale(1 + (1 - squash) * 0.5, squash);
    if (dir > 0) ctx.scale(-1, 1);
    // 车头（钻头座）略向外探，钻头还画在原坐标上，两者自然咬合
    const left = -0.44 * w + 4;
    ctx.drawImage(img, left, -h + 2, w, h);
    // 舱顶警示灯：图里是静态灯罩，这里补一层会呼吸的光
    glowBall(left + w * 0.43, -h + 0.2 * h, 7, e.phase === 2 ? '#ff7a5c' : '#ffb15c', 0.42);
    ctx.restore();
    }

    // 履带扬尘：只在突进时出现，往车尾方向甩
    if (pose === 'strike' && e.charging > 0) {
      ctx.save();
      for (let i = 0; i < 3; i += 1) {
        const t = (elapsed * 3.2 + i * 0.33) % 1;
        const dx = -dir * (70 + t * 70);
        ctx.globalAlpha = (1 - t) * 0.28;
        ctx.fillStyle = '#cfd8c8';
        ctx.beginPath();
        ctx.arc(e.x + dx, e.y - 14 - t * 22, 10 + t * 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // 舱顶蒸汽：硬直或刚出完招时从舱盖冒出
    if (pose === 'stagger' || pose === 'strike') {
      ctx.save();
      for (let i = 0; i < 2; i += 1) {
        const t = (elapsed * 1.4 + i * 0.5) % 1;
        ctx.globalAlpha = (1 - t) * 0.22;
        ctx.fillStyle = '#e6ece2';
        ctx.beginPath();
        ctx.arc(e.x + 12 + i * 10, e.y - 150 - t * 34, 8 + t * 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 多臂实验体：躯干 + 左右手臂拆成两张图。手臂画在躯干后面，肩座被躯干盖住，
  // 出招时向外张开、被打断后垂在身侧并压暗，臂力条与核心仍由代码绘制。
  // 躯干与手臂共用同一套动作帧姿态，避免动作时手臂脱肩。
  function multiarmPoseTransform(e) {
    const pose = bossPose(e);
    const face = bossFacing(e);
    const hitK = bossHitK(e);
    let dy = 0;
    if (pose === 'windup') dy = 5;
    else if (pose === 'stagger') dy = 6;
    const dx = pose === 'strike' ? face * 6 : 0;
    let lean = 0;
    if (pose === 'windup') lean = -face * 0.03;
    else if (pose === 'strike') lean = face * 0.05;
    else if (pose === 'stagger') lean = face * 0.032;
    else if (pose === 'hit') lean = -face * 0.03 * Math.sin(hitK * Math.PI);
    const squash = pose === 'stagger' ? 0.94 : pose === 'hit' ? 0.97 : pose === 'windup' ? 0.97 : 1;
    return { pose, face, dx, dy, lean, squash, hitK };
  }

  // 逐帧动作图（蓄力双臂高举 / 出招横扫）：整幅绘制，底边贴地，受击抖动
  function drawMultiarmActionArt(e, act, cfg) {
    const img = act.img;
    const h = cfg.h;
    const w = h * (img.width / img.height);
    const hitK = bossHitK(e);
    ctx.save();
    groundShadow(e.x, e.y + 4, cfg.shadow, 0.34);
    ctx.translate(e.x + (hitK > 0 ? Math.sin(elapsed * 80) * 4 * hitK : 0), e.y + 2);
    ctx.save();
    applyBossMove(ctx, bossMovePose(e));
    ctx.drawImage(img, -w * cfg.ax, -h, w, h);
    ctx.restore();
    ctx.restore();
  }

  function drawMultiarmBodyArt(e) {
    const img = bossFrameArt('multiarmBody', e);
    if (!img) return;
    const bh = 200;
    const bw = bh * (img.width / img.height);
    const t = multiarmPoseTransform(e);
    groundShadow(e.x, e.y + 4, 82 + (t.pose === 'windup' ? 5 : 0), 0.34);
    ctx.save();
    ctx.translate(e.x + t.dx, e.y + 2 + t.dy);
    if (t.lean) ctx.rotate(t.lean);
    if (t.squash !== 1) ctx.scale(1 + (1 - t.squash) * 0.45, t.squash);
    if (t.hitK > 0) ctx.translate(Math.sin(elapsed * 80) * 4 * t.hitK, 0);
    if (e.flash > 0 && !bossHitArt.multiarmBody) {
      try { ctx.filter = 'brightness(1.5)'; } catch (err8) { /* 忽略 */ }
    }
    ctx.drawImage(img, -bw / 2, -bh, bw, bh);
    ctx.restore();
  }

  // v0.53：断臂残端——撕裂肩甲 + 裸露内构 + 断口跳动的电火花；裂纹 / 过热随 Boss 状态变化。
  function drawArmStump(e, side) {
    const st = bossPartState(e);
    const flick = 0.7 + Math.sin(elapsed * 12 + side) * 0.3;
    drawInkPart(() => {
      ctx.beginPath();
      ctx.moveTo(-18, -16);
      ctx.lineTo(12, -20);
      ctx.lineTo(22, -4);
      ctx.lineTo(12, 4);
      ctx.lineTo(17, 18);
      ctx.lineTo(-2, 12);
      ctx.lineTo(-18, 17);
      ctx.closePath();
    }, {
      box: { x: -18, y: -20, w: 40, h: 38 },
      top: st.heat > 0.5 ? '#ffc09a' : '#d8ceb8',
      mid: '#8c8675', bottom: '#3a362e',
      cracks: 0.85, heat: Math.max(0.45, st.heat), seed: side > 0 ? 31 : 37, line: 2.2,
    });
    ctx.fillStyle = 'rgba(18,22,18,.75)';
    ctx.beginPath();
    ctx.ellipse(8, 2, 9, 6, side * 0.3, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i += 1) {
      const sp = Math.sin(elapsed * 11 + i * 2.3 + side) * 0.5 + 0.5;
      ctx.fillStyle = i % 2 ? '#ffe0a8' : '#ff9a6a';
      ctx.globalAlpha = 0.35 + sp * 0.6 * flick;
      ctx.beginPath();
      ctx.arc(8 + Math.sin(elapsed * 9 + i + side) * 12, -4 + Math.cos(elapsed * 10 + i + side) * 9, 1.5 + sp, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMultiarmArmsArt(e) {
    const base = bossArt.multiarmArm;
    if (!base) return;
    const ah = 140;
    const aw = ah * (base.width / base.height);
    const t = multiarmPoseTransform(e);
    for (const arm of (e.arms || [])) {
      const side = arm.side;
      const active = !arm.dead;
      const swing = Math.sin(elapsed * 1.3 + side * 1.7) * 0.025;
      let angle;
      if (!active) {
        angle = -0.14;
      } else if (t.pose === 'windup') {
        // 蓄力：双臂向外上方抬起，重砸前抬得更高
        angle = 0.62 + (e.attack === 'slam' ? 0.18 : 0) + swing;
      } else if (t.pose === 'strike') {
        // 出招：横扫时双臂平举甩出，重砸时向下砸落
        angle = e.attack === 'slam' ? -0.32 + swing : 1.15 + Math.sin(elapsed * 26 + side) * 0.04;
      } else if (t.pose === 'stagger') {
        angle = -0.1 + swing;
      } else if (t.pose === 'hit') {
        angle = 0.05 - 0.1 * t.hitK * Math.sin(t.hitK * Math.PI) + swing;
      } else {
        angle = 0.05 + swing;
      }
      const armImg = (arm.flash > 0 && bossHitArt.multiarmArm) ? bossHitArt.multiarmArm : base;
      ctx.save();
      ctx.translate(e.x + t.dx, e.y + 2 + t.dy);
      if (t.lean) ctx.rotate(t.lean);
      if (t.squash !== 1) ctx.scale(1 + (1 - t.squash) * 0.45, t.squash);
      ctx.translate(side * 94, -162);
      ctx.scale(-side, 1);
      ctx.rotate(angle);
      if (!active) {
        try { ctx.filter = 'brightness(.4) saturate(.5)'; } catch (err9) { /* 忽略 */ }
      } else if (arm.flash > 0 && !bossHitArt.multiarmArm) {
        try { ctx.filter = 'brightness(1.6)'; } catch (err10) { /* 忽略 */ }
      }
      ctx.drawImage(armImg, -aw * 0.48, -ah * 0.03, aw, ah);
      if (!active) {
        // 断臂残端压在肩座上，避免只看到一条被压暗的垂臂
        try { ctx.filter = 'none'; } catch (err11) { /* 忽略 */ }
        drawArmStump(e, side);
      }
      ctx.restore();
    }
  }

  // ---------- Boss 拆件立绘 ----------
  // 第一个试点：回响救援机 = 躯干 + 左右手臂两张图，挂到原有状态机上；
  // 核心、探照灯、过热环与横扫预警仍由代码画，保证弱点与出招提示不被美术盖掉。
  const BOSS_ART = {
    resonatorBody: 'assets/boss-resonator-body.webp',
    resonatorArm: 'assets/boss-resonator-arm.webp',
    ironchewBody: 'assets/boss-ironchew-body.webp',
    multiarmBody: 'assets/boss-multiarm-body.webp',
    multiarmArm: 'assets/boss-multiarm-arm.webp',
    gatekeeperPod: 'assets/boss-gatekeeper-pod.webp',
    gatekeeperShield: 'assets/boss-gatekeeper-shield.webp',
    hatcheryRing: 'assets/boss-hatchery-ring.webp',
    echoBody: 'assets/boss-echo-body.webp',
    // 整帧待机 / 硬直位图（v0.44 试点）：回响救援机两张整幅图，待机与硬直不再靠拆件拼摆
    resonatorIdle: 'assets/boss-resonator-idle.webp',
    resonatorStagger: 'assets/boss-resonator-stagger.webp',
    // 整帧待机 / 硬直位图（v0.46）：回声领队两张整幅图（待机站立 / 硬直单膝跪地冒烟）
    echoIdle: 'assets/boss-echo-idle.webp',
    echoStagger: 'assets/boss-echo-stagger.webp',
    // 逐帧动作位图（v0.33）：六台 Boss 各两张整幅整图——蓄力（windup）与出招（strike）
    resonatorWindup: 'assets/boss-resonator-windup.webp',
    resonatorStrike: 'assets/boss-resonator-strike.webp',
    ironchewWindup: 'assets/boss-ironchew-windup.webp',
    ironchewStrike: 'assets/boss-ironchew-strike.webp',
    multiarmWindup: 'assets/boss-multiarm-windup.webp',
    multiarmStrike: 'assets/boss-multiarm-strike.webp',
    gatekeeperWindup: 'assets/boss-gatekeeper-windup.webp',
    gatekeeperStrike: 'assets/boss-gatekeeper-strike.webp',
    hatcheryWindup: 'assets/boss-hatchery-windup.webp',
    hatcheryStrike: 'assets/boss-hatchery-strike.webp',
    echoWindup: 'assets/boss-echo-windup.webp',
    echoStrike: 'assets/boss-echo-strike.webp',
    // 专属招式整帧（v0.52）：六台 Boss 各一招在蓄力 / 出招阶段换用独立姿势图
    resonatorSweepWindup: 'assets/boss-resonator-sweep-windup.webp',
    resonatorSweepStrike: 'assets/boss-resonator-sweep-strike.webp',
    ironchewDrillWindup: 'assets/boss-ironchew-drill-windup.webp',
    ironchewDrillStrike: 'assets/boss-ironchew-drill-strike.webp',
    multiarmSlamWindup: 'assets/boss-multiarm-slam-windup.webp',
    multiarmSlamStrike: 'assets/boss-multiarm-slam-strike.webp',
    gatekeeperChargeWindup: 'assets/boss-gatekeeper-charge-windup.webp',
    gatekeeperChargeStrike: 'assets/boss-gatekeeper-charge-strike.webp',
    hatcheryPulseWindup: 'assets/boss-hatchery-pulse-windup.webp',
    hatcheryPulseStrike: 'assets/boss-hatchery-pulse-strike.webp',
    echoDashWindup: 'assets/boss-echo-dash-windup.webp',
    echoDashStrike: 'assets/boss-echo-dash-strike.webp',
    // v0.55：剩余 16 招全部补齐专属蓄力 / 出招整帧（32 张），六台 Boss 共 22 种招式均不再共用动作帧
    resonatorLowWindup: 'assets/boss-resonator-low-windup.webp',
    resonatorLowStrike: 'assets/boss-resonator-low-strike.webp',
    resonatorHighWindup: 'assets/boss-resonator-high-windup.webp',
    resonatorHighStrike: 'assets/boss-resonator-high-strike.webp',
    resonatorVolleyWindup: 'assets/boss-resonator-volley-windup.webp',
    resonatorVolleyStrike: 'assets/boss-resonator-volley-strike.webp',
    resonatorQuakeRainWindup: 'assets/boss-resonator-quake-rain-windup.webp',
    resonatorQuakeRainStrike: 'assets/boss-resonator-quake-rain-strike.webp',
    resonatorPodWindup: 'assets/boss-resonator-pod-windup.webp',
    resonatorPodStrike: 'assets/boss-resonator-pod-strike.webp',
    resonatorStompWindup: 'assets/boss-resonator-stomp-windup.webp',
    resonatorStompStrike: 'assets/boss-resonator-stomp-strike.webp',
    ironchewRockfallWindup: 'assets/boss-ironchew-rockfall-windup.webp',
    ironchewRockfallStrike: 'assets/boss-ironchew-rockfall-strike.webp',
    multiarmSweepLowWindup: 'assets/boss-multiarm-sweep-low-windup.webp',
    multiarmSweepLowStrike: 'assets/boss-multiarm-sweep-low-strike.webp',
    multiarmSweepHighWindup: 'assets/boss-multiarm-sweep-high-windup.webp',
    multiarmSweepHighStrike: 'assets/boss-multiarm-sweep-high-strike.webp',
    gatekeeperScanWindup: 'assets/boss-gatekeeper-scan-windup.webp',
    gatekeeperScanStrike: 'assets/boss-gatekeeper-scan-strike.webp',
    gatekeeperVolleyWindup: 'assets/boss-gatekeeper-volley-windup.webp',
    gatekeeperVolleyStrike: 'assets/boss-gatekeeper-volley-strike.webp',
    hatcherySprayWindup: 'assets/boss-hatchery-spray-windup.webp',
    hatcherySprayStrike: 'assets/boss-hatchery-spray-strike.webp',
    hatcherySummonWindup: 'assets/boss-hatchery-summon-windup.webp',
    hatcherySummonStrike: 'assets/boss-hatchery-summon-strike.webp',
    echoLeaderSweepWindup: 'assets/boss-echo-sweep-windup.webp',
    echoLeaderSweepStrike: 'assets/boss-echo-sweep-strike.webp',
    echoLeaderVolleyWindup: 'assets/boss-echo-volley-windup.webp',
    echoLeaderVolleyStrike: 'assets/boss-echo-volley-strike.webp',
    echoLeaderSpikeWindup: 'assets/boss-echo-spike-windup.webp',
    echoLeaderSpikeStrike: 'assets/boss-echo-spike-strike.webp',
  };
  const bossArt = {};
  const bossHitArt = {};

  // 逐帧动作位图标定：数值来自对 12 张图的像素扫描（包围盒、核心圆孔/钻头座/中央孔中心），
  // 运行时按表缩放并对齐到玩法锚点，保证程序化核心、钻头、护盾提示仍落在正确位置。
  //   h / w：绘制高度或宽度（像素，底边贴 Boss 脚底 e.y）；ax：水平锚点在包围盒内的比例；
  //   cy / core：核心叠加的局部坐标（相对 e.y）；lamp / visor：补光点的局部坐标。
  const BOSS_ACTION_CFG = {
    resonatorWindup: { h: 295, ax: 0.503, cy: -155.8, lamp: [-1.3, -239.5], base: true, shadow: 112 },
    resonatorStrike: { h: 250, ax: 0.476, cy: -154.5, lamp: [1.2, -239.8], base: false, shadow: 104 },
    ironchewWindup: { w: 244, socket: [0.200, 0.529], lamp: [-13.5, -150.2] },
    ironchewStrike: { w: 252, socket: [0.082, 0.579], lamp: [1.4, -132.9] },
    multiarmWindup: { h: 255, ax: 0.499, core: [0, -93], bar: [62, -190], shadow: 110 },
    multiarmStrike: { h: 188, ax: 0.483, core: [0, -121.1], bar: [55, -181], shadow: 112 },
    gatekeeperWindup: { h: 215, ax: 0.4795, coreSide: 40.6, coreY: -154.2 },
    gatekeeperStrike: { h: 215, ax: 0.483, coreSide: 38.9, coreY: -139.1 },
    hatcheryWindup: { s: 290, hole: [0.491, 0.480] },
    hatcheryStrike: { s: 305, hole: [0.499, 0.497] },
    echoWindup: { h: 283, ax: 0.249, cy: -181.7, visor: [5.8, -236.6] },
    echoStrike: { h: 273, ax: 0.598, cy: -181.8, visor: [-20.2, -220.2] },
    // v0.52 专属招式整帧：数值来自对 12 张新图的像素扫描（包围盒、核心 / 灯 / 孔 / 面罩坐标）。
    resonatorSweepWindup: { h: 258, ax: 0.516, cy: -159.4, lamp: [22.9, -234.5], base: false, shadow: 112 },
    resonatorSweepStrike: { h: 235, ax: 0.486, cy: -137.2, lamp: [26.9, -208.1], base: false, shadow: 112 },
    ironchewDrillWindup: { w: 338, socket: [0.226, 0.616], lamp: [20.4, -153.8] },
    ironchewDrillStrike: { w: 368, socket: [0.166, 0.561], lamp: [23.2, -134.7] },
    multiarmSlamWindup: { h: 252, ax: 0.43, core: [0, -95.9], bar: [61, -189], shadow: 112 },
    multiarmSlamStrike: { h: 198, ax: 0.503, core: [0, -108.1], bar: [58, -178], shadow: 112 },
    gatekeeperChargeWindup: { h: 215, ax: 0.5, coreSide: 46.5, coreY: -150.5 },
    gatekeeperChargeStrike: { h: 215, ax: 0.5, coreSide: 48.8, coreY: -150.5 },
    hatcheryPulseWindup: { s: 296, hole: [0.503, 0.493] },
    hatcheryPulseStrike: { s: 305, hole: [0.496, 0.503] },
    echoDashWindup: { h: 255, ax: 0.523, cy: -137.4, visor: [-55.3, -208.4] },
    echoDashStrike: { h: 245, ax: 0.549, cy: -137.7, visor: [-33.6, -186.1] },
    // v0.55 剩余 16 招专属整帧：同一套像素扫描标定（包围盒、核心 / 灯 / 孔 / 面罩坐标）
    resonatorLowWindup: { h: 250, ax: 0.548, cy: -125, lamp: [-8.7, -222.7], base: false, shadow: 112 },
    resonatorLowStrike: { h: 235, ax: 0.57, cy: -126.6, lamp: [8.2, -211.9], base: false, shadow: 112 },
    resonatorHighWindup: { h: 250, ax: 0.517, cy: -105, lamp: [3.6, -199], base: false, shadow: 112 },
    resonatorHighStrike: { h: 235, ax: 0.505, cy: -100.9, lamp: [-11.5, -203.5], base: false, shadow: 112 },
    resonatorVolleyWindup: { h: 250, ax: 0.491, cy: -114.2, lamp: [-1.7, -207.3], base: false, shadow: 112 },
    resonatorVolleyStrike: { h: 235, ax: 0.599, cy: -108.1, lamp: [-8.3, -210.7], base: false, shadow: 112 },
    resonatorQuakeRainWindup: { h: 250, ax: 0.498, cy: -135.6, lamp: [-21.1, -222.9], base: false, shadow: 112 },
    resonatorQuakeRainStrike: { h: 235, ax: 0.507, cy: -128.1, lamp: [-0.6, -210.3], base: false, shadow: 112 },
    resonatorPodWindup: { h: 250, ax: 0.514, cy: -109.8, lamp: [-9.3, -224.6], base: false, shadow: 112 },
    resonatorPodStrike: { h: 235, ax: 0.504, cy: -134.4, lamp: [-9.8, -207], base: false, shadow: 112 },
    resonatorStompWindup: { h: 250, ax: 0.525, cy: -121.1, lamp: [-9.2, -215.7], base: false, shadow: 112 },
    resonatorStompStrike: { h: 235, ax: 0.522, cy: -123.5, lamp: [-7.3, -209.1], base: false, shadow: 112 },
    ironchewRockfallWindup: { w: 262, socket: [0.203, 0.623], lamp: [13.8, -146] },
    ironchewRockfallStrike: { w: 283, socket: [0.167, 0.658], lamp: [15, -152.9] },
    multiarmSweepLowWindup: { h: 199, ax: 0.329, core: [0, -95.8], bar: [114, -155], shadow: 112 },
    multiarmSweepLowStrike: { h: 202, ax: 0.471, core: [0, -96.2], bar: [139, -158], shadow: 112 },
    multiarmSweepHighWindup: { h: 266, ax: 0.496, core: [0, -95.9], bar: [131, -207], shadow: 112 },
    multiarmSweepHighStrike: { h: 182, ax: 0.628, core: [0, -96], bar: [134, -142], shadow: 112 },
    gatekeeperScanWindup: { h: 215, ax: 0.5, coreSide: 45.6, coreY: -150.5 },
    gatekeeperScanStrike: { h: 215, ax: 0.5, coreSide: 40.7, coreY: -150.5 },
    gatekeeperVolleyWindup: { h: 215, ax: 0.5, coreSide: 49.6, coreY: -150.5 },
    gatekeeperVolleyStrike: { h: 215, ax: 0.5, coreSide: 45.5, coreY: -150.5 },
    hatcherySprayWindup: { s: 296, hole: [0.501, 0.509] },
    hatcherySprayStrike: { s: 305, hole: [0.5, 0.501] },
    hatcherySummonWindup: { s: 296, hole: [0.5, 0.5] },
    hatcherySummonStrike: { s: 305, hole: [0.5, 0.5] },
    echoLeaderSweepWindup: { h: 250, ax: 0.476, cy: -135.3, visor: [14.5, -186] },
    echoLeaderSweepStrike: { h: 240, ax: 0.544, cy: -136, visor: [-22, -182.1] },
    echoLeaderVolleyWindup: { h: 250, ax: 0.534, cy: -154.3, visor: [3.5, -200.7] },
    echoLeaderVolleyStrike: { h: 240, ax: 0.5, cy: -132.4, visor: [6.9, -190.6] },
    echoLeaderSpikeWindup: { h: 250, ax: 0.431, cy: -139.8, visor: [-0.6, -191.8] },
    echoLeaderSpikeStrike: { h: 240, ax: 0.523, cy: -119.8, visor: [-17.5, -201.4] },
  };

  // 待机 / 硬直整帧标定（v0.44 试点：回响救援机）：与动作帧同一套锚点规则，
  // 数值来自两张 640 图的像素扫描（洋红抠底包围盒、红色顶灯质心、核心暗孔质心），
  // 让程序化核心与探照灯补光仍压在图里的孔位 / 灯位上。
  //   h：绘制高度（底边贴 Boss 脚底 e.y）；ax：核心水平锚点在包围盒内的比例；
  //   cy / lamp：核心与顶灯的局部坐标（相对 e.y）；shadow：脚下阴影宽度。
  const BOSS_POSE_CFG = {
    resonatorIdle: { h: 252, ax: 0.497, cy: -132, lamp: [0.8, -237.2], shadow: 94 },
    resonatorStagger: { h: 230, ax: 0.579, cy: -139, lamp: [-36.9, -206.9], shadow: 82 },
    // 回声领队：胸口核心仍压在 bossCoreY(-180) 附近；硬直跪姿取 cy=-160（仍在 ±40 核心判定带内），
    // 避免为了对齐 -180 把跪姿拉得比站姿还高。visor 坐标为面罩补光点。
    echoIdle: { h: 233, ax: 0.2515, cy: -180, visor: [8.0, -216.9], shadow: 64 },
    echoStagger: { h: 284, ax: 0.4258, cy: -160, visor: [-19.0, -215.4], shadow: 78 },
  };

  // 每台 Boss 只在自己的关卡加载对应拆件与动作帧，避免开局一次性拉满 23 张。
  const BOSS_ART_BY_KIND = {
    resonator: [
      'resonatorBody', 'resonatorArm', 'resonatorIdle', 'resonatorStagger', 'resonatorWindup', 'resonatorStrike',
      'resonatorSweepWindup', 'resonatorSweepStrike', 'resonatorLowWindup', 'resonatorLowStrike', 'resonatorHighWindup', 'resonatorHighStrike',
      'resonatorVolleyWindup', 'resonatorVolleyStrike', 'resonatorQuakeRainWindup', 'resonatorQuakeRainStrike',
      'resonatorPodWindup', 'resonatorPodStrike', 'resonatorStompWindup', 'resonatorStompStrike',
    ],
    ironchew: ['ironchewBody', 'ironchewWindup', 'ironchewStrike', 'ironchewDrillWindup', 'ironchewDrillStrike', 'ironchewRockfallWindup', 'ironchewRockfallStrike'],
    multiarm: [
      'multiarmBody', 'multiarmArm', 'multiarmWindup', 'multiarmStrike', 'multiarmSlamWindup', 'multiarmSlamStrike',
      'multiarmSweepLowWindup', 'multiarmSweepLowStrike', 'multiarmSweepHighWindup', 'multiarmSweepHighStrike',
    ],
    gatekeeper: [
      'gatekeeperPod', 'gatekeeperShield', 'gatekeeperWindup', 'gatekeeperStrike', 'gatekeeperChargeWindup', 'gatekeeperChargeStrike',
      'gatekeeperScanWindup', 'gatekeeperScanStrike', 'gatekeeperVolleyWindup', 'gatekeeperVolleyStrike',
    ],
    hatchery: [
      'hatcheryRing', 'hatcheryWindup', 'hatcheryStrike', 'hatcheryPulseWindup', 'hatcheryPulseStrike',
      'hatcherySprayWindup', 'hatcherySprayStrike', 'hatcherySummonWindup', 'hatcherySummonStrike',
    ],
    echoLeader: [
      'echoBody', 'echoIdle', 'echoStagger', 'echoWindup', 'echoStrike', 'echoDashWindup', 'echoDashStrike',
      'echoLeaderSweepWindup', 'echoLeaderSweepStrike', 'echoLeaderVolleyWindup', 'echoLeaderVolleyStrike',
      'echoLeaderSpikeWindup', 'echoLeaderSpikeStrike',
    ],
  };

  // v0.52 / v0.55：Boss 专属招式整帧映射——只在蓄力 / 出招阶段生效；对应图未加载时自动回退通用动作帧。
  const BOSS_MOVE_ART = {
    resonator: {
      sweep: { windup: 'resonatorSweepWindup', strike: 'resonatorSweepStrike' },
      low: { windup: 'resonatorLowWindup', strike: 'resonatorLowStrike' },
      high: { windup: 'resonatorHighWindup', strike: 'resonatorHighStrike' },
      volley: { windup: 'resonatorVolleyWindup', strike: 'resonatorVolleyStrike' },
      quakeRain: { windup: 'resonatorQuakeRainWindup', strike: 'resonatorQuakeRainStrike' },
      pod: { windup: 'resonatorPodWindup', strike: 'resonatorPodStrike' },
      stomp: { windup: 'resonatorStompWindup', strike: 'resonatorStompStrike' },
    },
    ironchew: {
      drill: { windup: 'ironchewDrillWindup', strike: 'ironchewDrillStrike' },
      rockfall: { windup: 'ironchewRockfallWindup', strike: 'ironchewRockfallStrike' },
    },
    multiarm: {
      slam: { windup: 'multiarmSlamWindup', strike: 'multiarmSlamStrike' },
      sweepLow: { windup: 'multiarmSweepLowWindup', strike: 'multiarmSweepLowStrike' },
      sweepHigh: { windup: 'multiarmSweepHighWindup', strike: 'multiarmSweepHighStrike' },
    },
    gatekeeper: {
      charge: { windup: 'gatekeeperChargeWindup', strike: 'gatekeeperChargeStrike' },
      scan: { windup: 'gatekeeperScanWindup', strike: 'gatekeeperScanStrike' },
      volley: { windup: 'gatekeeperVolleyWindup', strike: 'gatekeeperVolleyStrike' },
    },
    hatchery: {
      pulse: { windup: 'hatcheryPulseWindup', strike: 'hatcheryPulseStrike' },
      spray: { windup: 'hatcherySprayWindup', strike: 'hatcherySprayStrike' },
      summon: { windup: 'hatcherySummonWindup', strike: 'hatcherySummonStrike' },
    },
    echoLeader: {
      dash: { windup: 'echoDashWindup', strike: 'echoDashStrike' },
      sweep: { windup: 'echoLeaderSweepWindup', strike: 'echoLeaderSweepStrike' },
      volley: { windup: 'echoLeaderVolleyWindup', strike: 'echoLeaderVolleyStrike' },
      spike: { windup: 'echoLeaderSpikeWindup', strike: 'echoLeaderSpikeStrike' },
    },
  };
  const bossArtRequested = {};

  function ensureBossArt(kind) {
    const keys = BOSS_ART_BY_KIND[kind];
    if (!keys || bossArtRequested[kind]) return;
    bossArtRequested[kind] = true;
    keys.forEach(key => {
      requestImage(BOSS_ART[key], img => {
        const keyed = keyOutImage(img);
        if (keyed) {
          bossArt[key] = keyed;
          bossHitArt[key] = makeHitFrame(keyed);
        }
      });
    });
  }

  // Boss 动作帧阶段：受击 > 硬直 > 蓄力（tele）> 出招（recover / 突进中）> 待机。
  // 只影响渲染姿态，不改判定与计时，测试环境没有素材时各 Boss 仍走原矢量分支。
  function bossPose(e) {
    if (e.flash > 0) return 'hit';
    if (e.stagger > 0) return 'stagger';
    if (e.action === 'tele') return 'windup';
    if (e.action === 'recover' || e.charging > 0) return 'strike';
    return 'idle';
  }

  // 受击帧强度 0~1：e.flash 从 0.12 递减
  function bossHitK(e) {
    return e.flash > 0 ? clamp(e.flash / 0.12, 0, 1) : 0;
  }

  // 受击时整件换成高亮受击帧，和原图同画幅，锚点不跳
  function bossFrameArt(key, e) {
    if (e.flash > 0 && bossHitArt[key]) return bossHitArt[key];
    return bossArt[key];
  }

  // 出招 / 受击朝向：取玩家所在一侧
  function bossFacing(e) {
    return player.x < e.x ? -1 : 1;
  }

  // 逐帧动作帧键名：蓄力（tele）用 windup 帧、出招（recover / 突进中）用 strike 帧；
  // 受击瞬间不换回拆件，只把当前动作帧换成高亮受击帧；硬直与待机仍走拆件姿态。
  function bossActionKey(e, windupKey, strikeKey) {
    if (e.stagger > 0) return null;
    const phase = e.action === 'tele' ? 'windup' : (e.action === 'recover' || e.charging > 0) ? 'strike' : null;
    if (!phase) return null;
    // v0.52：优先用该 Boss 该招式的专属整帧，缺图时回退到通用蓄力 / 出招帧。
    const move = BOSS_MOVE_ART[e.bossKind] && BOSS_MOVE_ART[e.bossKind][e.attack];
    if (move) {
      const key = move[phase];
      if (key && bossArt[key]) return key;
    }
    return phase === 'windup' ? windupKey : strikeKey;
  }

  function bossActionArt(e, windupKey, strikeKey) {
    const key = bossActionKey(e, windupKey, strikeKey);
    if (!key || !bossArt[key]) return null;
    const img = (e.flash > 0 && bossHitArt[key]) ? bossHitArt[key] : bossArt[key];
    return { key, img };
  }

  // v0.47：Boss 专属招式姿态差异——同一台 Boss 的蓄力 / 出招帧按具体招式叠加不同的倾角 / 位移 / 缩放，
  // 让低扫与高扫、砸地与横扫、冲刺与齐射等招式在共用的动作帧上也能一眼区分；判定与预警完全不变。
  const BOSS_MOVE_POSE = {
    resonator: {
      low: { windup: { dy: 4, sy: 0.97, rot: -0.02 }, strike: { dy: 6, sy: 0.94, rot: 0.03 } },
      high: { windup: { dy: -4, sy: 1.03, rot: 0.02 }, strike: { dy: -6, sy: 1.04, rot: -0.03 } },
      sweep: { windup: { dx: -4, rot: -0.04 }, strike: { dx: -6, sx: 1.04, rot: -0.06 } },
      quakeRain: { windup: { dy: -5, sy: 1.04 }, strike: { dy: 6, sy: 0.95 } },
      pod: { windup: { dx: 5, sx: 0.96 }, strike: { dx: 7, sx: 0.92 } },
      stomp: { windup: { dy: -5, sx: 0.97, sy: 1.06 }, strike: { dy: 7, sx: 1.05, sy: 0.92 } },
      volley: { windup: { dx: 3, sy: 1.02 }, strike: { dx: -3, sx: 1.03 } },
    },
    ironchew: {
      drill: { windup: { dx: -4, dy: 3, sx: 1.03, sy: 0.97 }, strike: { dx: 6, rot: 0.02 } },
      rockfall: { windup: { dy: -5, sx: 0.97, sy: 1.04 }, strike: { dy: 5, sx: 1.04, sy: 0.95 } },
    },
    multiarm: {
      slam: { windup: { dy: -6, sx: 0.96, sy: 1.06 }, strike: { dy: 7, sy: 0.92 } },
      sweepLow: { windup: { dy: 4, rot: -0.03 }, strike: { dy: 7, sx: 1.04, rot: -0.05 } },
      sweepHigh: { windup: { dy: -4, rot: 0.03 }, strike: { dy: -6, sx: 1.04, rot: 0.05 } },
    },
    gatekeeper: {
      scan: { windup: { sx: 0.95, sy: 1.04 }, strike: { sx: 1.06, sy: 0.96 } },
      volley: { windup: { dx: 4, rot: 0.03 }, strike: { dx: 3, dy: -3, rot: 0.05 } },
      charge: { windup: { dy: 5, sx: 1.05, sy: 0.93 }, strike: { dx: 7, sx: 1.04 } },
    },
    hatchery: {
      summon: { windup: { sx: 0.94, sy: 1.05 }, strike: { sx: 1.08, sy: 0.94 } },
      pulse: { windup: { rot: -0.3 }, strike: { rot: 0.3, sx: 0.95, sy: 1.05 } },
      spray: { windup: { sx: 1.05, sy: 0.96, rot: 0.14 }, strike: { sx: 0.93, sy: 1.07, rot: -0.14 } },
    },
    echoLeader: {
      dash: { windup: { dx: -7, dy: 4, rot: -0.04 }, strike: { dx: 8, dy: 2, sx: 1.04, rot: 0.03 } },
      volley: { windup: { dy: -3, sx: 0.96, sy: 1.03 }, strike: { dy: -2, sx: 1.03, sy: 0.97 } },
      sweep: { windup: { dx: -4, rot: -0.04 }, strike: { dx: 6, sx: 1.05, rot: 0.05 } },
      spike: { windup: { dy: 5, sx: 1.05, sy: 0.93 }, strike: { dy: -4, sx: 0.96, sy: 1.05 } },
    },
  };

  function bossMovePose(e, pose) {
    if (!e) return null;
    const table = BOSS_MOVE_POSE[e.bossKind];
    if (!table) return null;
    const set = table[e.attack];
    if (!set) return null;
    return set[pose || bossPose(e)] || null;
  }

  function applyBossMove(ctx, mv) {
    if (!mv) return;
    if (mv.dx || mv.dy) ctx.translate(mv.dx || 0, mv.dy || 0);
    if (mv.rot) ctx.rotate(mv.rot);
    if (mv.sx || mv.sy) ctx.scale(mv.sx || 1, mv.sy || 1);
  }

  // 回响救援机底座：保留接地关系，装甲躯干坐进底座里（v0.53 统一墨线部件 + 状态裂纹 / 余烬）
  function drawResonatorBase(e) {
    const st = bossPartState(e);
    drawInkPart(() => rr(-95, -46, 190, 46, 8), {
      box: { x: -95, y: -46, w: 190, h: 46 },
      top: '#7c887f', mid: '#5a665e', bottom: '#2f3a34',
      cracks: st.cracks, heat: st.heat * 0.4, seed: 41, line: 2.2,
    });
    ctx.fillStyle = 'rgba(226,238,230,.28)';
    ctx.fillRect(-88, -45, 176, 2);
  }

  function drawResonatorArt(e) {
    const phase2 = e.phase === 2;
    const x = e.x;
    const y = e.y;
    const pose = bossPose(e);
    const hitK = bossHitK(e);
    const face = bossFacing(e);
    const jolt = hitK > 0 ? Math.sin(hitK * Math.PI) : 0;
    const act = bossActionArt(e, 'resonatorWindup', 'resonatorStrike');
    const cfg = act ? BOSS_ACTION_CFG[act.key] : null;
    // 动作帧整体姿态：蓄力下沉后仰，出招前倾，硬直塌肩，受击后挫（逐帧位图自带姿态，只留受击抖动）
    const bodyY = act ? 0 : pose === 'windup' ? 4 : pose === 'stagger' ? 5 : pose === 'strike' ? 1 : 0;
    const lean = act ? 0 : pose === 'windup' ? -face * 0.03
      : pose === 'strike' ? face * 0.05
      : pose === 'stagger' ? face * 0.025
      : pose === 'hit' ? -face * 0.04 * jolt : 0;
    const squash = act ? 1 : pose === 'windup' ? 0.96 : pose === 'strike' ? 1.03 : pose === 'stagger' ? 0.94 : 1;
    const body = bossFrameArt('resonatorBody', e);
    const arm = bossFrameArt('resonatorArm', e);
    // 待机 / 硬直整帧（v0.44 试点）：蓄力 / 出招仍用动作帧，其余姿态优先画整幅待机或硬直图；
    // 缺图时自动落回拆件分支，受击瞬间换同画幅高亮帧。
    const poseKey = e.stagger > 0 ? 'resonatorStagger' : 'resonatorIdle';
    const whole = !act && bossArt[poseKey] ? { key: poseKey, cfg: BOSS_POSE_CFG[poseKey] } : null;
    const bobY = whole && pose === 'idle' ? Math.sin(elapsed * 1.6) * 1.8 : 0;
    let coreY = -132;
    let lampPos = [0, -233];
    ctx.save();
    groundShadow(x, y + 6, act ? cfg.shadow : whole ? whole.cfg.shadow : 80 + (pose === 'windup' ? 6 : 0), 0.34);
    ctx.translate(x, y + bodyY + bobY);
    ctx.rotate(lean);
    if (squash !== 1) ctx.scale(1 + (1 - squash) * 0.5, squash);
    if (pose === 'hit') ctx.translate(Math.sin(elapsed * 85) * 3 * hitK, 0);

    if (whole) {
      const wcfg = whole.cfg;
      const img = bossFrameArt(whole.key, e);
      const h = wcfg.h;
      const w = h * (img.width / img.height);
      ctx.drawImage(img, -w * wcfg.ax, -h, w, h);
      coreY = wcfg.cy;
      lampPos = wcfg.lamp;
    } else if (act) {
      const h = cfg.h;
      const w = h * (act.img.width / act.img.height);
      // 蓄力帧画面自带底座；出招帧画面只有悬浮机体，补画程序化底座承托
      if (!cfg.base) drawResonatorBase(e);
      ctx.save();
      applyBossMove(ctx, bossMovePose(e));
      ctx.drawImage(act.img, -w * cfg.ax, -h, w, h);
      ctx.restore();
      coreY = cfg.cy;
      lampPos = cfg.lamp;
    } else {
    drawResonatorBase(e);

    // 手臂动作帧：待机垂落微摆 / 蓄力外张抬起 / 出招横扫向玩家 / 硬直下垂
    if (arm) {
      const ah = 112;
      const aw = ah * (arm.width / arm.height);
      [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(side * 92, -160);
        let angle;
        if (pose === 'strike') {
          angle = -face * 1.05 + Math.sin(elapsed * 24 + side) * 0.04;
        } else if (pose === 'windup') {
          angle = -side * 0.75 + Math.sin(elapsed * 18 + side) * 0.05;
        } else if (pose === 'stagger') {
          angle = side * 0.2;
        } else if (pose === 'hit') {
          angle = side * 0.12 * jolt;
        } else {
          angle = side * 0.03 + Math.sin(elapsed * 1.4 + side) * 0.015;
        }
        ctx.rotate(angle);
        ctx.drawImage(arm, -aw / 2, 0, aw, ah);
        ctx.restore();
      });
    }

    // 躯干（含头部与肩座）：胸口圆孔对准核心判定 -132，底沿坐在底座上
    if (body) {
      const bh = 210;
      const bw = bh * (body.width / body.height);
      ctx.save();
      if (e.flash > 0 && !bossHitArt.resonatorBody) {
        try { ctx.filter = 'brightness(1.6)'; } catch (err3) { /* 忽略 */ }
      }
      ctx.drawImage(body, -bw / 2, -255, bw, bh);
      ctx.restore();
    }
    }

    // 出招残影：两臂扫向玩家一侧的弧线
    if (pose === 'strike') {
      ctx.save();
      ctx.globalAlpha = 0.24 + Math.sin(elapsed * 30) * 0.08;
      ctx.strokeStyle = phase2 ? '#a9eee3' : '#ffd9a8';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      const dirA = face > 0 ? 0 : Math.PI;
      ctx.beginPath();
      ctx.arc(0, coreY + 26, act ? 128 : 122, dirA - 0.85, dirA + 0.85);
      ctx.stroke();
      ctx.restore();
    }

    // 感染核心：弱点、二阶段换色；蓄力时搏动更快更大
    const pulse = 1 + Math.sin(elapsed * (pose === 'windup' ? 11 : 4)) * (pose === 'windup' ? 0.16 : 0.08);
    const coreGlow = ctx.createRadialGradient(0, coreY, 4, 0, coreY, pose === 'windup' ? 64 : 54);
    coreGlow.addColorStop(0, phase2 ? 'rgba(87,208,195,.5)' : 'rgba(232,132,60,.42)');
    coreGlow.addColorStop(1, 'rgba(87,208,195,0)');
    ctx.fillStyle = coreGlow;
    ctx.fillRect(-70, coreY - 70, 140, 140);
    ctx.fillStyle = phase2 ? '#57d0c3' : '#d9b25a';
    ctx.beginPath();
    ctx.arc(0, coreY, (phase2 ? 20 : 17) * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = phase2 ? '#d8fff7' : '#ffe0a8';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawCoreWear(0, coreY, (phase2 ? 20 : 17) * pulse, e, phase2 ? '#d9b25a' : '#d9b25a', 43);

    // 头部探照灯：图里是红灯，补一层光晕让它真的在发亮（硬直整帧的灯熄灭，只留很弱余光）
    glowBall(lampPos[0], lampPos[1], 7, '#ff7a5c', pose === 'stagger' ? 0.16 : 0.5);

    // 核心过热：可反击窗口
    if (e.vulnerable > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, coreY, (phase2 ? 46 : 40) + Math.sin(elapsed * 12) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff0b8';
      ctx.font = '600 12px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('核心过热', 0, coreY - 52);
    }
    ctx.restore();

    // 横扫预警：仍用代码画，位置和判定完全对得上
    if (e.action === 'tele' && (e.attack === 'low' || e.attack === 'high')) {
      const beamY = e.attack === 'low' ? 620 : 575;
      const warnColor = e.attack === 'low' ? '#ff7a5c' : '#ffb15c';
      ctx.globalAlpha = 0.45 + Math.sin(elapsed * 18) * 0.25;
      ctx.strokeStyle = warnColor;
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 9]);
      ctx.beginPath();
      ctx.moveTo(x - 620, beamY);
      ctx.lineTo(x + 40, beamY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffd9c0';
      ctx.font = '600 14px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(e.attack === 'low' ? '跳跃' : '卧倒', x - 290, beamY - 14);
    }
  }

  function drawEnemy(e) {
    // 有立绘就用立绘 + 程序化预警，缺图则走原来的矢量分支
    if (drawEnemyBitmap(e)) {
      drawEnemyTelegraph(e);
      return;
    }
    const x = e.x;
    const y = e.y;
    ctx.save();

    if (e.type === 'walker') {
      const bob = Math.sin(elapsed * 3.4 + e.x) * 2;
      groundShadow(x, y + 2, 34, 0.3);
      // 后腿：暗一档，先给纵深
      ctx.fillStyle = '#6d7568';
      ctx.fillRect(x - 30, y - 12 + bob, 10, 12);
      // 躯体：上亮下暗的甲壳
      ctx.fillStyle = e.flash > 0 ? '#fff6dc' : vgrad(y - 52 + bob, y - 4 + bob, '#d6cfb9', '#8a8778');
      ctx.beginPath();
      ctx.ellipse(x, y - 26 + bob, 36, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(28,38,32,.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 甲壳分节
      ctx.strokeStyle = 'rgba(60,66,54,.5)';
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.arc(x + i * 11, y - 22 + bob, 18, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
      // 前腿与足
      ctx.fillStyle = '#8d9384';
      ctx.fillRect(x - 26, y - 8 + bob, 10, 10);
      ctx.fillRect(x + 16, y - 8 + bob, 10, 10);
      // 背脊上的寄生芽
      ctx.fillStyle = 'rgba(127,174,60,.75)';
      ctx.beginPath();
      ctx.ellipse(x + 10, y - 46 + bob, 9, 6, -0.3, 0, Math.PI * 2);
      ctx.fill();
      // 双眼：带发光
      glowBall(x - 12, y - 32 + bob, 3.4, '#57d0c3', 0.28);
      glowBall(x + 2, y - 34 + bob, 3.4, '#57d0c3', 0.28);
      // 触须
      ctx.strokeStyle = 'rgba(87,208,195,.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 18, y - 44 + bob);
      ctx.quadraticCurveTo(x - 24, y - 52 + bob, x - 27 + Math.sin(elapsed * 4) * 2, y - 56 + bob);
      ctx.stroke();
    }

    if (e.type === 'drone') {
      const hover = Math.sin(elapsed * 5 + e.x) * 3;
      groundShadow(x, y + 2, 18, 0.16);
      // 悬浮光晕
      glowBall(x, y - 26 + hover, 16, '#57d0c3', 0.16);
      // 外壳：径向渐变，中心偏亮
      const shell = ctx.createRadialGradient(x - 5, y - 32 + hover, 3, x, y - 26 + hover, 20);
      shell.addColorStop(0, e.flash > 0 ? '#fff6dc' : '#c7d8d2');
      shell.addColorStop(1, e.flash > 0 ? '#fff6dc' : '#5c6e68');
      ctx.fillStyle = shell;
      ctx.beginPath();
      ctx.arc(x, y - 26 + hover, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#57d0c3';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 旋转桨叶
      const spin = elapsed * 14 + e.x;
      ctx.strokeStyle = 'rgba(169,238,227,.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        const a = spin + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * 10, y - 26 + hover + Math.sin(a) * 6);
        ctx.lineTo(x + Math.cos(a) * 27, y - 26 + hover + Math.sin(a) * 11);
        ctx.stroke();
      }
      // 环形护罩
      ctx.strokeStyle = 'rgba(169,238,227,.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(x, y - 26 + hover, 26, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      // 镜头
      glowBall(x, y - 26 + hover, 4, e.tele > 0 ? '#ff7a5c' : '#57d0c3', 0.35);
      if (e.tele > 0) {
        ctx.strokeStyle = 'rgba(255,122,92,.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y - 26 + hover, 22 + Math.sin(elapsed * 20) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (e.type === 'researcher') {
      const bob = Math.sin(elapsed * 4 + e.x) * 2;
      const top = y - e.h + bob;
      groundShadow(x, y + 2, 28, 0.3);
      // 白大褂：渐变 + 下摆压暗
      ctx.fillStyle = e.flash > 0 ? '#fff6dc' : vgrad(top, y - 6 + bob, '#f6f2e6', '#b6b7a9');
      rr(x - 26, top, 52, e.h - 8, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(40,48,42,.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 衣摆开衩与腰带
      ctx.strokeStyle = 'rgba(90,96,86,.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, top + 34 + bob);
      ctx.lineTo(x, y - 8 + bob);
      ctx.stroke();
      ctx.fillStyle = '#8f9a8e';
      ctx.fillRect(x - 26, y - 50 + bob, 52, 14);
      // 防护围裙的酸液污渍
      ctx.fillStyle = 'rgba(127,174,60,.22)';
      ctx.beginPath();
      ctx.ellipse(x + 8, y - 40 + bob, 11, 8, 0.3, 0, Math.PI * 2);
      ctx.fill();
      // 兜帽与呼吸面罩
      ctx.fillStyle = vgrad(top - 22, top + 20, '#7c8a80', '#4b5850');
      ctx.beginPath();
      ctx.arc(x, top + 14, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c9d2c6';
      rr(x - 9, top + 10, 18, 10, 4);
      ctx.fill();
      ctx.strokeStyle = '#7fae3c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 7, top + 22);
      ctx.quadraticCurveTo(x + 18, top + 30, x + 14, top + 44);
      ctx.stroke();
      // 注射枪（朝向玩家）
      const dir = player.x > e.x ? 1 : -1;
      ctx.fillStyle = '#c9a26a';
      rr(dir > 0 ? x + 16 : x - 40, y - 64 + bob, 24, 8, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(183,227,74,.85)';
      ctx.fillRect(dir > 0 ? x + 36 : x - 40, y - 63 + bob, 6, 6);
      if (e.tele > 0) {
        ctx.strokeStyle = 'rgba(255,122,92,.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, top + 14, 20 + Math.sin(elapsed * 18) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (e.type === 'linkCell') {
      const pulse = Math.sin(elapsed * 5 + e.x) * 3;
      groundShadow(x, y + 2, 34, 0.28);
      // 半透明胶质体：边缘亮、内部暗
      const bg = ctx.createRadialGradient(x - 8, y - 38, 4, x, y - 30, 42);
      bg.addColorStop(0, e.flash > 0 ? '#fff6dc' : 'rgba(196,240,120,.95)');
      bg.addColorStop(0.65, e.flash > 0 ? '#fff6dc' : 'rgba(127,174,60,.9)');
      bg.addColorStop(1, e.flash > 0 ? '#fff6dc' : 'rgba(58,92,30,.9)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(x, y - 30, 34 + pulse, 26 + pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(196,240,120,.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 触须：越往下越细、越透明
      ctx.strokeStyle = '#4f7a24';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 12, y - 12);
        ctx.quadraticCurveTo(x + i * 15 + Math.sin(elapsed * 6 + i) * 6, y - 6, x + i * 14 + Math.sin(elapsed * 6 + i) * 5, y);
        ctx.stroke();
      }
      // 细胞核
      glowBall(x + 2, y - 32, 7, '#d8ff9a', 0.3);
      ctx.fillStyle = 'rgba(60,92,30,.5)';
      ctx.beginPath();
      ctx.ellipse(x - 14, y - 24, 8, 5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    if (e.type === 'shieldTrooper') {
      const face = e.shieldFace || 1;
      const step = Math.sin(elapsed * 8 + e.x) * 2;
      const top = y - e.h;
      groundShadow(x, y + 2, 28, 0.32);
      // 双腿
      ctx.fillStyle = '#4b565d';
      rr(face > 0 ? x - 20 : x + 4, y - 22 + step, 16, 22, 5);
      ctx.fill();
      // 身体：装甲板分层
      ctx.fillStyle = e.flash > 0 ? '#fff6dc' : vgrad(top + step, y - 6 + step, '#93a1aa', '#4d5a62');
      rr(x - 22, top + step, 44, e.h - 6, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(24,32,36,.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(24,32,36,.35)';
      ctx.lineWidth = 1.5;
      for (let i = 1; i <= 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x - 22, top + step + i * 16);
        ctx.lineTo(x + 22, top + step + i * 16);
        ctx.stroke();
      }
      // 肩甲
      ctx.fillStyle = '#7b8a92';
      ctx.beginPath();
      ctx.ellipse(x - face * 16, top + 8 + step, 11, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      // 头盔与面罩
      ctx.fillStyle = vgrad(top - 28 + step, top + step, '#5c6b73', '#2b363c');
      rr(x - 16, top - 6 + step, 32, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#ffc8b8';
      ctx.fillRect(x - 10 + face * 4, top + 2 + step, 10, 4);
      // 盾牌：正面挡弹，画得更像实心板
      const sx = face > 0 ? x + 12 : x - 34;
      ctx.fillStyle = e.flash > 0 ? '#fff6dc' : vgrad(top + 4, y - 2, '#e2e9df', '#8c9a94');
      rr(sx, top + 4, 22, e.h - 2, 5);
      ctx.fill();
      ctx.strokeStyle = '#6d7a72';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.fillRect(sx + 4, top + 10, 3, e.h - 18);
      ctx.fillStyle = alpha('#9ad8ff', 0.6);
      ctx.fillRect(face > 0 ? sx + 17 : sx + 2, top + 12, 3, e.h - 22);
      if (e.tele > 0) {
        ctx.strokeStyle = 'rgba(255,122,92,.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y - e.h / 2, 40 + Math.sin(elapsed * 16) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (e.type === 'sniperDrone') {
      const hover = Math.sin(elapsed * 3 + e.x) * 4;
      const cy = y + hover;
      // 蓄力线：预警时直接画出弹道方向
      if (e.tele > 0) {
        const a = Math.atan2((player.y - player.h * 0.5) - cy, player.x - x);
        ctx.save();
        ctx.globalAlpha = 0.35 + Math.sin(elapsed * 20) * 0.2;
        ctx.strokeStyle = '#ff9a6a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, cy);
        ctx.lineTo(x + Math.cos(a) * 1200, cy + Math.sin(a) * 1200);
        ctx.stroke();
        ctx.restore();
      }
      groundShadow(x, y + 2, 16, 0.14);
      // 悬浮环
      ctx.strokeStyle = 'rgba(154,216,255,.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, cy + 22, 18 + Math.sin(elapsed * 4) * 2, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      // 机身：多面体渐变
      const bodyGrad = ctx.createLinearGradient(x - 24, cy - 18, x + 18, cy + 16);
      bodyGrad.addColorStop(0, e.flash > 0 ? '#fff6dc' : '#b6c2c9');
      bodyGrad.addColorStop(1, e.flash > 0 ? '#fff6dc' : '#5b666d');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(x - 24, cy - 18);
      ctx.lineTo(x + 24, cy - 18);
      ctx.lineTo(x + 14, cy + 16);
      ctx.lineTo(x - 14, cy + 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,28,34,.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 侧挂弹匣
      ctx.fillStyle = '#4d585f';
      rr(x - 30, cy - 8, 8, 16, 3);
      ctx.fill();
      rr(x + 22, cy - 8, 8, 16, 3);
      ctx.fill();
      // 瞄准镜：预警时转为红色并放大
      const lens = e.tele > 0 ? '#ff7a5c' : '#ffc8b8';
      glowBall(x + sign(player.x - x) * 8, cy - 2, e.tele > 0 ? 6 : 5, lens, e.tele > 0 ? 0.5 : 0.25);
      // 顶部天线
      ctx.strokeStyle = 'rgba(154,216,255,.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, cy - 18);
      ctx.lineTo(x - 4, cy - 28);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(154,216,255,.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, cy - 20, 22, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (e.type === 'spitter') {
      const pulse = 1 + Math.sin(elapsed * 5) * 0.06;
      groundShadow(x, y + 2, 26, 0.3);
      // 扎根的肉座
      ctx.fillStyle = '#7c7a68';
      ctx.beginPath();
      ctx.ellipse(x, y - 6, 30, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // 躯干：上亮下暗，带湿润高光
      const bodyGrad = ctx.createLinearGradient(x - 26, y - 76, x + 22, y - 6);
      bodyGrad.addColorStop(0, e.flash > 0 ? '#fff6dc' : '#e3ddc8');
      bodyGrad.addColorStop(1, e.flash > 0 ? '#fff6dc' : '#8e8c78');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(x, y - 38, 26, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(40,44,32,.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 表皮褶皱
      ctx.strokeStyle = 'rgba(90,88,68,.4)';
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.arc(x + i * 9, y - 34, 22, Math.PI * 1.2, Math.PI * 1.8);
        ctx.stroke();
      }
      // 酸囊：带发光
      glowBall(x + 14, y - 66, 14 * pulse, '#b7e34a', 0.28);
      ctx.strokeStyle = '#eaffb0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(x + 14, y - 66, 16 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(234,255,176,.5)';
      ctx.beginPath();
      ctx.ellipse(x + 10, y - 72, 5, 7, -0.4, 0, Math.PI * 2);
      ctx.fill();
      // 眼与口
      glowBall(x - 10, y - 54, 4, '#3c4a2a', 0.18);
      ctx.fillStyle = 'rgba(60,74,42,.8)';
      ctx.beginPath();
      ctx.ellipse(x - 4, y - 30, 8, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      if (e.tele > 0) {
        ctx.strokeStyle = 'rgba(183,227,74,.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y - 38, 42 + (0.65 - e.tele) * 30, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (e.type === 'turret') {
      const dir = sign(player.x - x);
      groundShadow(x, y + 2, 30, 0.32);
      // 底座
      ctx.fillStyle = vgrad(y - 16, y, '#7b847a', '#3d473d');
      rr(x - 30, y - 12, 60, 12, 4);
      ctx.fill();
      ctx.fillStyle = '#5f6a5f';
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.arc(x + i * 12, y - 5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // 塔身
      ctx.fillStyle = e.flash > 0 ? '#fff6dc' : vgrad(y - 46, y - 10, '#a6ae9f', '#59645a');
      ctx.fillRect(x - 24, y - 46, 48, 36);
      ctx.strokeStyle = 'rgba(26,34,28,.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 24, y - 46, 48, 36);
      // 散热格栅
      ctx.strokeStyle = 'rgba(26,34,28,.35)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x - 18, y - 40 + i * 7);
        ctx.lineTo(x + 18, y - 40 + i * 7);
        ctx.stroke();
      }
      // 炮管
      ctx.fillStyle = vgrad(y - 40, y - 30, '#d4876a', '#8f4030');
      ctx.fillRect(x + dir * 6, y - 38, dir * 30, 9);
      ctx.fillStyle = '#ffbd86';
      ctx.fillRect(x + dir * 33, y - 37, dir * 4, 7);
      // 炮口指示灯
      glowBall(x, y - 40, 5, e.tele > 0 ? '#ff7a5c' : '#3f4b3f', 0.25);
      if (e.elite) {
        // 精英标记：外圈与三连发提示
        const pulse = 0.6 + Math.sin(elapsed * 6) * 0.25;
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = '#e8843c';
        ctx.lineWidth = 2.5;
        rr(x - 32, y - 56, 64, 58, 6);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffbd86';
        ctx.font = '600 12px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('精英', x, y - 66);
      }
      if (e.tele > 0) {
        ctx.strokeStyle = 'rgba(255,122,92,.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y - 40, 22 + Math.sin(elapsed * 20) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (e.type === 'boss' && e.bossKind === 'resonator' && bossArt.resonatorBody) {
      drawResonatorArt(e);
    } else if (e.type === 'boss' && e.bossKind === 'ironchew') {
      drawIronchew(e);
    } else if (e.type === 'boss' && e.bossKind === 'multiarm') {
      drawMultiarm(e);
    } else if (e.type === 'boss' && e.bossKind === 'gatekeeper') {
      drawGatekeeper(e);
    } else if (e.type === 'boss' && e.bossKind === 'hatchery') {
      drawHatchery(e);
    } else if (e.type === 'boss' && e.bossKind === 'echoLeader') {
      drawEchoLeader(e);
    } else if (e.type === 'boss') {
      const phase2 = e.phase === 2;
      ctx.save();
      ctx.translate(x, y);
      groundShadow(0, 6, 78, 0.34);

      // 底座与机械臂
      ctx.fillStyle = vgrad(-46, 0, '#5f6b63', '#2b352f');
      rr(-74, -46, 148, 46, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(14,20,17,.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = vgrad(-190, -68, '#7f8b80', '#414d45');
      rr(-108, -190, 28, 122, 10);
      ctx.fill();
      rr(80, -190, 28, 122, 10);
      ctx.fill();

      // 机身：受光渐变 + 装甲分块
      ctx.fillStyle = e.flash > 0 ? '#fff6dc' : vgrad(-215, -39, '#a8b3a6', '#58645a');
      rr(-80, -215, 160, 176, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,40,34,.55)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // 装甲接缝
      ctx.strokeStyle = 'rgba(40,50,43,.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-58, -190); ctx.lineTo(-58, -60);
      ctx.moveTo(58, -190); ctx.lineTo(58, -60);
      ctx.stroke();

      // 头部与探照灯
      ctx.fillStyle = vgrad(-248, -202, '#73806f', '#3a453c');
      rr(-38, -248, 76, 46, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,28,24,.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
      glowBall(0, -226, 7, '#ff7a5c', 0.55);
      ctx.fillStyle = 'rgba(255,122,92,.28)';
      ctx.beginPath();
      ctx.ellipse(0, -226, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // 感染核心
      const pulse = 1 + Math.sin(elapsed * 4) * 0.08;
      const coreGlow = ctx.createRadialGradient(0, -130, 4, 0, -130, 54);
      coreGlow.addColorStop(0, phase2 ? 'rgba(87,208,195,.45)' : 'rgba(232,132,60,.35)');
      coreGlow.addColorStop(1, 'rgba(87,208,195,0)');
      ctx.fillStyle = coreGlow;
      ctx.fillRect(-60, -190, 120, 120);
      ctx.fillStyle = phase2 ? '#57d0c3' : '#d9b25a';
      ctx.beginPath();
      ctx.arc(0, -130, (phase2 ? 27 : 22) * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = phase2 ? '#d8fff7' : '#ffe0a8';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 核心过热：可反击窗口
      if (e.vulnerable > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -130, (phase2 ? 46 : 40) + Math.sin(elapsed * 12) * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fff0b8';
        ctx.font = '600 12px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('核心过热', 0, -184);
      }

      // 菌丝
      ctx.strokeStyle = phase2 ? 'rgba(87,208,195,.7)' : 'rgba(183,227,74,.45)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i += 1) {
        const sx = -50 + i * 34;
        ctx.beginPath();
        ctx.moveTo(sx, -70);
        ctx.quadraticCurveTo(sx + 14, -100, sx + 8, -128);
        ctx.stroke();
      }

      ctx.restore();

      // 横扫预警
      if (e.action === 'tele' && (e.attack === 'low' || e.attack === 'high')) {
        const beamY = e.attack === 'low' ? 620 : 575;
        const warnColor = e.attack === 'low' ? '#ff7a5c' : '#ffb15c';
        ctx.globalAlpha = 0.45 + Math.sin(elapsed * 18) * 0.25;
        ctx.strokeStyle = warnColor;
        ctx.lineWidth = 3;
        ctx.setLineDash([14, 9]);
        ctx.beginPath();
        ctx.moveTo(x - 620, beamY);
        ctx.lineTo(x + 40, beamY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffd9c0';
        ctx.font = '600 14px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(e.attack === 'low' ? '跳跃' : '卧倒', x - 290, beamY - 14);
      }
    }
    // 血条
    if (e.type !== 'boss') {
      const hpw = 46;
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.fillRect(x - hpw / 2, y - e.h - 16, hpw, 5);
      ctx.fillStyle = '#d96a5f';
      ctx.fillRect(x - hpw / 2, y - e.h - 16, hpw * Math.max(0, e.hp / e.maxHp), 5);
    }
    ctx.restore();
  }

  // ---------- 位图主角动作帧 ----------
  // 主角立绘带洋红底，运行时抠掉并裁到人物包围盒；每个动作一张图，按状态切换，
  // 缺帧回退到站立帧，图片未就绪或测试环境没有 DOM 时自动退回程序化绘制。
  // h / w：相对判定盒高度的绘制倍率（prone 用 w 表示按宽度算）；ax：锚点在裁切后的横向比例。
  const HERO_FRAMES = {
    stand: { src: 'assets/hero-stand.webp', h: 1.04, ax: 0.42 },
    runA: { src: 'assets/hero-run-a.webp', h: 1.02, ax: 0.57 },
    runB: { src: 'assets/hero-run-b.webp', h: 1.02, ax: 0.45 },
    jump: { src: 'assets/hero-jump.webp', h: 0.98, ax: 0.42 },
    hurt: { src: 'assets/hero-hurt.webp', h: 1.00, ax: 0.48 },
    crouch: { src: 'assets/hero-crouch.webp', h: 1.04, ax: 0.45 },
    roll: { src: 'assets/hero-roll.webp', h: 1.06, ax: 0.54 },
    prone: { src: 'assets/hero-prone.webp', mode: 'w', w: 3.1, ax: 0.5 },
    // 射击帧：站 / 跑 / 跳各一张举枪瞄准位图；mz 是枪口在抠底包围盒内的归一化坐标，
    // flash 标记图里已经画了枪口闪光，不再叠程序化圆点。
    fireStand: { src: 'assets/hero-fire-stand.webp', h: 1.06, ax: 0.45, mz: [0.985, 0.135] },
    fireRun: { src: 'assets/hero-fire-run.webp', h: 1.02, ax: 0.45, mz: [0.885, 0.135], flash: true },
    fireJump: { src: 'assets/hero-fire-jump.webp', h: 0.95, ax: 0.16, mz: [0.88, 0.165], flash: true },
    // v0.35：蹲 / 卧也补上独立射击帧（此前沿用蹲 / 卧帧叠程序化圆点）
    fireCrouch: { src: 'assets/hero-fire-crouch.webp', h: 1.04, ax: 0.47, mz: [0.905, 0.26] },
    fireProne: { src: 'assets/hero-fire-prone.webp', mode: 'w', w: 3.1, ax: 0.5, mz: [0.985, 0.425], flash: true },
  };
  const HERO_WEAPON_FRAMES = {
    // v0.52 / v0.55：分武器整帧——每把武器覆盖全部 12 个姿态（站 / 射 + 跑 A/B + 跳 + 蹲 + 卧 + 翻滚 + 对应射击帧）。
    // 枪身直接画进整帧，不再叠程序化枪形；h / w 沿用通用帧基准，ax 取人物包围盒不透明像素质心，mz 为枪口归一化坐标。
    shotgun: {
      stand: { src: 'assets/hero-shotgun-stand.webp', h: 1.04, ax: 0.388, mz: [0.986, 0.329] },
      fire: { src: 'assets/hero-shotgun-fire.webp', h: 1.06, ax: 0.444, mz: [0.986, 0.209] },
      runA: { src: 'assets/hero-shotgun-run-a.webp', h: 1.02, ax: 0.419 },
      runB: { src: 'assets/hero-shotgun-run-b.webp', h: 1.02, ax: 0.476 },
      jump: { src: 'assets/hero-shotgun-jump.webp', h: 0.98, ax: 0.425 },
      crouch: { src: 'assets/hero-shotgun-crouch.webp', h: 1.04, ax: 0.429 },
      roll: { src: 'assets/hero-shotgun-roll.webp', h: 1.06, ax: 0.482 },
      prone: { src: 'assets/hero-shotgun-prone.webp', mode: 'w', w: 3.1, ax: 0.523 },
      fireRun: { src: 'assets/hero-shotgun-fire-run.webp', h: 1.02, ax: 0.512, mz: [0.984, 0.175] },
      fireJump: { src: 'assets/hero-shotgun-fire-jump.webp', h: 0.95, ax: 0.471, mz: [0.985, 0.204] },
      fireCrouch: { src: 'assets/hero-shotgun-fire-crouch.webp', h: 1.04, ax: 0.412, mz: [0.986, 0.327] },
      fireProne: { src: 'assets/hero-shotgun-fire-prone.webp', mode: 'w', w: 3.1, ax: 0.521, mz: [0.986, 0.623] },
    },
    rail: {
      stand: { src: 'assets/hero-rail-stand.webp', h: 1.04, ax: 0.30, mz: [0.986, 0.25] },
      fire: { src: 'assets/hero-rail-fire.webp', h: 1.06, ax: 0.428, mz: [0.985, 0.15] },
      runA: { src: 'assets/hero-rail-run-a.webp', h: 1.02, ax: 0.407 },
      runB: { src: 'assets/hero-rail-run-b.webp', h: 1.02, ax: 0.432 },
      jump: { src: 'assets/hero-rail-jump.webp', h: 0.98, ax: 0.434 },
      crouch: { src: 'assets/hero-rail-crouch.webp', h: 1.04, ax: 0.44 },
      roll: { src: 'assets/hero-rail-roll.webp', h: 1.06, ax: 0.468 },
      prone: { src: 'assets/hero-rail-prone.webp', mode: 'w', w: 3.1, ax: 0.511 },
      fireRun: { src: 'assets/hero-rail-fire-run.webp', h: 1.02, ax: 0.437, mz: [0.986, 0.168] },
      fireJump: { src: 'assets/hero-rail-fire-jump.webp', h: 0.95, ax: 0.408, mz: [0.986, 0.646] },
      fireCrouch: { src: 'assets/hero-rail-fire-crouch.webp', h: 1.04, ax: 0.404, mz: [0.987, 0.326] },
      fireProne: { src: 'assets/hero-rail-fire-prone.webp', mode: 'w', w: 3.1, ax: 0.489, mz: [0.987, 0.419] },
    },
    grenade: {
      stand: { src: 'assets/hero-grenade-stand.webp', h: 1.04, ax: 0.447, mz: [0.983, 0.30] },
      fire: { src: 'assets/hero-grenade-fire.webp', h: 1.06, ax: 0.454, mz: [0.985, 0.188] },
      runA: { src: 'assets/hero-grenade-run-a.webp', h: 1.02, ax: 0.531 },
      runB: { src: 'assets/hero-grenade-run-b.webp', h: 1.02, ax: 0.519 },
      jump: { src: 'assets/hero-grenade-jump.webp', h: 0.98, ax: 0.504 },
      crouch: { src: 'assets/hero-grenade-crouch.webp', h: 1.04, ax: 0.49 },
      roll: { src: 'assets/hero-grenade-roll.webp', h: 1.06, ax: 0.525 },
      prone: { src: 'assets/hero-grenade-prone.webp', mode: 'w', w: 3.1, ax: 0.53 },
      fireRun: { src: 'assets/hero-grenade-fire-run.webp', h: 1.02, ax: 0.484, mz: [0.986, 0.193] },
      fireJump: { src: 'assets/hero-grenade-fire-jump.webp', h: 0.95, ax: 0.487, mz: [0.986, 0.332] },
      fireCrouch: { src: 'assets/hero-grenade-fire-crouch.webp', h: 1.04, ax: 0.425, mz: [0.986, 0.244] },
      fireProne: { src: 'assets/hero-grenade-fire-prone.webp', mode: 'w', w: 3.1, ax: 0.532, mz: [0.987, 0.462] },
    },
  };
  const heroArt = { ready: false, keyed: null, frames: {}, hits: {} };
  let heroArtOn = true;

  function keyOutImage(img) {
    try {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) return null;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, w, h);
      const px = data.data;
      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const i = (y * w + x) * 4;
          const r = px[i];
          const gg = px[i + 1];
          const b = px[i + 2];
          const d = Math.min(r, b) - gg;
          if (d > 55 && r > 110 && b > 110) {
            px[i + 3] = 0;
            continue;
          }
          if (d > 24) {
            // 半透明边缘去洋红溢色
            px[i] = Math.round(r * 0.82);
            px[i + 1] = Math.min(255, gg + 24);
            px[i + 2] = Math.round(b * 0.82);
            px[i + 3] = Math.round(px[i + 3] * 0.8);
          }
          if (px[i + 3] > 24) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      g.putImageData(data, 0, 0);
      if (maxX <= minX || maxY <= minY) return null;
      // 裁到人物包围盒，绘制时“脚底对齐地面、头顶对齐身高”
      const cw = maxX - minX + 1;
      const ch = maxY - minY + 1;
      const out = document.createElement('canvas');
      out.width = cw;
      out.height = ch;
      out.getContext('2d').drawImage(c, minX, minY, cw, ch, 0, 0, cw, ch);
      return out;
    } catch (err) {
      return null;
    }
  }

  // 受击帧：保留轮廓与暗部纹理，整体压成高亮白金色并带一点橙红，
  // 和原图同画幅，不需要额外素材也不会和动作帧错位。
  function makeHitFrame(src) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    try {
      const c = document.createElement('canvas');
      c.width = src.width;
      c.height = src.height;
      const g = c.getContext('2d');
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(255,244,215,0.74)';
      g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = 'rgba(255,120,80,0.26)';
      g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'source-over';
      return c;
    } catch (err7) {
      return null;
    }
  }

  function loadHeroArt() {
    if (typeof Image !== 'function' || typeof document === 'undefined') return;
    if (typeof document.createElement !== 'function') return;
    Object.keys(HERO_FRAMES).forEach(name => {
      const cfg = HERO_FRAMES[name];
      requestImage(cfg.src, img => {
        const keyed = keyOutImage(img);
        if (!keyed) return;
        heroArt.frames[name] = { img: keyed, cfg };
        heroArt.hits[name] = makeHitFrame(keyed);
        if (name === 'stand') {
          heroArt.keyed = keyed;
          heroArt.ready = true;
        }
      });
    });
    // 标题阶段只加载三把武器的站姿 / 射击帧（都在 atlas-hero 里）；其余动作整帧首次用枪时按需加载。
    ['shotgun', 'rail', 'grenade'].forEach(wp => {
      ['stand', 'fire'].forEach(mode => {
        const cfg = HERO_WEAPON_FRAMES[wp][mode];
        const key = heroWeaponFrameKey(wp, mode === 'stand' ? 'stand' : 'fireStand');
        requestImage(cfg.src, img => {
          const keyed = keyOutImage(img);
          if (!keyed) return;
          heroArt.frames[key] = { img: keyed, cfg };
          heroArt.hits[key] = makeHitFrame(keyed);
        });
      });
    });
  }

  // 分武器整帧的帧 key 规则：stand / fireStand 沿用 v0.52 的 <weapon>Stand / <weapon>Fire，其余按姿态名拼接。
  function heroWeaponFrameKey(wp, baseName) {
    if (baseName === 'stand') return wp + 'Stand';
    if (baseName === 'fireStand') return wp + 'Fire';
    return wp + baseName.charAt(0).toUpperCase() + baseName.slice(1);
  }

  const heroWeaponRequested = {};
  // v0.55：分武器动作整帧（30 张）按需加载——首次使用某把非步枪武器时拉取对应武器图集；
  // 图集失败回退单图，单图也缺失时 heroDedicatedKey 返回 null，继续走通用帧 + 程序化枪形叠加。
  function ensureHeroWeaponArt(wp) {
    if (!wp || wp === 'rifle') return;
    const set = HERO_WEAPON_FRAMES[wp];
    if (!set) return;
    if (!heroWeaponRequested[wp]) heroWeaponRequested[wp] = {};
    Object.keys(set).forEach(baseName => {
      if (baseName === 'stand' || baseName === 'fire') return;
      const key = heroWeaponFrameKey(wp, baseName);
      if (heroWeaponRequested[wp][key]) return;
      heroWeaponRequested[wp][key] = true;
      const cfg = set[baseName];
      requestImage(cfg.src, img => {
        const keyed = keyOutImage(img);
        if (!keyed) return;
        heroArt.frames[key] = { img: keyed, cfg };
        heroArt.hits[key] = makeHitFrame(keyed);
      });
    });
  }

  // 主角各武器持枪姿态（v0.40）：立绘共用一套动作帧，非步枪在立绘枪身位置叠一层程序化枪械外形。
  // 射击帧直接用标定好的 mz 枪口坐标；待机 / 跑动 / 蹲 / 卧用下面这张归一化锚点表（相对抠底包围盒）。
  const HERO_IDLE_MUZZLE = {
    stand: { x: 0.93, y: 0.35, ang: -0.05 },
    runA: { x: 0.9, y: 0.4, ang: 0.07 },
    runB: { x: 0.86, y: 0.34, ang: -0.12 },
    crouch: { x: 0.9, y: 0.29, ang: -0.02 },
    prone: { x: 0.96, y: 0.46, ang: 0 },
  };
  // 各武器枪管相对立绘枪口锚点的延伸量（rail 探出一截）与枪口闪光偏移。
  const HERO_WEAPON_SHAPE = {
    rifle: { muzzle: 0, flash: 0 },
    shotgun: { muzzle: 0, flash: 3 },
    rail: { muzzle: 26, flash: 26 },
    grenade: { muzzle: 3, flash: 4 },
  };

  // 纯函数：返回当前武器在当前动作帧上的枪口锚点（本地坐标，与 drawImage 同坐标系）；步枪沿用立绘不叠加。
  function heroWeaponAnchor(cfg, name, w, h, ax) {
    if (weapon === 'rifle') return null;
    const shape = HERO_WEAPON_SHAPE[weapon] || HERO_WEAPON_SHAPE.rifle;
    const tilt = weapon === 'shotgun' ? -0.02 : weapon === 'grenade' ? 0.02 : 0;
    if (cfg && cfg.mz) {
      return {
        mx: -ax + w * cfg.mz[0] + shape.muzzle,
        my: -h + h * cfg.mz[1],
        ang: tilt,
      };
    }
    const idle = HERO_IDLE_MUZZLE[name];
    if (!idle) return null;
    return {
      mx: -ax + w * idle.x,
      my: -h + h * idle.y,
      ang: idle.ang + tilt,
    };
  }

  // 画武器外形：霰弹枪（短粗双管 + 泵动护木）、磁轨（细长轨 + 发光线圈）、榴弹（粗管 + 转轮弹仓）。
  // 开火瞬间按 p.muzzle 做轻微后坐：霰弹护木后拉、磁轨线圈提亮。
  function drawHeroWeaponOverlay(cfg, name, w, h, ax) {
    if (weapon === 'rifle') return;
    const pose = heroWeaponAnchor(cfg, name, w, h, ax);
    if (!pose) return;
    const firing = player.muzzle > 0;
    const recoil = firing ? clamp(player.muzzle / 0.06, 0, 1) : 0;
    ctx.save();
    ctx.translate(pose.mx - recoil * (weapon === 'shotgun' ? 3 : 1.5), pose.my);
    ctx.rotate(pose.ang);
    ctx.lineJoin = 'round';
    if (weapon === 'shotgun') {
      ctx.fillStyle = '#3a3631';
      rr(-52, -7, 55, 9, 3);
      ctx.fill();
      ctx.fillStyle = '#8f8468';
      ctx.fillRect(-48, -6, 44, 2);
      ctx.fillStyle = '#b98a4d';
      rr(-36 + recoil * 6, 1, 20, 9, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,16,14,.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ffb066';
      rr(-3, -8, 8, 11, 2);
      ctx.fill();
      ctx.fillStyle = '#2a2622';
      ctx.beginPath();
      ctx.arc(2, -4.2, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(2, -0.4, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (weapon === 'rail') {
      ctx.fillStyle = '#2f4a5c';
      rr(-66, -5, 92, 9, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,16,14,.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#9ad8ff';
      ctx.fillRect(-60, -4, 78, 2);
      const pulse = (firing ? 0.95 : 0.65) + Math.sin(elapsed * 9) * 0.2;
      for (let i = 0; i < 3; i += 1) {
        const cx = -8 - i * 17;
        ctx.fillStyle = alpha('#9ad8ff', clamp(pulse, 0, 1));
        rr(cx, -8, 5, 15, 2);
        ctx.fill();
        ctx.fillStyle = '#e8f8ff';
        ctx.fillRect(cx + 1.5, -6, 2, 11);
      }
      ctx.fillStyle = '#4f7f9e';
      rr(18, -4, 10, 7, 2);
      ctx.fill();
      ctx.fillStyle = '#e8f8ff';
      rr(25, -3, 7, 5, 2);
      ctx.fill();
    } else if (weapon === 'grenade') {
      ctx.fillStyle = '#5a4a3a';
      rr(-46, -8, 50, 15, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,16,14,.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#8a7458';
      ctx.fillRect(-42, -6, 36, 2);
      ctx.fillStyle = '#7a5a3c';
      ctx.beginPath();
      ctx.arc(-25, 7.5, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb066';
      ctx.beginPath();
      ctx.arc(-25, 7.5, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb066';
      rr(-10, -7, 6, 13, 2);
      ctx.fill();
      ctx.fillStyle = '#2a2622';
      ctx.beginPath();
      ctx.arc(2, -1, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd9a0';
      ctx.fillRect(-2, -4, 6, 2);
    }
    ctx.restore();
  }

  // 按玩家状态挑动作帧：受击 > 翻滚 > 射击（卧/蹲/腾空/跑/站）> 卧倒 > 下蹲 > 腾空 > 跑动两帧循环 > 站立
  // 开火时如果正在蹲 / 卧，优先用蹲射 / 卧射帧，保持瞄准姿态的连贯。
  function heroFrameName(p) {
    if (p.hurtT > 0) return 'hurt';
    if (p.rollTime > 0) return 'roll';
    if (p.firePose > 0) {
      if (p.stance === 'prone') return 'fireProne';
      if (p.stance === 'crouch') return 'fireCrouch';
      if (!p.onGround) return 'fireJump';
      return Math.abs(p.vx) > 24 ? 'fireRun' : 'fireStand';
    }
    if (p.stance === 'prone') return 'prone';
    if (p.stance === 'crouch') return 'crouch';
    if (!p.onGround) return 'jump';
    if (Math.abs(p.vx) > 24) {
      const step = Math.floor(elapsed * (7 + Math.abs(p.vx) / 55)) % 2;
      return step ? 'runB' : 'runA';
    }
    return 'stand';
  }

  // v0.55：分武器整帧接管三把非步枪武器的全部 12 个姿态（含射击态）；受击与步枪继续用通用帧 + 程序化枪形。
  function heroDedicatedKey(baseName) {
    const set = HERO_WEAPON_FRAMES[weapon];
    if (!set) return null;
    if (baseName === 'stand') return heroArt.frames[heroWeaponFrameKey(weapon, 'stand')] ? heroWeaponFrameKey(weapon, 'stand') : null;
    if (baseName === 'fireStand') return heroArt.frames[heroWeaponFrameKey(weapon, 'fireStand')] ? heroWeaponFrameKey(weapon, 'fireStand') : null;
    if (!Object.prototype.hasOwnProperty.call(set, baseName)) return null;
    const key = heroWeaponFrameKey(weapon, baseName);
    return heroArt.frames[key] ? key : null;
  }

  function drawHeroSprite() {
    const p = player;
    const baseName = heroFrameName(p);
    const dedicatedKey = heroDedicatedKey(baseName);
    const name = dedicatedKey || baseName;
    const dedicated = !!dedicatedKey;
    const frame = heroArt.frames[name] || heroArt.frames[baseName] || heroArt.frames.stand;
    if (!frame) return false;
    const cfg = frame.cfg;
    const ratio = frame.img.width / frame.img.height;
    let w;
    let h;
    if (cfg.mode === 'w') {
      w = p.h * cfg.w;
      h = w / ratio;
    } else {
      h = p.h * cfg.h;
      w = h * ratio;
    }
    const ax = w * cfg.ax;
    const run = clamp(Math.abs(p.vx) / 320, 0, 1);
    const movingOnGround = p.onGround && p.stance === 'stand' && p.rollTime <= 0;
    const bob = movingOnGround ? Math.sin(elapsed * 15) * 1.4 * run : 0;
    const hurtK = p.hurtT > 0 ? Math.sin(clamp(p.hurtT / 0.24, 0, 1) * Math.PI) : 0;
    const lean = clamp(p.vx / 900, -0.09, 0.09)
      + (p.onGround ? 0 : clamp(p.vy / 2600, -0.05, 0.05))
      - p.facing * hurtK * 0.14;
    // 受击前 0.08s 用高亮受击帧，之后回落到仰身帧
    const img = (p.hurtT > 0 && p.hurtT < 0.08 && heroArt.hits[name])
      ? heroArt.hits[name]
      : frame.img;

    ctx.save();
    if (p.rollTime > 0) {
      const t = 1 - p.rollTime / PLAYER.rollTime;
      // 翻滚残影：身后两道逐渐变淡的弧
      ctx.save();
      ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.22);
      ctx.strokeStyle = '#a9eee3';
      ctx.lineWidth = 6;
      for (let i = 1; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.arc(p.x, p.y - 38, 30 + i * 8, Math.PI * 0.6, Math.PI * 1.4);
        ctx.stroke();
      }
      ctx.restore();
      ctx.translate(p.x, p.y - h * 0.5);
      ctx.rotate(p.facing * t * Math.PI * 1.6);
      ctx.drawImage(img, -ax, -h * 0.5, w, h);
      ctx.restore();
      return true;
    }
    if (p.stance === 'prone') {
      ctx.translate(p.x, p.y);
      ctx.scale(p.facing, 1);
      ctx.drawImage(img, -ax, -h, w, h);
      if (!dedicated) drawHeroWeaponOverlay(cfg, name, w, h, ax);
      if (p.muzzle > 0 && !cfg.flash) {
        const mx = cfg.mz ? -ax + w * cfg.mz[0] : ax + w * 0.46;
        const my = cfg.mz ? -h + h * cfg.mz[1] : -h * 0.55;
        const extra = dedicated ? 0 : (HERO_WEAPON_SHAPE[weapon] ? HERO_WEAPON_SHAPE[weapon].flash : 0);
        drawMuzzleFlash(mx + extra, my);
      }
      ctx.restore();
      return true;
    }
    ctx.translate(p.x - p.facing * hurtK * 6, p.y + bob);
    ctx.rotate(lean);
    ctx.scale(p.facing, 1);
    ctx.drawImage(img, -ax, -h, w, h);
    if (!dedicated && name !== 'hurt' && name !== 'roll') drawHeroWeaponOverlay(cfg, name, w, h, ax);
    if (p.muzzle > 0 && !cfg.flash) {
      // 射击帧按标定的枪口坐标补闪光；分武器整帧的枪口已在图里，不再叠加武器延伸偏移
      const mx = cfg.mz ? -ax + w * cfg.mz[0] : ax + w * 0.4;
      const my = cfg.mz ? -h + h * cfg.mz[1] : -h * (name === 'crouch' ? 0.46 : 0.56);
      const extra = dedicated ? 0 : (HERO_WEAPON_SHAPE[weapon] ? HERO_WEAPON_SHAPE[weapon].flash : 0);
      drawMuzzleFlash(mx + extra, my);
    }
    ctx.restore();
    return true;
  }

  function drawPlayer() {
    const p = player;
    const h = p.h;
    const flick = p.invuln > 0 && Math.floor(p.invuln * 18) % 2 === 0;
    const bitmapHero = heroArtOn && heroArt.ready;
    groundShadow(p.x, p.y + 2, p.stance === 'prone' ? 34 : (bitmapHero ? 30 : 20), 0.32);
    if (flick) ctx.globalAlpha = 0.45;

    // 位图主角接管全部姿态（站/跑/跳/蹲/卧/翻滚/受击）；缺图时仍走程序化分支
    if (heroArtOn && heroArt.ready && drawHeroSprite()) {
      ctx.globalAlpha = 1;
      return;
    }

    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.rollTime > 0) {
      const t = 1 - p.rollTime / PLAYER.rollTime;
      // 翻滚残影：身后两道逐渐变淡的弧
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = '#a9eee3';
      ctx.lineWidth = 6;
      for (let i = 1; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.arc(0, -38, 30 + i * 8, Math.PI * 0.6, Math.PI * 1.4);
        ctx.stroke();
      }
      ctx.restore();

      ctx.rotate(p.facing * t * Math.PI * 1.6);
      ctx.fillStyle = vgrad(-60, -6, '#f2f6ef', '#a9b6ae');
      rr(-28, -60, 56, 54, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,40,36,.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = alpha('#e8843c', 0.9);
      ctx.fillRect(-24, -56, 22, 7);
      // 蜷起的护甲与头盔
      ctx.fillStyle = '#d7dfd5';
      rr(-22, -46, 26, 18, 7);
      ctx.fill();
      ctx.fillStyle = '#26332d';
      ctx.beginPath();
      ctx.arc(-13, -38, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
      return;
    }

    if (p.stance === 'prone') {
      ctx.fillStyle = vgrad(-36, -6, '#f2f6ef', '#a9b6ae');
      rr(-44, -34, 80, 28, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,40,36,.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // 背包与腿
      ctx.fillStyle = '#7d8a80';
      rr(-38, -14, 62, 14, 6);
      ctx.fill();
      ctx.fillStyle = '#d7dfd5';
      ctx.beginPath();
      ctx.arc(p.facing > 0 ? 28 : -28, -30, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#26332d';
      ctx.fillRect(p.facing > 0 ? 24 : -32, -32, 8, 4);
      ctx.fillStyle = alpha('#a9eee3', 0.9);
      ctx.fillRect(p.facing > 0 ? 28 : -30, -31, 5, 2);
      ctx.fillStyle = '#e8843c';
      ctx.fillRect(p.facing > 0 ? -28 : 8, -36, 20, 6);
      drawGun(-6, -26);
    } else {
      const bodyTop = -h + 26;
      const bodyH = h - 26;

      // 后侧手臂：比躯干暗一档，先把纵深拉开
      ctx.fillStyle = '#6b766d';
      rr(p.facing > 0 ? -16 : 6, bodyTop + 8, 11, bodyH - 12, 5);
      ctx.fill();

      // 背包：轻便救援包，不挂满零件
      ctx.fillStyle = vgrad(bodyTop + 8, bodyTop + 38, '#7d8a80', '#525e56');
      rr(p.facing > 0 ? -22 : 11, bodyTop + 10, 12, 30, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(40,52,44,.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 双腿：白灰护胫 + 深色关节，前后各一档明暗，中间留缝
      ctx.fillStyle = '#7e8a80';
      rr(-11, -40, 8, 40, 4);
      ctx.fill();
      ctx.fillStyle = vgrad(-40, 0, '#e9eee7', '#b6c1b7');
      rr(2, -40, 8, 40, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(52,66,58,.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // 膝甲与靴子
      ctx.fillStyle = '#f2f6ef';
      rr(-13, -27, 10, 9, 3);
      ctx.fill();
      rr(3, -27, 10, 9, 3);
      ctx.fill();
      ctx.fillStyle = '#4a564e';
      rr(-13, -8, 11, 8, 3);
      ctx.fill();
      rr(3, -8, 11, 8, 3);
      ctx.fill();

      // 躯干：贴身躯干 + 白灰分段护甲
      ctx.fillStyle = vgrad(bodyTop, bodyTop + bodyH, '#4c5b53', '#36453d');
      rr(-13, bodyTop, 26, bodyH, 11);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,30,26,.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 胸甲：三块分段，上亮下暗，接缝读出层次
      ctx.fillStyle = vgrad(bodyTop + 3, bodyTop + 24, '#f4f8f2', '#ccd6cc');
      rr(-14, bodyTop + 3, 28, 21, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(52,66,58,.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = vgrad(bodyTop + 26, bodyTop + 42, '#e6ece4', '#b9c4ba');
      rr(-12, bodyTop + 26, 24, 16, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f4f8f2';
      rr(-10, bodyTop + 44, 20, 10, 4);
      ctx.fill();
      ctx.stroke();
      // 肩甲
      ctx.fillStyle = vgrad(bodyTop + 2, bodyTop + 16, '#f7faf5', '#c3cec4');
      ctx.beginPath();
      ctx.ellipse(p.facing > 0 ? 11 : -11, bodyTop + 8, 7, 5, -0.2 * p.facing, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(52,66,58,.4)';
      ctx.stroke();
      // 腰带
      ctx.fillStyle = '#55625a';
      rr(-14, -38, 28, 12, 4);
      ctx.fill();
      ctx.fillStyle = '#e8843c';
      ctx.fillRect(p.facing > 0 ? -3 : -7, -36, 8, 6);

      // 头盔：6.5–7 头身的小头，半脸过滤装置，露出眼部
      const hx = 0;
      const hy = bodyTop - 13;
      const hg = ctx.createRadialGradient(hx - 3, hy - 4, 2, hx, hy, 12);
      hg.addColorStop(0, '#f6faf5');
      hg.addColorStop(1, '#b9c5bb');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(hx, hy, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(40,54,46,.55)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // 护目镜：横贯的深色带 + 青色反光
      ctx.fillStyle = '#26332d';
      rr(-8, hy - 2, 16, 5, 2);
      ctx.fill();
      ctx.fillStyle = alpha('#a9eee3', 0.9);
      ctx.fillRect(p.facing > 0 ? 0 : -7, hy - 1, 7, 2.5);
      // 下半脸过滤罩 + 侧管
      ctx.fillStyle = '#d7dfd5';
      rr(-6, hy + 3, 12, 5, 2);
      ctx.fill();
      ctx.strokeStyle = '#9aa69b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.facing > 0 ? 5 : -5, hy + 6);
      ctx.quadraticCurveTo(p.facing > 0 ? 11 : -11, hy + 9, p.facing > 0 ? 9 : -9, hy + 14);
      ctx.stroke();
      // 通讯天线
      const ant = Math.sin(elapsed * 3) * 2;
      ctx.strokeStyle = '#9aa69b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(hx - p.facing * 7, hy - 8);
      ctx.lineTo(hx - p.facing * 12 + ant, hy - 19);
      ctx.stroke();
      ctx.fillStyle = '#57d0c3';
      ctx.beginPath();
      ctx.arc(hx - p.facing * 12 + ant, hy - 20, 2, 0, Math.PI * 2);
      ctx.fill();

      // 围巾：短款，最远只到腰际，边缘留磨损缺口
      const flap = Math.sin(elapsed * 8) * 2 + clamp(Math.abs(p.vx) / 260, 0, 1) * 4;
      ctx.fillStyle = '#e8843c';
      rr(-11, bodyTop + 1, 22, 6, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, bodyTop + 3);
      ctx.lineTo(-p.facing * 18, bodyTop + 10 + flap);
      ctx.lineTo(-p.facing * 14, bodyTop + 20 + flap * 0.5);
      ctx.lineTo(0, bodyTop + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = alpha('#b85f2a', 0.9);
      ctx.beginPath();
      ctx.moveTo(-p.facing * 3, bodyTop + 6);
      ctx.lineTo(-p.facing * 24, bodyTop + 15 + flap);
      ctx.lineTo(-p.facing * 18, bodyTop + 22 + flap * 0.5);
      ctx.lineTo(-p.facing * 2, bodyTop + 10);
      ctx.closePath();
      ctx.fill();

      // 胸口青绿过滤器：直径约为肩宽三分之一，持续微亮
      const fglow = 0.65 + Math.sin(elapsed * 4) * 0.25;
      const fy2 = bodyTop + 34;
      ctx.fillStyle = alpha('#57d0c3', 0.26 * fglow);
      ctx.beginPath();
      ctx.arc(0, fy2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = alpha('#4fd8c8', fglow);
      ctx.beginPath();
      ctx.arc(0, fy2, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e8fff9';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // 救援符号：断开的圆环 + 向上折线
      const sx2 = p.facing > 0 ? 7 : -7;
      ctx.strokeStyle = 'rgba(232,132,60,.9)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(sx2, bodyTop + 12, 3.4, 0.6, 5.0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx2 - 1.8, bodyTop + 13);
      ctx.lineTo(sx2, bodyTop + 10);
      ctx.lineTo(sx2 + 1.8, bodyTop + 13);
      ctx.stroke();
      drawGun(0, p.stance === 'crouch' ? bodyTop + 14 : bodyTop + 18);
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawGun(ox, oy) {
    const p = player;
    const lx = ox + p.facing * 8;
    const ly = oy;
    const target = aimTarget;
    let ang = p.facing > 0 ? 0 : Math.PI;
    if (target) ang = Math.atan2(target.y - (p.y + ly), target.x - (p.x + lx));
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    const gunLen = weapon === 'shotgun' ? 34 : weapon === 'rail' ? 52 : weapon === 'grenade' ? 30 : 42;
    ctx.fillStyle = weapon === 'shotgun' ? '#8a6f4a' : weapon === 'rail' ? '#4f7f9e' : weapon === 'grenade' ? '#6f6a3f' : '#46534d';
    rr(0, -5, gunLen, 10, 4);
    ctx.fill();
    // 枪身上沿受光，避免在白昼背景里变成一块白板
    ctx.fillStyle = 'rgba(226,238,230,.45)';
    ctx.fillRect(3, -4, gunLen - 6, 2);
    ctx.fillStyle = '#2b3a31';
    ctx.fillRect(4, 2, 12, 8);
    if (p.muzzle > 0) {
      drawMuzzleFlash(gunLen + 4, 0);
    }
    ctx.restore();
  }

  // ---------- HUD ----------
  // 暗角：压住屏幕四角，让主体更集中；低血量时更重。
  function drawVignette() {
    if (state === 'title') return;
    const th = currentTheme();
    const strength = (th.bright ? 0.26 : 0.5) + (player ? (1 - player.hp / Math.max(1, player.maxHp)) * 0.3 : 0);
    const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.86);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, th.bright ? 'rgba(20,58,50,' + strength.toFixed(2) + ')' : 'rgba(0,0,0,' + strength.toFixed(2) + ')');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  function drawHUD() {
    // 白昼关的亮背景会把浅色 HUD 吃掉，顶部压一层暗色渐变保证可读
    if (currentTheme().bright) {
      const scrim = ctx.createLinearGradient(0, 0, 0, 176);
      scrim.addColorStop(0, 'rgba(8,32,27,.6)');
      scrim.addColorStop(1, 'rgba(8,32,27,0)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W, 176);
    }
    // 生命
    ctx.textAlign = 'left';
    for (let i = 0; i < player.maxHp; i++) {
      ctx.fillStyle = i < player.hp ? '#e8843c' : '#3a443d';
      rr(26 + i * 40, 24, 32, 12, 3);
      ctx.fill();
    }
    // v0.38：武器图标（按武器形状 + 主题色区分）
    const wColor = weapon === 'shotgun' ? '#ffd9a0' : weapon === 'rail' ? '#9ad8ff'
      : weapon === 'grenade' ? '#ffb066' : '#d8fff7';
    drawWeaponIcon(weapon, 40, 56, 22, wColor);
    ctx.fillStyle = '#cfd8ce';
    ctx.font = '600 14px "PingFang SC", sans-serif';
    ctx.fillText(weaponName(weapon) + ' · ' + ammoText(weapon) + mkTag(weapon), 62, 62);

    if (isHardcore()) {
      ctx.fillStyle = lives > 1 ? '#ff9a6a' : '#ff5f4a';
      ctx.font = '600 13px "PingFang SC", sans-serif';
      ctx.fillText('硬核 · 命 ' + lives + ' / ' + HARDCORE_LIVES, 26 + player.maxHp * 40 + 6, 35);
    }

    const stanceName = player.stance === 'stand' ? '站' : player.stance === 'crouch' ? '蹲' : '卧';
    ctx.fillStyle = '#9faa9f';
    ctx.fillText('姿态：' + stanceName + (player.rollTime > 0 ? ' · 翻滚' : ''), 26, 86);

    // 已装配改件与遗物
    ctx.font = '600 12px "PingFang SC", sans-serif';
    if (build.mods.length) {
      const names = build.mods.map(id => (modById(id) || { name: id }).name);
      ctx.fillStyle = '#b7e34a';
      ctx.fillText('改件：' + names.join(' · '), 26, 108);
    } else {
      ctx.fillStyle = 'rgba(159,170,159,.55)';
      ctx.fillText('改件：0 / ' + MOD_SLOTS, 26, 108);
    }
    if (build.relic) {
      const rel = relicById(build.relic);
      drawRelicIcon(build.relic, 36, 122, 15, '#57d0c3');
      ctx.fillStyle = '#57d0c3';
      ctx.fillText('遗物：' + (rel ? rel.name + ' · ' + rel.hud : build.relic), 50, 126);
    }
    if (player.shield > 0) {
      ctx.fillStyle = '#7dd3ff';
      ctx.fillText('护盾涂层 ×' + player.shield + ' · 抵挡下一次伤害', 26, build.relic ? 146 : 126);
    }

    // 武器槽：已解锁的武器按 K 循环，当前武器高亮。
    const slots = WEAPON_ORDER.filter(w => build.ownedWeapons.includes(w));
    ctx.font = '600 12px "PingFang SC", sans-serif';
    ctx.fillStyle = 'rgba(159,170,159,.7)';
    ctx.fillText('K', 26, 148);
    slots.forEach((w, i) => {
      const x = 46 + i * 118;
      const active = w === weapon;
      ctx.fillStyle = active ? '#ffe0a8' : 'rgba(159,170,159,.55)';
      ctx.fillText(weaponName(w) + (active ? ' ◀' : ''), x, 148);
    });

    // 战术支援（v0.39）：F / 触屏「援」部署救援信标（暗底保证白昼关可读）
    const supState = beacon ? '运行中 ' + Math.ceil(beacon.t) + 's'
      : player.supportCd > 0 ? '冷却 ' + Math.ceil(player.supportCd) + 's' : '就绪';
    ctx.fillStyle = 'rgba(8,20,16,.5)';
    rr(20, 157, 248, 20, 6);
    ctx.fill();
    ctx.font = '600 12px "PingFang SC", sans-serif';
    ctx.fillStyle = player.supportCd > 0 && !beacon ? 'rgba(185,196,185,.75)' : '#9affc4';
    ctx.fillText((IS_TOUCH ? '援' : keyDisplay(keyFor('support'))) + ' 支援：救援信标 · ' + supState, 26, 171);

    // 任务提示
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(233,229,217,.55)';
    ctx.font = '600 15px "PingFang SC", sans-serif';
    const lv = currentLevel();
    ctx.fillText(lv.name + ' · ' + (bossArena.active && !bossArena.cleared ? '击败' + lv.bossName : lv.hint), W / 2, 34);

    // Boss 血条
    if (bossArena.active && !bossArena.cleared && boss && !boss.dead) {
      const bw = 520;
      const bx = W / 2 - bw / 2;
      const by = 64;
      ctx.textAlign = 'center';
      ctx.fillStyle = boss.phase === 2 ? '#a9eee3' : '#ffc8b8';
      ctx.font = '600 13px "PingFang SC", sans-serif';
      ctx.fillText(currentLevel().bossName + ' · 阶段 ' + boss.phase, W / 2, by - 5);
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      rr(bx, by, bw, 12, 6);
      ctx.fill();
      ctx.fillStyle = boss.phase === 2 ? '#57d0c3' : '#d96a5f';
      rr(bx + 2, by + 2, (bw - 4) * clamp(boss.hp / boss.maxHp, 0, 1), 8, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.fillRect(bx + bw / 2 - 1, by - 2, 2, 16);
    }

    // 自动索敌模式开关
    ctx.textAlign = 'right';
    const modeLabel = aimMode === 'assist' ? '索敌：辅助 · 手动' : aimMode === 'full' ? '索敌：全自动' : '索敌：关闭';
    const modeColor = aimMode === 'assist' ? '#57d0c3' : aimMode === 'full' ? '#e8843c' : '#7f93a8';
    ctx.fillStyle = aimMode === 'off' ? 'rgba(255,255,255,.05)' : 'rgba(87,208,195,.12)';
    rr(W - 266, 20, 240, 34, 8);
    ctx.fill();
    ctx.strokeStyle = modeColor;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = modeColor;
    ctx.font = '600 13px "PingFang SC", sans-serif';
    ctx.fillText(modeLabel + '（V）', W - 36, 42);

    // 提示条
    if (toastT > 0) {
      ctx.globalAlpha = Math.min(1, toastT * 2);
      ctx.fillStyle = 'rgba(15,22,18,.9)';
      rr(W / 2 - 210, 96, 420, 40, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,132,60,.5)';
      ctx.stroke();
      ctx.fillStyle = '#ffddc0';
      ctx.textAlign = 'center';
      ctx.font = '600 15px "PingFang SC", sans-serif';
      ctx.fillText(toastText, W / 2, 122);
      ctx.globalAlpha = 1;
    }

    // 操作提示
    if (elapsed < 9) {
      ctx.globalAlpha = Math.min(1, (9 - elapsed) / 2);
      ctx.fillStyle = 'rgba(233,229,217,.55)';
      ctx.textAlign = 'center';
      ctx.font = '13px "PingFang SC", sans-serif';
      const hint = IS_TOUCH
        ? '左摇杆移动 · 右下跳跃/翻滚/蹲伏/切枪 · 手动射击'
        : 'A/D 移动 · Space 跳 · Shift 翻滚 · S 蹲/卧 · J 射击 · K 切枪 · V 索敌';
      ctx.fillText(hint, W / 2, H - 26);
      ctx.globalAlpha = 1;
    }

    // 调试
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(159,170,159,.55)';
    ctx.font = '11px ui-monospace, monospace';
    const bossDebug = boss && !boss.dead
      ? '  boss:' + Math.ceil(boss.hp) + '/' + boss.maxHp + '  P' + boss.phase + '  ' + (boss.attack || '-') + ':' + boss.action + '  H' + hazards.length + (boss.vulnerable > 0 ? '  过热' : '')
      : '';
    ctx.fillText('x:' + Math.round(player.x) + '  stance:' + player.stance + '  fps:' + Math.round(fps) + bossDebug, 26, H - 22);

    if (IS_TOUCH) drawTouch();

    // 受击闪白（可在设置里关掉）
    if (screenFlash > 0) {
      ctx.fillStyle = 'rgba(255,110,80,' + Math.min(0.45, screenFlash * 2) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawTouch() {
    // 摇杆
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = '#8fb3a0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(joy.baseX, joy.baseY, joy.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(143,179,160,.16)';
    ctx.fill();
    ctx.fillStyle = '#cfe7df';
    ctx.beginPath();
    ctx.arc(joy.baseX + joy.dx * (joy.r - joy.knobR), joy.baseY, joy.knobR, 0, Math.PI * 2);
    ctx.fill();

    for (const b of touchButtons) {
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = b.id === 'jump' ? 'rgba(232,132,60,.18)' : 'rgba(87,208,195,.12)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = b.id === 'jump' ? 'rgba(232,132,60,.7)' : 'rgba(87,208,195,.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#e6efe6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 ' + Math.round(b.r * 0.62) + 'px "PingFang SC", sans-serif';
      ctx.fillText(b.label, b.x, b.y);
    }
    ctx.globalAlpha = 1;
    ctx.textBaseline = 'alphabetic';
  }

  const REWARD_CARD = { w: 300, h: 300, gap: 32, y: 220 };

  function rewardCardRect(i) {
    const total = REWARD_CARD.w * 3 + REWARD_CARD.gap * 2;
    const startX = W / 2 - total / 2;
    return {
      x: startX + i * (REWARD_CARD.w + REWARD_CARD.gap),
      y: REWARD_CARD.y, w: REWARD_CARD.w, h: REWARD_CARD.h,
    };
  }

  // 遗物条：首次开卡显示附带遗物；已有遗物时显示两张候选，按 4 / 5 或点击对应半边替换。
  function relicStripRect() {
    return { x: W / 2 - 320, y: 552, w: 640, h: 96 };
  }

  function relicChipRect(index) {
    const strip = relicStripRect();
    const gap = 10;
    const w = (strip.w - 20 - gap) / 2;
    return { x: strip.x + 10 + index * (w + gap), y: strip.y + 28, w, h: strip.h - 36 };
  }

  function wrapText(text, x, y, maxW, lh) {
    ctx.textAlign = 'left';
    let line = '';
    let cy = y;
    for (const ch of text) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, cy);
        line = ch;
        cy += lh;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, cy);
  }

  // ---------- 程序化 UI 图标与枪口闪光（v0.38） ----------
  // 武器 / 改件家族 / 遗物图标全部用 Canvas 现画，不额外引入素材；缺图回退时同样生效。
  function drawWeaponIcon(w, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.6, s * 0.12);
    ctx.lineCap = 'round';
    if (w === 'shotgun') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, -s * 0.1); ctx.lineTo(s * 0.46, -s * 0.1);
      ctx.moveTo(-s * 0.5, s * 0.08); ctx.lineTo(s * 0.46, s * 0.08);
      ctx.moveTo(-s * 0.12, s * 0.08); ctx.lineTo(-s * 0.26, s * 0.36);
      ctx.stroke();
    } else if (w === 'rail') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, 0); ctx.lineTo(s * 0.5, 0);
      ctx.moveTo(-s * 0.22, -s * 0.16); ctx.lineTo(-s * 0.22, s * 0.16);
      ctx.moveTo(s * 0.1, -s * 0.16); ctx.lineTo(s * 0.1, s * 0.16);
      ctx.moveTo(s * 0.3, -s * 0.22); ctx.lineTo(s * 0.48, 0); ctx.lineTo(s * 0.3, s * 0.22);
      ctx.stroke();
    } else if (w === 'grenade') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, 0); ctx.lineTo(s * 0.08, 0);
      ctx.moveTo(-s * 0.16, 0); ctx.lineTo(-s * 0.3, s * 0.3);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(s * 0.22, 0, s * 0.2, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, 0); ctx.lineTo(s * 0.44, 0);
      ctx.moveTo(-s * 0.04, 0); ctx.lineTo(-s * 0.22, s * 0.34);
      ctx.moveTo(s * 0.16, 0); ctx.lineTo(s * 0.24, s * 0.2);
      ctx.moveTo(s * 0.36, -s * 0.1); ctx.lineTo(s * 0.36, s * 0.08);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawModIcon(family, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.6, s * 0.11);
    ctx.lineCap = 'round';
    const r = s * 0.42;
    if (family === 'recycleMag') {
      ctx.beginPath(); ctx.arc(0, 0, r, 0.4, Math.PI * 1.5); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.86, r * 0.52); ctx.lineTo(r * 0.95, r * 0.1); ctx.lineTo(r * 0.48, r * 0.25);
      ctx.closePath(); ctx.fill();
    } else if (family === 'rollSurplus') {
      ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, -r * 0.1); ctx.lineTo(-r * 0.95, r * 0.28); ctx.lineTo(-r * 0.55, r * 0.95);
      ctx.closePath(); ctx.fill();
    } else if (family === 'dangerInstinct') {
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.86, -r * 0.6); ctx.lineTo(r * 0.72, r * 0.32);
      ctx.lineTo(0, r); ctx.lineTo(-r * 0.72, r * 0.32); ctx.lineTo(-r * 0.86, -r * 0.6);
      ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -r * 0.36); ctx.lineTo(0, r * 0.4); ctx.stroke();
    } else if (family === 'quickDraw') {
      ctx.beginPath();
      ctx.moveTo(r * 0.25, -r); ctx.lineTo(-r * 0.5, r * 0.08); ctx.lineTo(0, r * 0.08);
      ctx.lineTo(-r * 0.25, r); ctx.lineTo(r * 0.5, -r * 0.12); ctx.lineTo(0, -r * 0.12);
      ctx.closePath(); ctx.fill();
    } else if (family === 'weakOverload') {
      ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r, 0); ctx.lineTo(-r * 0.36, 0);
      ctx.moveTo(r, 0); ctx.lineTo(r * 0.36, 0);
      ctx.moveTo(0, -r); ctx.lineTo(0, -r * 0.36);
      ctx.moveTo(0, r); ctx.lineTo(0, r * 0.36);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, 0); ctx.lineTo(r * 0.44, 0);
      ctx.moveTo(0, -r * 0.44); ctx.lineTo(0, r * 0.44);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRelicIcon(id, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.8, s * 0.1);
    ctx.lineCap = 'round';
    const r = s * 0.42;
    if (id === 'symbioticFilter') {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2); ctx.fill();
    } else if (id === 'echoMag') {
      ctx.strokeRect(-r * 0.55, -r * 0.9, r * 1.1, r * 1.8);
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.25); ctx.lineTo(r * 0.55, -r * 0.25);
      ctx.moveTo(0, r * 0.1); ctx.lineTo(0, r * 0.55);
      ctx.stroke();
    } else if (id === 'unsentLetter') {
      ctx.strokeRect(-r * 0.95, -r * 0.66, r * 1.9, r * 1.32);
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, -r * 0.66); ctx.lineTo(0, r * 0.12); ctx.lineTo(r * 0.95, -r * 0.66);
      ctx.stroke();
    } else {
      ctx.strokeRect(-r * 0.95, -r * 0.7, r * 1.9, r * 1.4);
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.18); ctx.lineTo(r * 0.5, -r * 0.18);
      ctx.moveTo(-r * 0.5, r * 0.24); ctx.lineTo(r * 0.14, r * 0.24);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 按当前武器画不同形状的枪口闪光（局部坐标朝右，调用方负责 translate / rotate）
  function drawMuzzleFlash(mx, my) {
    const w = weapon || 'rifle';
    ctx.save();
    ctx.translate(mx, my);
    if (w === 'rail') {
      ctx.strokeStyle = '#9ad8ff';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(34, 0); ctx.stroke();
      ctx.strokeStyle = '#e8f8ff';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, 0); ctx.stroke();
      ctx.fillStyle = '#e8f8ff';
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    } else if (w === 'shotgun') {
      ctx.fillStyle = '#ffe0a8';
      for (const a of [-0.36, 0, 0.36]) {
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 12 + 4, Math.sin(a) * 12, 10, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff6dc';
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    } else if (w === 'grenade') {
      ctx.fillStyle = 'rgba(255,176,102,.85)';
      ctx.beginPath(); ctx.arc(6, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe0a8';
      ctx.beginPath(); ctx.arc(2, 0, 5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#b8f5ea';
      ctx.beginPath();
      ctx.moveTo(18, 0); ctx.lineTo(2, -4); ctx.lineTo(0, -7); ctx.lineTo(-3, 0);
      ctx.lineTo(0, 7); ctx.lineTo(2, 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff6dc';
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawRewardPanel() {
    ctx.fillStyle = 'rgba(6,10,8,.86)';
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e9e5d9';
    ctx.font = '700 32px "PingFang SC", sans-serif';
    ctx.fillText(rewardPanel.event ? '公司军需箱 · 改件三选一' : '改件三选一', W / 2, 138);
    ctx.fillStyle = '#9faa9f';
    ctx.font = '14px "PingFang SC", sans-serif';
    ctx.fillText(rewardPanel.event ? '按 1 / 2 / 3 选取 · Esc 暂离（军需箱留在原地）' : '按 1 / 2 / 3 选取 · Esc 暂离（容器留在原地）', W / 2, 172);

    rewardPanel.cards.forEach((c, i) => {
      const r = rewardCardRect(i);
      const accent = c.duplicate || c.slotsFull ? '#d9b25a' : '#57d0c3';
      ctx.fillStyle = 'rgba(22,32,26,.96)';
      rr(r.x, r.y, r.w, r.h, 14);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#e9e5d9';
      ctx.font = '700 20px "PingFang SC", sans-serif';
      ctx.fillText(c.name, r.x + 24, r.y + 46);

      for (let k = 0; k < c.tier; k += 1) {
        ctx.fillStyle = '#57d0c3';
        ctx.fillRect(r.x + 24 + k * 14, r.y + 60, 8, 4);
      }

      // v0.38：改件家族图标（右侧徽章），效果正文让出 70 px
      const iconX = r.x + r.w - 48;
      const iconY = r.y + 118;
      ctx.fillStyle = 'rgba(87,208,195,.1)';
      ctx.beginPath();
      ctx.arc(iconX, iconY, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      drawModIcon(c.family, iconX, iconY, 30, accent);

      ctx.fillStyle = '#cfd8ce';
      ctx.font = '14px "PingFang SC", sans-serif';
      wrapText(c.effect, r.x + 24, r.y + 104, r.w - 104, 22);

      if (c.cost) {
        ctx.fillStyle = '#ff9a6a';
        ctx.font = '600 13px "PingFang SC", sans-serif';
        ctx.fillText('代价：' + c.cost, r.x + 24, r.y + r.h - 82);
      }

      ctx.fillStyle = c.duplicate ? '#d9b25a' : c.slotsFull ? '#ff9a6a' : '#7dffb0';
      ctx.font = '600 13px "PingFang SC", sans-serif';
      ctx.fillText(
        c.duplicate ? '已有 → 转化为回收 +1' : c.slotsFull ? '槽位已满 → 回收 +1' : '新改件 · 占用 1 槽',
        r.x + 24, r.y + r.h - 52,
      );

      ctx.fillStyle = '#9faa9f';
      ctx.fillText('按 ' + (i + 1) + ' 选取', r.x + 24, r.y + r.h - 24);

      ctx.fillStyle = 'rgba(87,208,195,.14)';
      rr(r.x + r.w - 62, r.y + 20, 38, 26, 6);
      ctx.fill();
      ctx.fillStyle = '#57d0c3';
      ctx.textAlign = 'center';
      ctx.font = '700 15px "PingFang SC", sans-serif';
      ctx.fillText(String(i + 1), r.x + r.w - 43, r.y + 38);
    });

    // 遗物条：首次开卡随改件附赠；已有遗物时给两张候选，按 4 / 5 或点击替换（只取改件则保留原遗物）
    const strip = relicStripRect();
    const relicY = strip.y;
    ctx.textAlign = 'center';
    if (rewardPanel.relic) {
      const relic = rewardPanel.relic;
      const alt = rewardPanel.relicAlt;
      const taken = rewardPanel.relicTaken;
      const canReplace = !!build.relic && !taken;
      const autoFirst = !build.relic && !taken;
      const takenRelic = relicById(rewardPanel.relicTakenId) || relic;
      ctx.fillStyle = taken ? 'rgba(18,28,24,.92)' : 'rgba(24,36,32,.96)';
      rr(strip.x, strip.y, strip.w, strip.h, 12);
      ctx.fill();
      ctx.strokeStyle = taken ? 'rgba(87,208,195,.4)' : '#57d0c3';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (taken) {
        ctx.fillStyle = '#a9eee3';
        ctx.font = '600 16px "PingFang SC", sans-serif';
        ctx.fillText('已装备遗物：' + takenRelic.name + ' · ' + takenRelic.effect, W / 2, relicY + 28);
        ctx.fillStyle = '#ff9a6a';
        ctx.font = '600 14px "PingFang SC", sans-serif';
        ctx.fillText('代价：' + takenRelic.cost, W / 2, relicY + 54);
        ctx.fillStyle = '#9faa9f';
        ctx.font = '600 12px "PingFang SC", sans-serif';
        ctx.fillText('按 1 / 2 / 3 选取改件完成本次开卡', W / 2, relicY + 78);
      } else if (autoFirst) {
        ctx.fillStyle = '#a9eee3';
        ctx.font = '600 16px "PingFang SC", sans-serif';
        ctx.fillText('附带遗物：' + relic.name + ' · ' + relic.effect, W / 2, relicY + 28);
        ctx.fillStyle = '#ff9a6a';
        ctx.font = '600 14px "PingFang SC", sans-serif';
        ctx.fillText('代价：' + relic.cost + '（选取任意改件后同时生效）', W / 2, relicY + 54);
        ctx.fillStyle = '#9faa9f';
        ctx.font = '600 12px "PingFang SC", sans-serif';
        ctx.fillText('也可按 4 先单独装备遗物', W / 2, relicY + 78);
      } else if (canReplace) {
        const cur = relicById(build.relic);
        ctx.fillStyle = '#a9eee3';
        ctx.font = '600 13px "PingFang SC", sans-serif';
        ctx.fillText('可替换遗物 · 二选一（只选改件则保留当前「' + (cur ? cur.name : '无') + '」）', W / 2, relicY + 20);
        const opts = alt ? [relic, alt] : [relic];
        opts.forEach((opt, i) => {
          const r = alt ? relicChipRect(i) : { x: strip.x + 10, y: strip.y + 28, w: strip.w - 20, h: strip.h - 36 };
          ctx.fillStyle = 'rgba(16,26,22,.9)';
          rr(r.x, r.y, r.w, r.h, 8);
          ctx.fill();
          ctx.strokeStyle = 'rgba(87,208,195,.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
          drawRelicIcon(opt.id, r.x + 24, r.y + 22, 18, '#57d0c3');
          ctx.fillStyle = '#a9eee3';
          ctx.font = '700 14px "PingFang SC", sans-serif';
          ctx.fillText((i === 0 ? '4' : '5') + ' · ' + opt.name, r.x + r.w / 2 + 10, r.y + 19);
          ctx.fillStyle = '#cfd8ce';
          ctx.font = '600 11px "PingFang SC", sans-serif';
          ctx.fillText(opt.short || opt.effect, r.x + r.w / 2, r.y + 38);
          ctx.fillStyle = '#ff9a6a';
          ctx.font = '600 11px "PingFang SC", sans-serif';
          ctx.fillText('代价：' + opt.cost, r.x + r.w / 2, r.y + 56);
        });
      } else {
        ctx.fillStyle = '#9faa9f';
        ctx.font = '600 14px "PingFang SC", sans-serif';
        const cur = relicById(build.relic);
        ctx.fillText('遗物槽已占用：' + (cur ? cur.name : build.relic || '无'), W / 2, relicY + 36);
      }
    } else {
      ctx.fillStyle = '#9faa9f';
      ctx.font = '600 14px "PingFang SC", sans-serif';
      const cur = relicById(build.relic);
      ctx.fillText('遗物槽已占用：' + (cur ? cur.name : build.relic || '无'), W / 2, relicY + 36);
    }

    ctx.textAlign = 'center';
    ctx.font = '600 13px "PingFang SC", sans-serif';
    if (rewardPanel.canReroll && !rewardPanel.rerollUsed) {
      ctx.fillStyle = '#ffe0a8';
      ctx.fillText('回收格已满 · 按 T 重掷一次（清空回收格）', W / 2, 668);
    } else {
      ctx.fillStyle = 'rgba(159,170,159,.7)';
      ctx.fillText('回收格 ' + build.recycle + ' / ' + RECYCLE_FULL + ' · 重复改件会转化为回收', W / 2, 668);
    }
  }

  // 开场的无线电简报：右下角浮层，避开出生点，读不读都不影响操作。
  function drawBriefing() {
    const s = STORY[briefingIndex] || STORY[0];
    const alpha = clamp(briefingT / 0.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    const boxX = W - 624;
    const boxY = H - 232;
    const boxW = 560;
    const boxH = 176;
    ctx.fillStyle = 'rgba(8,16,13,.86)';
    rr(boxX, boxY, boxW, boxH, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(87,208,195,.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // 说话人头像：有加载到的头像就画图，缺图 / 无 DOM 时退回程序化剪影
    const ax = boxX + 18;
    const ay = boxY + 54;
    const as = 96;
    ctx.save();
    rr(ax, ay, as, as, 8);
    ctx.clip();
    ctx.fillStyle = '#14241f';
    ctx.fillRect(ax, ay, as, as);
    const portrait = portraitArt[s.portrait];
    if (portrait) {
      drawCoverImage(portrait, ax, ay, as, as);
    } else {
      ctx.fillStyle = 'rgba(87,208,195,.5)';
      ctx.beginPath();
      ctx.arc(ax + as / 2, ay + as * 0.42, as * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ax + as / 2, ay + as * 1.02, as * 0.42, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(87,208,195,.55)';
    ctx.lineWidth = 1.5;
    rr(ax, ay, as, as, 8);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#57d0c3';
    ctx.font = '600 12px "PingFang SC", sans-serif';
    ctx.fillText('无线电 · ' + (s.speaker || '简报'), boxX + 22, boxY + 26);
    const tx = boxX + 132;
    ctx.fillStyle = '#e9e5d9';
    ctx.font = '700 18px "PingFang SC", sans-serif';
    ctx.fillText(s.title, tx, boxY + 52);
    ctx.fillStyle = '#cfd8ce';
    ctx.font = '14px "PingFang SC", sans-serif';
    s.lines.forEach((line, i) => {
      ctx.fillText(line, tx, boxY + 86 + i * 24);
    });
    ctx.restore();
  }

  // 标题页背景：呼吸光斑、扫描线与上飘的信号尘，让静态排版看起来是“活的”。
  function drawTitleBackdrop() {
    const th = currentTheme();
    const keyArt = storyArt.entry;
    const art = keyArt || sceneArt['level-1'];
    if (keyArt) {
      // 标题主视觉：进入禁区的剧情插画，缺图时退回第一关位图背景
      drawCoverImage(keyArt, 0, 0, W, H);
    } else if (art) {
      const dh = H * 1.08;
      const dw = dh * (art.width / art.height);
      ctx.drawImage(art, (W - dw) * 0.5, -H * 0.04, dw, dh);
    }
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, art ? (keyArt ? 'rgba(6,14,11,.66)' : 'rgba(6,14,11,.55)') : 'rgba(6,14,11,.92)');
    g.addColorStop(0.6, art ? (keyArt ? 'rgba(8,16,13,.62)' : 'rgba(8,16,13,.7)') : 'rgba(8,16,13,.86)');
    g.addColorStop(1, art ? (keyArt ? 'rgba(4,9,7,.88)' : 'rgba(4,9,7,.88)') : 'rgba(4,9,7,.96)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const pulse = 0.5 + Math.sin(elapsed * 0.9) * 0.5;
    const rg = ctx.createRadialGradient(W / 2, 210, 20, W / 2, 210, 420);
    rg.addColorStop(0, 'rgba(87,208,195,' + (0.05 + pulse * 0.05).toFixed(3) + ')');
    rg.addColorStop(1, 'rgba(87,208,195,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    // 横向扫描线
    ctx.save();
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = th.edge;
    for (let y = (elapsed * 24) % 8; y < H; y += 8) ctx.fillRect(0, y, W, 1);
    ctx.restore();

    // 从下往上飘的信号尘
    ctx.save();
    for (let i = 0; i < 26; i += 1) {
      const hx = hash01(i * 5.3);
      const hs = hash01(i * 2.9 + 7);
      const px = hx * W;
      const py = H - ((elapsed * (18 + hs * 26) + hs * H) % (H + 80));
      ctx.globalAlpha = 0.1 + hs * 0.16;
      ctx.fillStyle = i % 5 === 0 ? '#e8843c' : '#57d0c3';
      ctx.beginPath();
      ctx.arc(px, py, 1 + hs * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 底部地平线光带
    const lg = ctx.createLinearGradient(0, H - 220, 0, H);
    lg.addColorStop(0, 'rgba(87,208,195,0)');
    lg.addColorStop(1, 'rgba(87,208,195,.1)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, H - 220, W, 220);
  }

  function drawBossRewardPanel() {
    ctx.fillStyle = 'rgba(6,10,8,.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e9e5d9';
    ctx.font = '700 34px "PingFang SC", sans-serif';
    ctx.fillText('击破奖励 · 三选一', W / 2, 128);
    ctx.fillStyle = '#9faa9f';
    ctx.font = '14px "PingFang SC", sans-serif';
    ctx.fillText('按 1 / 2 / 3，或 ← → 选择 · Enter 确认 · 也可直接点击卡片', W / 2, 164);
    ctx.fillStyle = '#ffb066';
    ctx.font = '600 15px "PingFang SC", sans-serif';
    ctx.fillText(currentLevel().bossName + ' 已沉默', W / 2, 198);
    const colors = ['#57d0c3', '#ffb066', '#a9eee3'];
    for (let i = 0; i < bossReward.length; i += 1) {
      const r = bossRewardCardRect(i);
      const opt = bossReward[i];
      const on = i === bossRewardIndex;
      ctx.fillStyle = on ? 'rgba(28,44,38,.96)' : 'rgba(16,24,21,.92)';
      rr(r.x, r.y, r.w, r.h, 14);
      ctx.fill();
      ctx.strokeStyle = on ? colors[i % colors.length] : 'rgba(159,170,159,.32)';
      ctx.lineWidth = on ? 2.5 : 1.4;
      ctx.stroke();
      ctx.fillStyle = colors[i % colors.length];
      ctx.font = '700 13px "PingFang SC", sans-serif';
      ctx.fillText('选项 ' + (i + 1), r.x + r.w / 2, r.y + 34);
      ctx.fillStyle = '#f2efe4';
      ctx.font = '700 22px "PingFang SC", sans-serif';
      ctx.fillText(opt.label, r.x + r.w / 2, r.y + 96);
      ctx.fillStyle = on ? '#ffe0a8' : '#9faa9f';
      ctx.font = '600 15px "PingFang SC", sans-serif';
      const desc = opt.desc || '';
      if (desc.length > 14) {
        ctx.fillText(desc.slice(0, 14), r.x + r.w / 2, r.y + 140);
        ctx.fillText(desc.slice(14), r.x + r.w / 2, r.y + 166);
      } else {
        ctx.fillText(desc, r.x + r.w / 2, r.y + 148);
      }
    }
  }

  function drawOverlay() {
    if (state === 'play' && bossReward) {
      drawBossRewardPanel();
      return;
    }
    if (state === 'archive') {
      ctx.fillStyle = '#07100d';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e9e5d9';
      ctx.font = '700 36px "PingFang SC", sans-serif';
      ctx.fillText('回声档案', W / 2, 92);
      ctx.fillStyle = '#57d0c3';
      ctx.font = '600 15px "PingFang SC", sans-serif';
      ctx.fillText('已收录 ' + save.logs.length + ' / ' + ARCHIVE_LOGS.length + ' · 每关检查点附近各藏着一份旧世界记录', W / 2, 124);
      ARCHIVE_LOGS.forEach((l, i) => {
        const y = 168 + i * 82;
        const got = save.logs.indexOf(l.id) >= 0;
        ctx.fillStyle = got ? 'rgba(22,34,29,.94)' : 'rgba(13,19,17,.86)';
        rr(W / 2 - 430, y, 860, 68, 10);
        ctx.fill();
        ctx.strokeStyle = got ? 'rgba(232,132,60,.72)' : 'rgba(120,140,130,.28)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.textAlign = 'left';
        if (got) {
          ctx.fillStyle = '#ffb066';
          ctx.font = '700 16px "PingFang SC", sans-serif';
          ctx.fillText((i + 1) + ' · ' + l.title, W / 2 - 410, y + 27);
          ctx.fillStyle = '#cfd8ce';
          ctx.font = '14px "PingFang SC", sans-serif';
          ctx.fillText(l.text, W / 2 - 410, y + 52);
        } else {
          ctx.fillStyle = '#7f8c85';
          ctx.font = '600 15px "PingFang SC", sans-serif';
          ctx.fillText((i + 1) + ' · 未发现（第 ' + (l.level + 1) + ' 关 · 检查点附近）', W / 2 - 410, y + 40);
        }
      });
      ctx.textAlign = 'center';
      ctx.fillStyle = '#9faa9f';
      ctx.font = '600 14px "PingFang SC", sans-serif';
      ctx.fillText('按 Esc / T / Enter 返回标题', W / 2, H - 36);
      return;
    }
    if (state === 'play' && briefingT > 0) {
      drawBriefing();
      return;
    }

    if (state === 'reward' && rewardPanel) {
      drawRewardPanel();
      return;
    }

    if (state === 'title') {
      drawTitleBackdrop();
      drawAssetProgress();
      // 右上角：回声档案入口（按 T 或点击查看）
      const ar = archiveLinkRect();
      ctx.fillStyle = 'rgba(14,22,18,.75)';
      rr(ar.x, ar.y, ar.w, ar.h, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,132,60,.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffcf9a';
      ctx.font = '600 13px "PingFang SC", sans-serif';
      ctx.fillText('回声档案 ' + save.logs.length + ' / ' + ARCHIVE_LOGS.length + ' · T', ar.x + ar.w / 2, ar.y + 23);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e9e5d9';
      ctx.font = '700 54px "PingFang SC", sans-serif';
      ctx.fillText('深绿回声', W / 2, 196);
      // 标题下的呼吸下划线
      const lineW = 220 + Math.sin(elapsed * 1.4) * 18;
      const lineGrad = ctx.createLinearGradient(W / 2 - lineW / 2, 0, W / 2 + lineW / 2, 0);
      lineGrad.addColorStop(0, 'rgba(87,208,195,0)');
      lineGrad.addColorStop(0.5, 'rgba(169,238,227,.7)');
      lineGrad.addColorStop(1, 'rgba(87,208,195,0)');
      ctx.fillStyle = lineGrad;
      ctx.fillRect(W / 2 - lineW / 2, 208, lineW, 2);
      ctx.fillStyle = '#e8843c';
      ctx.font = '600 18px "PingFang SC", sans-serif';
      ctx.fillText('灰盒可玩原型 ' + GAME_VERSION, W / 2, 238);
      ctx.fillStyle = '#9faa9f';
      ctx.font = '15px "PingFang SC", sans-serif';
      ctx.fillText('三年前，一支救援队在禁区失联；白塔封锁了整片区域。', W / 2, 288);
      ctx.fillText('你带着回声接收器进去，六关之后才能关掉那段循环。', W / 2, 314);
      if (hasSaveRecord() || achievementCount() > 0) {
        ctx.fillStyle = '#a9eee3';
        ctx.font = '600 14px "PingFang SC", sans-serif';
        ctx.fillText(saveSummary(), W / 2, 344);
        ctx.fillStyle = '#b7e34a';
        ctx.font = '600 13px "PingFang SC", sans-serif';
        ctx.fillText('成就 ' + achievementCount() + ' / ' + ACHIEVEMENTS.length
          + (save.run ? '　·　可用 C 从上次检查点续关' : ''), W / 2, 366);
      }
      ctx.fillStyle = '#cfd8ce';
      ctx.font = '14px "PingFang SC", sans-serif';
      ctx.fillText('键盘：' + keyDisplay(keyFor('left')) + '/' + keyDisplay(keyFor('right')) + ' 移动　'
        + keyDisplay(keyFor('jump')) + ' 跳　' + keyDisplay(keyFor('roll')) + ' 翻滚　'
        + keyDisplay(keyFor('stance')) + ' 蹲/卧　' + keyDisplay(keyFor('fire')) + ' 射击　'
        + keyDisplay(keyFor('switch')) + ' 切枪', W / 2, 390);
      ctx.fillText('交互 ' + keyDisplay(keyFor('interact')) + '　信标 ' + keyDisplay(keyFor('support'))
        + '　M 静音　俯视关 W/A/S/D 或方向键；触屏左摇杆 + 右下按钮', W / 2, 414);

      // 关卡选择
      ctx.fillStyle = 'rgba(159,170,159,.75)';
      ctx.font = '600 13px "PingFang SC", sans-serif';
      ctx.fillText('选择关卡（← → 切换 · Enter 开始）', W / 2, 440);
      const unlocked = unlockedLevels();
      for (let i = 0; i < LEVELS.length; i += 1) {
        const r = levelPillRect(i);
        const on = i === selectedLevel;
        const open = i < unlocked;
        ctx.fillStyle = on ? 'rgba(87,208,195,.18)' : 'rgba(20,28,24,.7)';
        rr(r.x, r.y, r.w, r.h, 8);
        ctx.fill();
        ctx.strokeStyle = on ? '#a9eee3' : open ? 'rgba(159,170,159,.5)' : 'rgba(159,170,159,.2)';
        ctx.lineWidth = on ? 2 : 1;
        ctx.stroke();
        ctx.fillStyle = open ? (on ? '#a9eee3' : '#cfd8ce') : 'rgba(159,170,159,.35)';
        ctx.font = '600 13px "PingFang SC", sans-serif';
        ctx.fillText((open ? '' : '锁 ') + '第 ' + (i + 1) + ' 关', r.x + r.w / 2, r.y + 20);
        ctx.font = '11px "PingFang SC", sans-serif';
        ctx.fillText(LEVELS[i].name.replace(/^第.关 · /, ''), r.x + r.w / 2, r.y + 36);
        // 有成绩就压在右上角，展示每关最佳用时
        const rec = save.records[LEVELS[i].id];
        if (rec && rec.bestTime > 0) {
          ctx.textAlign = 'right';
          ctx.fillStyle = on ? '#ffe0a8' : 'rgba(232,132,60,.8)';
          ctx.font = '600 10px "PingFang SC", sans-serif';
          ctx.fillText(bestTimeText(rec.bestTime), r.x + r.w - 8, r.y + 16);
          ctx.textAlign = 'center';
        }
      }

      // 中途续关：只在有快照时出现
      if (save.run) {
        const rr2 = TITLE_UI.resume;
        ctx.fillStyle = 'rgba(232,132,60,.16)';
        rr(rr2.x, rr2.y, rr2.w, rr2.h, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(232,132,60,.75)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#ffbd86';
        ctx.font = '600 14px "PingFang SC", sans-serif';
        ctx.fillText('继续：第 ' + (save.run.level + 1) + ' 关 · '
          + (save.run.cp >= 0 ? '检查点 ' + (save.run.cp + 1) : '关卡起点') + '（C / 点击）', W / 2, rr2.y + 22);
      }

      ctx.fillStyle = '#e8843c';
      ctx.font = '600 18px "PingFang SC", sans-serif';
      ctx.fillText('点击屏幕 / 按 Enter 从第 ' + (selectedLevel + 1) + ' 关开始', W / 2, 552);
      ctx.fillStyle = 'rgba(159,170,159,.6)';
      ctx.font = '12px "PingFang SC", sans-serif';
      ctx.fillText('这是灰盒验证版，不是正式美术', W / 2, 578);
      const setR = TITLE_UI.settings;
      ctx.fillStyle = '#57d0c3';
      ctx.font = '600 14px "PingFang SC", sans-serif';
      ctx.fillText('设置（O / 点击这里）', setR.x + setR.w / 2, setR.y + 26);
      const diffR = TITLE_UI.difficulty;
      ctx.fillStyle = isHardcore() ? '#ff9a6a' : '#9faa9f';
      ctx.font = '600 13px "PingFang SC", sans-serif';
      ctx.fillText(isHardcore() ? '难度：硬核 · 一击倒地 / ' + HARDCORE_LIVES + ' 命（H 切换）' : '难度：普通（H 切换）',
        diffR.x + diffR.w / 2, diffR.y + 22);
      return;
    }

    if (state === 'dead') {
      ctx.fillStyle = 'rgba(40,8,8,.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffb0a0';
      ctx.font = '700 36px "PingFang SC", sans-serif';
      ctx.fillText('信号中断', W / 2, H / 2 - 10);
      ctx.fillStyle = '#e9e5d9';
      ctx.font = '15px "PingFang SC", sans-serif';
      ctx.fillText(anyCheckpoint() ? '正在从检查点重新连接…' : '正在重新连接…', W / 2, H / 2 + 34);
      if (isHardcore()) {
        ctx.fillStyle = '#ff9a6a';
        ctx.font = '600 15px "PingFang SC", sans-serif';
        ctx.fillText('硬核 · 剩余命数 ' + lives + ' / ' + HARDCORE_LIVES, W / 2, H / 2 + 68);
      }
      return;
    }

    if (state === 'gameover') {
      ctx.fillStyle = 'rgba(30,8,8,.88)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff8a6a';
      ctx.font = '700 42px "PingFang SC", sans-serif';
      ctx.fillText('信号彻底中断', W / 2, 268);
      ctx.fillStyle = '#e9e5d9';
      ctx.font = '17px "PingFang SC", sans-serif';
      ctx.fillText('硬核模式 · ' + HARDCORE_LIVES + ' 条命已用尽', W / 2, 314);
      ctx.fillStyle = '#9faa9f';
      ctx.font = '15px "PingFang SC", sans-serif';
      ctx.fillText('用时 ' + Math.floor(elapsed / 60) + ' 分 ' + Math.floor(elapsed % 60) + ' 秒　倒地 ' + deaths + ' 次　最远 '
        + Math.round((runFarthest / levelWidth()) * 100) + '%', W / 2, 356);
      ctx.fillStyle = '#e8843c';
      ctx.font = '600 17px "PingFang SC", sans-serif';
      ctx.fillText('点击屏幕 / 按 R 重新开始　Esc 回到标题', W / 2, 440);
      return;
    }

    if (state === 'ending') {
      ensureEndingArt();
      const fade = clamp(endingT / 0.8, 0, 1);
      const truthArt = storyArt.truth;
      const farewellArt = storyArt.farewell;
      if (truthArt || farewellArt) {
        // 终幕插画：先用「发现领队真相」，2.6 秒后淡入「最终告别」
        ctx.save();
        ctx.globalAlpha = fade;
        if (truthArt) drawCoverImage(truthArt, 0, 0, W, H);
        const t2 = clamp((endingT - 2.6) / 1.6, 0, 1);
        if (farewellArt && t2 > 0) {
          ctx.globalAlpha = fade * t2;
          drawCoverImage(farewellArt, 0, 0, W, H);
        }
        ctx.restore();
        // 压暗保证终幕文字可读；缺图时退回原来的纯色底
        const veil = ctx.createLinearGradient(0, 0, 0, H);
        veil.addColorStop(0, 'rgba(6,12,10,.64)');
        veil.addColorStop(0.42, 'rgba(6,12,10,.44)');
        veil.addColorStop(1, 'rgba(6,12,10,.86)');
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, W, H);
        // 文字区再压一条柔和暗带，让白色正文与底部提示在亮插画上也清楚
        const band = ctx.createLinearGradient(0, 110, 0, 630);
        band.addColorStop(0, 'rgba(4,10,8,0)');
        band.addColorStop(0.14, 'rgba(4,10,8,.5)');
        band.addColorStop(0.84, 'rgba(4,10,8,.5)');
        band.addColorStop(1, 'rgba(4,10,8,0)');
        ctx.fillStyle = band;
        ctx.fillRect(0, 110, W, 520);
      } else {
        ctx.fillStyle = 'rgba(6,12,10,' + (0.92 * fade).toFixed(3) + ')';
        ctx.fillRect(0, 0, W, H);
      }

      // 终幕背景：向外扩散的信号环 + 上飘微尘，表示“信号正在散掉”
      ctx.save();
      ctx.globalAlpha = 0.22 * fade;
      ctx.strokeStyle = '#57d0c3';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 5; i += 1) {
        const r = (endingT * 70 + i * 96) % 620;
        ctx.beginPath();
        ctx.arc(W / 2, 300, 40 + r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      for (let i = 0; i < 22; i += 1) {
        const hx = hash01(i * 4.1);
        const hs = hash01(i * 7.7 + 2);
        const px = 80 + hx * (W - 160);
        const py = H - ((endingT * (16 + hs * 26) + hs * H) % (H + 60));
        ctx.globalAlpha = (0.15 + hs * 0.25) * fade;
        ctx.fillStyle = i % 4 === 0 ? '#e8843c' : '#a9eee3';
        ctx.beginPath();
        ctx.arc(px, py, 1 + hs * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      if (truthArt || farewellArt) {
        ctx.shadowColor = 'rgba(0,0,0,.8)';
        ctx.shadowBlur = 10;
      }
      ctx.textAlign = 'center';
      ctx.globalAlpha = clamp((endingT - 0.15) / 0.7, 0, 1);
      ctx.fillStyle = '#a9eee3';
      ctx.font = '700 44px "PingFang SC", sans-serif';
      ctx.fillText('循环已关闭', W / 2, 176);
      const lines = [
        '回声领队的机体在自己发出的信号里停了下来。',
        '通讯频道里只剩下三年前那句没说完的话：',
        '「先救人，再完成任务。」',
        '',
        '白塔中枢的证据被带出禁区，封锁线第一次向后撤了三百米。',
        '深绿色的回声还在远处起伏，但这次没有人被留在里面。',
      ];
      lines.forEach((line, i) => {
        // 逐行浮现：每行比上一行晚 0.32 秒
        ctx.globalAlpha = clamp((endingT - 0.55 - i * 0.32) / 0.55, 0, 1);
        ctx.fillStyle = i >= 4 || line === '' ? '#9faa9f' : '#e9e5d9';
        ctx.font = line === '' ? '15px "PingFang SC", sans-serif' : '19px "PingFang SC", sans-serif';
        ctx.fillText(line, W / 2, 236 + i * 36);
      });
      ctx.globalAlpha = clamp((endingT - 2.6) / 0.6, 0, 1);
      ctx.fillStyle = 'rgba(159,170,159,.75)';
      ctx.font = '15px "PingFang SC", sans-serif';
      ctx.fillText('用时 ' + Math.floor(elapsed / 60) + ' 分 ' + Math.floor(elapsed % 60) + ' 秒　倒地 ' + deaths + ' 次'
        + '　改件 ' + build.mods.length + ' 件　武器 ' + build.ownedWeapons.length + ' / ' + WEAPON_ORDER.length,
      W / 2, 470);
      ctx.globalAlpha = 0.55 + Math.sin(elapsed * 2.6) * 0.45;
      ctx.fillStyle = '#e8843c';
      ctx.font = '600 17px "PingFang SC", sans-serif';
      ctx.fillText('点击屏幕 / 按 Enter 回到标题', W / 2, 560);
      ctx.globalAlpha = 1;
      ctx.restore();
      return;
    }

    if (state === 'win') {
      const last = levelIndex >= LEVELS.length - 1;
      ctx.fillStyle = 'rgba(8,16,13,.82)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#a9eee3';
      ctx.font = '700 46px "PingFang SC", sans-serif';
      ctx.fillText(last ? '战役段落完成' : '关卡完成', W / 2, 260);
      ctx.fillStyle = '#e9e5d9';
      ctx.font = '18px "PingFang SC", sans-serif';
      ctx.fillText(currentLevel().name + ' · '
        + (currentLevel().bossKind ? currentLevel().bossName + ' 已沉默' : '区域清理完成'), W / 2, 306);
      ctx.fillStyle = '#9faa9f';
      ctx.font = '15px "PingFang SC", sans-serif';
      ctx.fillText('用时 ' + Math.floor(elapsed / 60) + ' 分 ' + Math.floor(elapsed % 60) + ' 秒　倒地 ' + deaths + ' 次', W / 2, 352);
      ctx.fillStyle = '#e8843c';
      ctx.font = '600 17px "PingFang SC", sans-serif';
      ctx.fillText(last ? '点击屏幕 / 按 Enter 回到标题　R 重玩本关'
        : '点击屏幕 / 按 Enter 进入下一关　R 重玩本关', W / 2, 440);
      return;
    }

    if (state === 'pause') {
      drawPauseMenu();
      return;
    }

    if (state === 'settings') {
      drawSettingsPanel();
      return;
    }
    if (state === 'keys') {
      drawKeyPanel();
    }
  }

  // 演出层绘制：黑边 + 字幕。Boss 登场居中标名，关卡开场左侧点名目标。
  function drawCinema() {
    if (state !== 'play') return;
    if (!cinema && letterbox < 0.01) return;
    const bar = 74 * letterbox;
    ctx.save();
    ctx.fillStyle = 'rgba(3,7,6,.94)';
    ctx.fillRect(0, 0, W, bar);
    ctx.fillRect(0, H - bar, W, bar);
    ctx.fillStyle = 'rgba(87,208,195,.35)';
    ctx.fillRect(0, bar - 1, W, 1);
    ctx.fillRect(0, H - bar, W, 1);
    ctx.restore();

    if (!cinema) return;
    const k = clamp(1 - cinema.t / cinema.max, 0, 1);
    // 进场 0.25 淡入，收尾 0.3 淡出，中间保持可读
    const appear = clamp(k / 0.25, 0, 1) * clamp((1 - k) / 0.3, 0, 1);

    if (cinema.kind === 'boss') {
      ctx.save();
      ctx.globalAlpha = appear;
      ctx.textAlign = 'center';
      // 顶部警告条
      ctx.fillStyle = 'rgba(255,122,92,.16)';
      ctx.fillRect(W / 2 - 300, 96, 600, 3);
      ctx.fillStyle = '#ff7a5c';
      ctx.font = '600 15px "PingFang SC", sans-serif';
      ctx.fillText('B O S S', W / 2, H / 2 - 74);
      ctx.fillStyle = '#f4f0e2';
      ctx.font = '700 42px "PingFang SC", sans-serif';
      ctx.fillText(cinema.name, W / 2, H / 2 - 20);
      ctx.fillStyle = '#ffb15c';
      ctx.font = '600 15px "PingFang SC", sans-serif';
      ctx.fillText(cinema.sub || '', W / 2, H / 2 + 18);
      // 两侧速度线，强化“镜头推进”
      ctx.strokeStyle = 'rgba(255,177,92,.45)';
      ctx.lineWidth = 2;
      const slide = (1 - appear) * 60;
      for (let i = 0; i < 5; i += 1) {
        const ly = H / 2 - 46 + i * 22;
        ctx.beginPath();
        ctx.moveTo(W / 2 - 340 - slide, ly);
        ctx.lineTo(W / 2 - 240 - slide, ly);
        ctx.moveTo(W / 2 + 240 + slide, ly);
        ctx.lineTo(W / 2 + 340 + slide, ly);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 关卡开场
    ctx.save();
    ctx.globalAlpha = appear;
    const slide = (1 - clamp(k / 0.3, 0, 1)) * -46;
    const bx = 96 + slide;
    const by = H * 0.4;
    ctx.fillStyle = 'rgba(87,208,195,.9)';
    ctx.fillRect(bx, by - 26, 34, 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#57d0c3';
    ctx.font = '600 13px "PingFang SC", sans-serif';
    ctx.fillText('进入区域', bx + 44, by - 20);
    ctx.fillStyle = '#f4f0e2';
    ctx.font = '700 34px "PingFang SC", sans-serif';
    ctx.fillText(cinema.name, bx, by + 20);
    ctx.fillStyle = '#cfd8ce';
    ctx.font = '15px "PingFang SC", sans-serif';
    ctx.fillText(cinema.sub || '', bx, by + 48);
    ctx.restore();
  }

  function drawPauseMenu() {
    ctx.fillStyle = 'rgba(8,12,10,.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e9e5d9';
    ctx.font = '700 36px "PingFang SC", sans-serif';
    ctx.fillText('已暂停', W / 2, 168);

    PAUSE_ITEMS.forEach((item, i) => {
      const r = pauseItemRect(i);
      const on = i === pauseIndex;
      if (on) {
        ctx.fillStyle = 'rgba(87,208,195,.14)';
        rr(r.x, r.y, r.w, r.h, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(87,208,195,.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = on ? '#a9eee3' : '#9faa9f';
      ctx.font = on ? '700 20px "PingFang SC", sans-serif' : '600 18px "PingFang SC", sans-serif';
      ctx.fillText(item.label, W / 2, r.y + 32);
    });

    ctx.fillStyle = 'rgba(159,170,159,.65)';
    ctx.font = '13px "PingFang SC", sans-serif';
    ctx.fillText('↑ ↓ 选择 · Enter 确认 · P / Esc 继续', W / 2, 580);
  }

  function drawSettingsPanel() {
    ctx.fillStyle = 'rgba(8,12,10,.88)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e9e5d9';
    ctx.font = '700 34px "PingFang SC", sans-serif';
    ctx.fillText('设置', W / 2, 148);

    SETTINGS_ITEMS.forEach((item, i) => {
      const r = settingsItemRect(i);
      const on = i === settingsIndex;
      if (on) {
        ctx.fillStyle = 'rgba(87,208,195,.12)';
        rr(r.x, r.y, r.w, r.h, 8);
        ctx.fill();
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = on ? '#a9eee3' : '#cfd8ce';
      ctx.font = on ? '700 17px "PingFang SC", sans-serif' : '600 16px "PingFang SC", sans-serif';
      ctx.fillText(item.label, r.x + 20, r.y + 25);

      ctx.textAlign = 'right';
      ctx.fillStyle = on ? '#ffe0a8' : '#9faa9f';
      ctx.font = '600 16px "PingFang SC", sans-serif';
      ctx.fillText(settingsValue(item.id), r.x + r.w - 20, r.y + 25);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(159,170,159,.65)';
    ctx.font = '13px "PingFang SC", sans-serif';
    ctx.fillText('↑ ↓ 选择 · ← → 调整 · Enter 确认 · Esc 返回', W / 2, 662);
  }

  // 按键设置页（v0.42 / v0.51）：顶部「键盘 / 手柄」页签；键盘 9 个核心动作、手柄 8 个动作 + 恢复默认；
  // 选中后按 Enter / 点击进入捕获，再按任意非保留键（或手柄按钮）完成改键。
  function drawKeyPanel() {
    ctx.fillStyle = 'rgba(8,12,10,.9)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e9e5d9';
    ctx.font = '700 32px "PingFang SC", sans-serif';
    ctx.fillText('按键设置', W / 2, 82);
    ctx.fillStyle = '#9faa9f';
    ctx.font = '13px "PingFang SC", sans-serif';
    ctx.fillText(keysTab === 'gamepad'
      ? '按下想绑定的手柄按钮完成捕获；Start / Back / Home 保留给系统菜单'
      : '方向键 / 右 Shift 始终作为备用键；菜单与调试键保留不可绑定', W / 2, 108);

    // 键盘 / 手柄页签
    for (const tab of ['keyboard', 'gamepad']) {
      const tr = keyTabRect(tab);
      const on = keysTab === tab;
      ctx.fillStyle = on ? 'rgba(87,208,195,.2)' : 'rgba(255,255,255,.04)';
      rr(tr.x, tr.y, tr.w, tr.h, 7);
      ctx.fill();
      ctx.strokeStyle = on ? '#57d0c3' : 'rgba(159,170,159,.3)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = on ? '#e9e5d9' : '#9faa9f';
      ctx.font = '600 14px "PingFang SC", sans-serif';
      ctx.fillText(tab === 'keyboard' ? '键盘' : '手柄', tr.x + tr.w / 2, tr.y + 20);
    }

    const items = keyBindItems();
    const total = items.length + 1;
    for (let i = 0; i < total; i += 1) {
      const r = keyItemRect(i);
      const on = i === keysIndex;
      const isReset = i === items.length;
      const item = isReset ? { id: 'reset', label: keysTab === 'gamepad' ? '恢复默认手柄键位' : '恢复默认键位' } : items[i];
      if (on) {
        ctx.fillStyle = 'rgba(87,208,195,.12)';
        rr(r.x, r.y, r.w, r.h, 8);
        ctx.fill();
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = on ? '#a9eee3' : '#cfd8ce';
      ctx.font = on ? '700 15px "PingFang SC", sans-serif' : '600 14px "PingFang SC", sans-serif';
      ctx.fillText(item.label, r.x + 20, r.y + 22);

      ctx.textAlign = 'right';
      if (isReset) {
        ctx.fillStyle = on ? '#ffe0a8' : '#9faa9f';
        ctx.font = '600 14px "PingFang SC", sans-serif';
        ctx.fillText('全部重置', r.x + r.w - 20, r.y + 22);
      } else if (keysTab === 'gamepad' && padCapture === item.id) {
        ctx.fillStyle = '#ffb066';
        ctx.font = '700 14px "PingFang SC", sans-serif';
        ctx.fillText('按下手柄按钮…（Esc 取消）', r.x + r.w - 20, r.y + 22);
      } else if (keysTab === 'keyboard' && keyCapture === item.id) {
        ctx.fillStyle = '#ffb066';
        ctx.font = '700 14px "PingFang SC", sans-serif';
        ctx.fillText('按下新按键…（Esc 取消）', r.x + r.w - 20, r.y + 22);
      } else {
        ctx.fillStyle = on ? '#ffe0a8' : '#9faa9f';
        ctx.font = '600 15px "PingFang SC", sans-serif';
        ctx.fillText(keysTab === 'gamepad'
          ? padButtonName(padKeyFor(item.id)) : keyDisplay(keyFor(item.id)), r.x + r.w - 20, r.y + 22);
      }
    }

    ctx.textAlign = 'center';
    ctx.font = '13px "PingFang SC", sans-serif';
    if (keyNotice) {
      ctx.fillStyle = '#ffcf9a';
      ctx.fillText(keyNotice, W / 2, 606);
    }
    ctx.fillStyle = 'rgba(159,170,159,.65)';
    ctx.fillText('↑ ↓ 选择 · Enter / 点击开始改键 · Tab 切换键盘 / 手柄 · Esc 返回设置', W / 2, 650);
  }

  // ---------- 主循环 ----------
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;

  function frame(now) {
    const dtReal = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dtReal;

    while (acc >= STEP) {
      update(STEP);
      acc -= STEP;
    }

    fps = lerp(fps, 1 / Math.max(dtReal, 0.0001), 0.08);

    drawBackground();
    ctx.save();
    const zoom = cinemaZoom();
    if (zoom !== 1) {
      ctx.translate(W / 2, H / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-W / 2, -H / 2);
    }
    ctx.save();
    const off = shakeOffset();
    ctx.translate(-camera.x + off.x, -camera.y + off.y);
    drawWorld();
    ctx.restore();
    ctx.restore();
    drawVignette();
    drawFilm();
    drawHUD();
    drawOverlay();
    drawCinema();

    requestAnimationFrame(frame);
  }

  // ---------- 输入绑定 ----------
  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }

  function unlockedLevels() {
    return clamp((save.progress.level || 0) + 1, 1, LEVELS.length);
  }

  function levelPillRect(i) {
    const w = 130;
    const gap = 10;
    const total = LEVELS.length * w + (LEVELS.length - 1) * gap;
    return { x: W / 2 - total / 2 + i * (w + gap), y: 452, w, h: 44 };
  }

  const TITLE_UI = {
    settings: { x: W / 2 - 120, y: 596, w: 240, h: 38 },
    difficulty: { x: W / 2 - 190, y: 640, w: 380, h: 32 },
    resume: { x: W / 2 - 180, y: 504, w: 360, h: 34 },
  };

  function archiveLinkRect() {
    return { x: W - 250, y: 18, w: 222, h: 34 };
  }

  function startFromTitle() {
    if (state !== 'title') return false;
    levelIndex = clamp(selectedLevel, 0, LEVELS.length - 1);
    // 全新一局：旧的中途快照作废
    clearRun();
    resetGame();
    return true;
  }

  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    resumeAudio();
    const p = toGame(e);

    if (state === 'play' && bossReward) {
      for (let i = 0; i < bossReward.length; i += 1) {
        if (pointInRect(p.x, p.y, bossRewardCardRect(i))) {
          chooseBossReward(i);
          return;
        }
      }
      return;
    }

    if (state === 'title') {
      if (pointInRect(p.x, p.y, archiveLinkRect())) {
        state = 'archive';
        sfx('card');
        return;
      }
      if (pointInRect(p.x, p.y, TITLE_UI.settings)) {
        openSettings('title');
        return;
      }
      if (pointInRect(p.x, p.y, TITLE_UI.difficulty)) {
        cycleDifficulty();
        return;
      }
      if (save.run && pointInRect(p.x, p.y, TITLE_UI.resume)) {
        resumeRun();
        return;
      }
      for (let i = 0; i < LEVELS.length; i += 1) {
        if (!pointInRect(p.x, p.y, levelPillRect(i))) continue;
        if (i >= unlockedLevels()) {
          showToast('先通关前面的关卡才能解锁');
          return;
        }
        selectedLevel = i;
        startFromTitle();
        return;
      }
      startFromTitle();
      return;
    }
    if (state === 'gameover') { resetGame(); return; }
    if (state === 'ending') { resetGame(); state = 'title'; return; }
    if (state === 'win') { advanceLevel(); return; }
    if (state === 'dead') { respawn(); return; }
    if (state === 'pause') {
      for (let i = 0; i < PAUSE_ITEMS.length; i += 1) {
        if (pointInRect(p.x, p.y, pauseItemRect(i))) {
          pauseIndex = i;
          activatePause();
          return;
        }
      }
      return;
    }
    if (state === 'settings') {
      for (let i = 0; i < SETTINGS_ITEMS.length; i += 1) {
        if (pointInRect(p.x, p.y, settingsItemRect(i))) {
          settingsIndex = i;
          activateSettings();
          return;
        }
      }
      return;
    }
    if (state === 'keys') {
      if (keyCapture || padCapture) { keyCapture = null; padCapture = null; keyNotice = ''; return; }
      for (const tab of ['keyboard', 'gamepad']) {
        if (pointInRect(p.x, p.y, keyTabRect(tab))) { switchKeysTab(tab); return; }
      }
      const total = keyBindItems().length + 1;
      for (let i = 0; i < total; i += 1) {
        if (pointInRect(p.x, p.y, keyItemRect(i))) {
          keysIndex = i;
          activateKeyItem();
          return;
        }
      }
      return;
    }
    if (state === 'reward') {
      if (rewardPanel.relic && !rewardPanel.relicTaken && pointInRect(p.x, p.y, relicStripRect())) {
        if (build.relic && rewardPanel.relicAlt) {
          const strip = relicStripRect();
          takeRelic(p.x < strip.x + strip.w / 2 ? 0 : 1);
        } else {
          takeRelic(0);
        }
        return;
      }
      for (let i = 0; i < rewardPanel.cards.length; i += 1) {
        if (pointInRect(p.x, p.y, rewardCardRect(i))) { chooseReward(i); return; }
      }
      return;
    }
    if (state !== 'play') return;

    // 索敌模式切换
    if (p.x > W - 280 && p.y < 64) {
      cycleAimMode();
      return;
    }

    // 改件容器：靠近后点击即可开启（触屏友好，横版与俯视通用）
    if (nearReward()) {
      const sx = rewardNode.x - camera.x;
      const sy = (rewardNode.y === undefined ? GROUND_Y : rewardNode.y) - (isTopdown() ? camera.y : 0);
      if (Math.abs(p.x - sx) < 70 && Math.abs(p.y - sy) < 110) { openReward(); return; }
    }

    // 特殊奖励事件：靠近后点击徽章触发（触屏友好）
    const evNear = nearestEvent();
    if (evNear) {
      const ex = evNear.x - camera.x;
      const ey = (evNear.y === undefined ? GROUND_Y : evNear.y) - (isTopdown() ? camera.y : 0);
      if (Math.abs(p.x - ex) < 80 && Math.abs(p.y - ey) < 120) { triggerEvent(evNear); return; }
    }

    if (IS_TOUCH && p.x < 560 && p.y > 380) {
      joy.active = true;
      joy.id = e.pointerId;
      updateJoy(p);
      return;
    }

    if (IS_TOUCH) {
      for (const b of touchButtons) {
        if (Math.hypot(p.x - b.x, p.y - b.y) <= b.r + 8) {
          b.act();
          if (b.id === 'fire') {
            touchFireHeld = true;
            firePointerId = e.pointerId;
            canvas.setPointerCapture?.(e.pointerId);
          }
          return;
        }
      }
    }
  });

  function updateJoy(p) {
    const dx = p.x - joy.baseX;
    const max = joy.r - joy.knobR;
    joy.dx = clamp(dx / max, -1, 1);
  }

  canvas.addEventListener('pointermove', e => {
    if (!joy.active || e.pointerId !== joy.id) return;
    e.preventDefault();
    updateJoy(toGame(e));
  });

  function endPointer(e) {
    if (firePointerId === e.pointerId) {
      firePointerId = null;
      touchFireHeld = false;
    }
    if (joy.active && e.pointerId === joy.id) {
      joy.active = false;
      joy.id = null;
      joy.dx = 0;
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  window.addEventListener('keydown', e => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    resumeAudio();
    if (state === 'archive') {
      if (e.code === 'Escape' || e.code === 'KeyT' || e.code === 'Enter' || e.code === 'Space') {
        state = 'title';
        sfx('menuConfirm');
      }
      return;
    }
    if (state === 'title' && e.code === 'KeyT') { state = 'archive'; sfx('card'); return; }
    if (state === 'title' && e.code === 'KeyO') { openSettings('title'); return; }
    if (state === 'title' && e.code === 'KeyH') { cycleDifficulty(); return; }
    // 标题页：有中途快照时按 C 直接从上次的检查点续上
    if (state === 'title' && e.code === 'KeyC' && save.run) { resumeRun(); return; }
    // 标题页关卡选择：左右移动，Enter / Space 开始。
    if (state === 'title' && (e.code === 'ArrowLeft' || e.code === 'KeyA')) {
      selectedLevel = clamp(selectedLevel - 1, 0, unlockedLevels() - 1);
      sfx('menuMove');
      return;
    }
    if (state === 'title' && (e.code === 'ArrowRight' || e.code === 'KeyD')) {
      selectedLevel = clamp(selectedLevel + 1, 0, unlockedLevels() - 1);
      sfx('menuMove');
      return;
    }
    if (state === 'title' && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space')) {
      startFromTitle();
      return;
    }
    if (state === 'gameover' && e.code === 'Escape') { resetGame(); state = 'title'; return; }
    if (state === 'keys') {
      if (keyCapture) {
        if (!e.repeat) {
          if (e.code === 'Escape') {
            keyCapture = null;
            keyNotice = '';
            sfx('menuMove');
          } else if (assignKey(keyCapture, e.code)) {
            keyCapture = null;
          }
        }
        return;
      }
      if (padCapture) {
        if (!e.repeat && e.code === 'Escape') {
          padCapture = null;
          keyNotice = '';
          sfx('menuMove');
        }
        return;
      }
      if (e.code === 'Tab' && !e.repeat) { switchKeysTab(); return; }
      if (e.code === 'Escape' || e.code === 'Backspace') { closeKeySettings(); return; }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { moveKeyIndex(-1); return; }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { moveKeyIndex(1); return; }
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { activateKeyItem(); return; }
      return;
    }
    if (state === 'play' && bossReward) {
      if (!e.repeat) {
        if (e.code === 'Digit1' || e.code === 'Numpad1') chooseBossReward(0);
        else if (e.code === 'Digit2' || e.code === 'Numpad2') chooseBossReward(1);
        else if (e.code === 'Digit3' || e.code === 'Numpad3') chooseBossReward(2);
        else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { bossRewardIndex = (bossRewardIndex + bossReward.length - 1) % bossReward.length; sfx('menuMove'); }
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') { bossRewardIndex = (bossRewardIndex + 1) % bossReward.length; sfx('menuMove'); }
        else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' || e.code === 'KeyE') chooseBossReward(bossRewardIndex);
      }
      return;
    }
    if (startFromTitle()) return;
    if (e.code === 'KeyM' && !e.repeat) { toggleMute(); return; }
    // A/B 对照：Y 在“位图立绘”和“程序化剪影”之间切换主角画法
    if (e.code === 'KeyY' && !e.repeat && heroArt.ready) {
      heroArtOn = !heroArtOn;
      showToast(heroArtOn ? '主角：位图立绘（Y 切换）' : '主角：程序化剪影（Y 切换）');
      return;
    }
    if (e.code === 'KeyR') { resetGame(); return; }
    if (state === 'pause') {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { movePause(-1); return; }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { movePause(1); return; }
      if (e.code === 'Enter' || e.code === 'Space') { activatePause(); return; }
      return;
    }
    if (state === 'settings') {
      if (e.code === 'Escape') { state = settingsReturn === 'pause' ? 'pause' : 'title'; return; }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { moveSettings(-1); return; }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { moveSettings(1); return; }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { adjustSetting(-1); return; }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') { adjustSetting(1); return; }
      if (e.code === 'Enter' || e.code === 'Space') { activateSettings(); return; }
      return;
    }
    if (state === 'reward') {
      if (e.code === 'Escape') { closeReward(); return; }
      if (e.code === 'Digit1' || e.code === 'Numpad1') { chooseReward(0); return; }
      if (e.code === 'Digit2' || e.code === 'Numpad2') { chooseReward(1); return; }
      if (e.code === 'Digit3' || e.code === 'Numpad3') { chooseReward(2); return; }
      if (e.code === 'Digit4' || e.code === 'Numpad4') { takeRelic(0); return; }
      if (e.code === 'Digit5' || e.code === 'Numpad5') { takeRelic(1); return; }
      if (e.code === 'KeyT') { rerollReward(); return; }
      return;
    }
    if (state === 'ending') {
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Escape' || e.code === 'Space') {
        resetGame();
        state = 'title';
      }
      return;
    }
    if (state === 'win') {
      if (e.code === 'Enter' || e.code === 'NumpadEnter') advanceLevel();
      return;
    }
    if (e.code === 'KeyP') {
      if (state === 'play') openPause();
      else if (state === 'pause') state = 'play';
      return;
    }
    if (state === 'dead') { respawn(); return; }

    if (isActionKey('left', e.code)) keys.left = true;
    if (isActionKey('right', e.code)) keys.right = true;
    // 俯视关的上下移动固定用 W/S 与方向键，不参与动作键重映射
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.up = true;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.down = true;
    if (isActionKey('fire', e.code)) keys.fire = true;
    if (isActionKey('switch', e.code) && !e.repeat) switchWeapon();
    if (e.code === 'KeyV' && !e.repeat) cycleAimMode();
    if (isActionKey('interact', e.code) && !e.repeat) {
      const ev = nearestEvent();
      if (ev) triggerEvent(ev);
      else openReward();
    }
    if (isActionKey('support', e.code) && !e.repeat) deploySupport();
    if (e.code === 'KeyL' && !e.repeat && state === 'play') {
      loadLevel((levelIndex + 1) % LEVELS.length);
      return;
    }
    if (e.code === 'KeyG' && !e.repeat && state === 'play') {
      if (!rewardNode) rewardNode = { x: player.x, y: GROUND_Y, opened: false };
      player.x = rewardNode.x;
      openReward();
    }
    if (e.code === 'KeyB' && !e.repeat && state === 'play') {
      player.x = currentLevel().arena.left - 10;
      player.y = GROUND_Y;
      player.vx = 0;
      player.vy = 0;
      checkpoints[1].active = true;
      showToast('调试：跳到 Boss 前');
    }
    if (e.code === 'KeyN' && !e.repeat && state === 'play' && boss && !boss.dead) {
      for (const other of enemies) if (other !== boss) other.dead = true;
      bullets = bullets.filter(b => b.friendly);
      beams = [];
      hazards = [];
      player.hp = player.maxHp;
      player.invuln = 0;
      boss.hp = Math.min(boss.hp, boss.maxHp * 0.5);
      boss.patternIndex = 1;
      boss.intro = 0;
      boss.attack = null;
      boss.action = 'idle';
      boss.actionT = 0;
      boss.stagger = 0;
      boss.vulnerable = 0;
      showToast('调试：第二阶段组合');
    }
    if (isActionKey('stance', e.code) && !e.repeat && !isTopdown()) cycleStance();
    if (isActionKey('roll', e.code) && !e.repeat) roll();
    if (!e.repeat && !isTopdown()
      && (isActionKey('jump', e.code) || e.code === 'KeyW' || e.code === 'ArrowUp')) jumpBuffer = 0.12;
  });

  window.addEventListener('keyup', e => {
    if (isActionKey('left', e.code)) keys.left = false;
    if (isActionKey('right', e.code)) keys.right = false;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.up = false;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.down = false;
    if (isActionKey('fire', e.code)) keys.fire = false;
  });

  window.addEventListener('blur', () => {
    keys.left = keys.right = keys.up = keys.down = keys.fire = false;
    touchFireHeld = false;
    firePointerId = null;
    joy.active = false;
    joy.dx = 0;
    padFireHeld = false;
    padMoveX = 0;
    padPrev = { jump: false, roll: false, switch: false, stance: false, aim: false, support: false, interact: false };
    if (state === 'play') openPause();
  });

  // 调试导出：只给自动化测试读取状态与驱动动作，不参与游戏逻辑。
  window.__DGE__ = {
    version: GAME_VERSION,
    resetGame, respawn, spawnBoss, startBossAttack, executeBossAttack, bossUpdate, bossCoreY, armBox,
    update, updateBullets, updateBeams, updateHazards, updateAimTarget,
    tryJump, roll, cycleStance, applyStance, canFit, shoot, switchWeapon, cycleAimMode, hurtPlayer,
    grantWeapon, weaponName, weaponAmmo, addWeaponAmmo, modTier, explodeAt, killEnemy,
    openReward, closeReward, chooseReward, rerollReward, takeRelic, healPlayer, dealRewardCards, nearReward,
    collectPickup, relicById, collectLog, nextRelicOffers,
    deploySupport, beaconPulse, nearEvent, nearestEvent, openEventReward, triggerEvent,
    get logs() { return logs; },
    get archiveLogs() { return ARCHIVE_LOGS; },
    get saveLogs() { return save.logs.slice(); },
    get events() { return events; },
    get eventDefs() { return EVENT_DEFS; },
    get eventLabel() { return EVENT_LABEL; },
    get beacon() { return beacon; },
    get supportCd() { return SUPPORT_CD; },
    get supportDuration() { return SUPPORT_DURATION; },
    sfx, toggleMute, resumeAudio,
    openPause, movePause, activatePause, openSettings, moveSettings, adjustSetting, activateSettings,
    settingsValue, settingsItemRect, sfxGain, musicGain, shakeOffset, layoutTouch, buzz,
    drawInkPart, bossPartState, drawCoreWear, drawArmStump, markEnemyHit,
    openKeySettings, closeKeySettings, moveKeyIndex, activateKeyItem, assignKey, resetKeysToDefault,
    keyFor, isActionKey, keyDisplay, keyItemRect,
    assignPadKey, padKeyFor, padButtonName, switchKeysTab, keyTabRect,
    get keyBindItems() { return keyBindItems(); },
    get padBindItems() { return PAD_BIND_ITEMS; },
    get keysTab() { return keysTab; },
    get padKeys() { return settings.padKeys; },
    get pads() { return padSnapshot; },
    get defaultPadKeys() { return DEFAULT_PAD_KEYS; },
    get padReservedButtons() { return PAD_RESERVED_BUTTONS; },
    get defaultKeys() { return DEFAULT_KEYS; },
    get keysIndex() { return keysIndex; },
    get keyCapture() { return keyCapture; },
    get padCapture() { return padCapture; },
    get keyNotice() { return keyNotice; },
    get reservedKeys() { return RESERVED_KEYS; },
    saveGame, loadSave, saveSummary, hasSaveRecord, cycleDifficulty, isHardcore,
    loadLevel, advanceLevel, waterYAt, inWater, laserPhase,
    padSnapshot, pollGamepad, burst, validateLevel,
    isTopdown, levelHeight, updateTopdown, pushOutOfBlocks, topdownShot,
    startFromTitle, unlockedLevels, levelPillRect, musicUpdate, currentTheme, showBriefing,
    drawWorld, drawHUD, drawOverlay, drawPlayer,
    heroFrameName, heroWeaponAnchor, drawHeroWeaponOverlay, drawCorpses, drawBossDeath, heroDedicatedKey,
    heroWeaponFrameKey, ensureHeroWeaponArt,
    get heroWeaponFrames() { return HERO_WEAPON_FRAMES; },
    get heroFrameKeys() { return Object.keys(heroArt.frames); },
    get enemyDeadSprites() { return ENEMY_DEAD_SPRITES; },
    get enemyDeadKeys() { return Object.keys(enemyDeadArt); },
    get bossLoadedKeys() { return Object.keys(bossArt); },
    get bossMoveArt() { return BOSS_MOVE_ART; },
    get bossActionCfg() { return BOSS_ACTION_CFG; },
    get corpses() { return corpses; },
    get bossDeath() { return bossDeath; },
    get heroIdleMuzzle() { return HERO_IDLE_MUZZLE; },
    get heroWeaponShape() { return HERO_WEAPON_SHAPE; },
    get bossArtKeys() { return Object.keys(BOSS_ART); },
    get bossPoseCfg() { return BOSS_POSE_CFG; },
    get bossArtByKind() { return BOSS_ART_BY_KIND; },
    bossPose, bossHitK, bossActionKey, bossMovePose, applyBossMove,
    get bossMovePoseTable() { return BOSS_MOVE_POSE; },
    get atlasMap() { return ATLAS_MAP; },
    get state() { return state; },
    set state(v) { if (['title', 'play', 'ending', 'dead', 'win', 'archive'].includes(v)) state = v; },
    get player() { return player; },
    get boss() { return boss; },
    get enemies() { return enemies; },
    get bullets() { return bullets; },
    get hazards() { return hazards; },
    get beams() { return beams; },
    get bossArena() { return bossArena; },
    get pickups() { return pickups; },
    get checkpoints() { return checkpoints; },
    get spores() { return spores; },
    get platforms() { return platforms; },
    get blocks() { return blocks; },
    get winTimer() { return winTimer; },
    get bossReward() { return bossReward; },
    get bossRewardIndex() { return bossRewardIndex; },
    chooseBossReward, bossRewardCardRect, buildBossRewardOptions,
    get cinema() { return cinema; },
    get letterbox() { return letterbox; },
    get endingT() { return endingT; },
    startCinema,
    updateCinema,
    cinemaZoom,
    get platformShake() { return platformShake; },
    get minionCap() { return MINION_CAP; },
    get weapon() { return weapon; },
    set weapon(v) { if (WEAPONS[v]) weapon = v; },
    get ammo() { return ammo; },
    set ammo(v) { ammo = clamp(Math.round(v), 0, WEAPONS.shotgun.maxAmmo); },
    get railAmmo() { return railAmmo; },
    set railAmmo(v) { railAmmo = clamp(Math.round(v), 0, WEAPONS.rail.maxAmmo); },
    get grenadeAmmo() { return grenadeAmmo; },
    set grenadeAmmo(v) { grenadeAmmo = clamp(Math.round(v), 0, WEAPONS.grenade.maxAmmo); },
    get ownedWeapons() { return build.ownedWeapons; },
    get weapons() { return WEAPONS; },
    get aimMode() { return aimMode; },
    get aimTarget() { return aimTarget; },
    get build() { return build; },
    get rewardNode() { return rewardNode; },
    get rewardPanel() { return rewardPanel; },
    get modPool() { return MOD_POOL; },
    get firstRelic() { return FIRST_RELIC; },
    get relics() { return RELICS; },
    get toastText() { return toastText; },
    get camera() { return camera; },
    get briefingT() { return briefingT; },
    get briefingIndex() { return briefingIndex; },
    get story() { return STORY; },
    get selectedLevel() { return selectedLevel; },
    set selectedLevel(v) { selectedLevel = clamp(Math.round(v), 0, LEVELS.length - 1); },
    get titleUI() { return TITLE_UI; },
    get muted() { return muted; },
    get sfxNames() { return Object.keys(SFX); },
    get settings() { return settings; },
    get screenFlash() { return screenFlash; },
    get pauseIndex() { return pauseIndex; },
    get settingsIndex() { return settingsIndex; },
    get pauseItems() { return PAUSE_ITEMS; },
    get settingsItems() { return SETTINGS_ITEMS; },
    get touchButtons() { return touchButtons; },
    get joy() { return joy; },
    get save() { return save; },
    get storageKey() { return SAVE_KEY; },
    get achievements() { return ACHIEVEMENTS; },
    get achievementState() { return save.achievements; },
    get records() { return save.records; },
    get runState() { return save.run; },
    achievementCount,
    unlockAchievement,
    snapshotRun,
    resumeRun,
    clearRun,
    get lives() { return lives; },
    get hardcoreLives() { return HARDCORE_LIVES; },
    get padMoveX() { return padMoveX; },
    get padMoveY() { return padMoveY; },
    get keys() { return keys; },
    get padFireHeld() { return padFireHeld; },
    get padDeadzone() { return PAD_DEADZONE; },
    get particles() { return particles; },
    get maxParticles() { return MAX_PARTICLES; },
    get maxBullets() { return MAX_BULLETS; },
    get level1() { return LEVEL_1; },
    get levels() { return LEVELS; },
    get level() { return currentLevel(); },
    get levelIndex() { return levelIndex; },
    get heroArt() { return heroArt; },
    get sceneArt() { return sceneArt; },
    get enemyArt() { return enemyArt; },
    get enemyHitArt() { return enemyHitArt; },
    get enemyAttackArt() { return enemyAttackArt; },
    get assetProgress() { return assetProgress; },
    get requestedAssets() { return requestedAssets; },
    get imageRetries() { return imageRetryCount; },
    get maxImageRetries() { return IMAGE_RETRIES; },
    ensureSceneArt, ensureBossArt, ensureEnemyArt, ensureEndingArt, ensureLevelArt,
    get enemyAttackCfg() { return ENEMY_ATTACK_CFG; },
    enemyAttackPose,
    get storyArt() { return storyArt; },
    get portraitArt() { return portraitArt; },
    get bossArt() { return bossArt; },
    get bossHitArt() { return bossHitArt; },
    get heroHits() { return heroArt.hits; },
    get heroFrames() { return heroArt.frames; },
    get backdrops() { return BACKDROPS; },
    get heroArtOn() { return heroArtOn; },
    set heroArtOn(v) { heroArtOn = !!v; },
  };

  // 初始化
  loadSave();
  layoutTouch();
  applyVolume();
  loadHeroArt();
  loadPortraits();
  ensureTitleArt();
  resetGame({ quiet: true, deferArt: true });
  state = 'title';
  // v0.43：离线缓存 Service Worker（只在 http / https 下注册；file:// 或无 SW 支持时静默跳过）
  if (typeof navigator !== 'undefined' && navigator.serviceWorker
    && typeof location !== 'undefined' && /^https?:$/.test(location.protocol)) {
    try {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    } catch (err) { /* 忽略注册失败 */ }
  }
  requestAnimationFrame(frame);
})();
