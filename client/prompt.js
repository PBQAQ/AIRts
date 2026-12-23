import {BLUEPRINT,STATS,TITLES,LABELS,STEP,CYCLE,LIMIT,JS_MAX_BYTES,GROUP_MODES} from '../common.js'

function describe(kind,spec){
  const cost=Object.entries(spec.cost??{}).map(([resource,amount])=>amount+LABELS[resource]).join(' ')
  return [
    kind+' '+TITLES[kind],cost||'初始建筑，不可建造',
    spec.trains&&'训练 '+spec.trains.join('/'),spec.beds&&'人口容量 +'+spec.beds,
    spec.resource&&'产'+LABELS[spec.resource],spec.power&&'电力 '+spec.power,
    spec.reach&&'控制半径 '+spec.reach,
    spec.range&&'射程 '+spec.range,spec.train&&'训练 '+spec.train+' 轮',
    spec.train&&'军饷 '+(kind==='worker'?0:spec.wage??1)
  ].filter(Boolean).join('，')
}

export function strategyPrompt(preference=''){
  const catalog=entries=>Object.entries(entries).map(([kind,spec])=>describe(kind,spec)).join('\n')
  return `请为我编写《山河争衡》的自动对战策略，控制整支势力从开局一直打到最后。
${preference?'我的打法偏好是「'+preference+'」。':''}请优先按我在对话中描述的打法实现。没有指定时，直接给我一版能稳定发展、守家、侦察和出击的均衡策略。以后我提出修改或贴出演练报错时，请保留已有目标并给出修正后的完整文件。

交付要求
请生成可下载的 UTF-8 文件 strategy.js。若无法附文件，请用一个 JavaScript 代码块给出全部源码，让我保存为 strategy.js。文件内只放可运行的纯 JavaScript，不含 Markdown、占位符或测试调用。可以在文件外用两三句话说明打法。
文件最多 ${JS_MAX_BYTES} 字节。入口必须是同步的顶层函数 function tick(state) { ... }，每 ${STEP} 毫秒调用一次，每次返回一个可 JSON 序列化的普通对象，空闲返回 {}。采用 QuickJS 严格模式，每次环境重建，限时 12 毫秒，内存 4 MiB。禁止 import、export、require、异步、网络、文件、DOM 和外部库。所有辅助函数都写在文件里。不要依赖全局变量保存进度。

每轮输入 state
- era 是纪元，life 是第几代，exile 和 shield 是流亡、保护剩余轮数。maintenance 是上一期领土维护费。新一代保留策略，清空 memory。
- exile 大于零时，经济和训练暂停，工人或工程兵须在 120 秒内从 sites 选中立地建成 town，否则灭亡。起兵保护 45 秒，主动 attack、分队 attack、raid 或 capture 提前结束保护。abandoned 为真的无主废墟可由工程兵接管。
- 每纪元只能入场一次。消灭全部对手或连续控制 80% 可通行土地 30 分钟即可获胜。满 1 小时按当前连通领土、本局连通峰值、击杀依次判胜。大规模扩张、城镇中心和远离补给的边防设施增加维护费，连续 6 期欠费会失去外围据点。
- tick 是全局轮数，id 是己方势力编号，spawn 是出生点 {x,z}。所有位置使用 x 和 z。memory 是上次保留的对象，首次为 {}。last 是最近一次选址的失败原因，可能为空或缺失。
- food 粮、wood 木、stone 石、ore 铁、coin 钱是库存。flow 是这五项上期净变化，初始可能为 {}。population 含 total、capacity、used、free、income、wages、upkeep、storage。hunger 为连续缺粮期数，debt 表示欠饷。power 含 supply、demand、low、zones，各区独立供能。
- units 和 buildings 是己方实体数组，含 id、kind、x、z、hp。建筑的 left 是剩余工期，queue 是剩余训练轮数，training 为在训兵种，connected 表示连通，offline 表示缺电，output 为潜在产量，staffed 表示工人到岗。army 是以兵种 kind 为键的数量表，包含 worker。
- land 和 linked 是领土与连通格数。sites 是可建地数组，每项有 x、z、land，另有可选的 farm、fish、lumber、quarry、depot、watermill 数值，缺失视为 0。frontier 是可外扩哨站的位置数组。施工时这两个数组都为空。mines 是全图矿点数组，按距离升序，含 id、x、z、rich。
- threats 是近城敌军数。rivals 是全图对手数组，按距离升序，含 id、x、z、army、towers、distance、hq。enemies 是全图敌方实体数组，含 id、owner、kind、x、z、hp、abandoned。所有数组都可能为空。

返回对象仅允许以下可选字段，持续行动需每轮重发
- build 为 {kind,x,z}，每次只建一座。从 sites 选点，采集建筑和水车要选相应数值大于 0 的点。仅 outpost 可建在 frontier。工人或工程兵自动施工。
- jobs 为优先派工的生产建筑 id 数组。farm 为农庄派工上限。mine 为优先矿点 id。
- train 为一个兵种字符串或最多 8 个兵种字符串组成的数组。每座已完工且连通的训练建筑同时只能训练一人。
- attack 填 rivals 中的势力 id，send 填出征人数，priority 填优先攻击的建筑或兵种 kind。rally 为留守集结点 {x,z}。
- groups 最多 12 组，每项为 {ids,mode,x,z,target}。ids 是己方非工人单位 id 数组，mode 只能是 ${GROUP_MODES.join('、')} 之一，x、z 必填且为有限数，target 可省略，填实体 id。分队优先于全军命令。工程兵可维修己方建筑或接管失控敌方建筑。
- memory 为下轮保留的精简 JSON 对象。编号用正整数，数量用非负整数。jobs 和每组 ids 各最多 256 项。不要返回其他字段。

经济与战斗
开局有大本营、2 工人、10 人口、72 粮、105 木、16 石、8 铁、65 钱。每 ${STEP*CYCLE/1000} 秒结算。每座采集建筑需 1 名到岗工人，另留人施工。人口每两人耗 1 粮，税收受平民比例影响，缺粮或欠饷会停训。单位和训练队列都占用人口，上限 ${LIMIT}。先保证粮木、工人和净收入，再扩建与征兵。资源不足或无合适地块时要有备选行动，避免重复卡在同一目标。
设施须与大本营或城镇中心连通。供能距离 24，高地风车额外供电 6，缺电会使防御设施停火、训练减速。长枪克骑兵，骑兵克远程，弩兵克重甲，投石车适合拆建筑。受威胁时留兵防守。

建筑与费用
${catalog(BLUEPRINT)}

兵种与费用
${catalog(STATS)}

交付前请检查开局、施工中、没有对手、缺资源和受袭时的返回值，确保所有指令名和 kind 都与上文一致。`
}
