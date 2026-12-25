import {startOffline} from './session.js'
import {prepareIntro} from './render/intro.js'
import {startMultiplayer} from './multiplayer.js'

import {
  MathUtils as Mn, Vector3 as L, Matrix4 as Yt, Color as Ct, Box3 as un,
  SRGBColorSpace as Ue, LinearFilter as Qe,
  BufferGeometry as xe, BufferAttribute as pe, Float32BufferAttribute as jt,
  BoxGeometry as tn, CylinderGeometry as Rn, DodecahedronGeometry as Ps, ConeGeometry as Vi,
  RingGeometry as Mr, CatmullRomCurve3 as yr, InstancedMesh as fi, Mesh as ve,
  InstancedBufferAttribute as Cn, DynamicDrawUsage as qi, DoubleSide as Me,
  MeshLambertMaterial as Xe, MeshDepthMaterial as In, RGBADepthPacking as gi,
  MeshBasicMaterial as Fi, Raycaster as Ar, DataTexture as zi, FloatType as nn,
  RGBAFormat as qe, CanvasTexture as Is, Sprite as As, SpriteMaterial as Bi,
  Scene as Oi, Fog as gr, HemisphereLight as Tr, DirectionalLight as Er,
  PerspectiveCamera as Ne, WebGLRenderer as Wa, PCFSoftShadowMap as Cr
} from 'three'
import {castle, foliage, equip} from './render/models.js'
import {Landscape, sculpt, sandLevel} from './render/landscape.js'
import {Daylight} from './render/daylight.js'
import {BattleEffects} from './render/effects.js'
import {Legions, strength, characterInk} from './render/legions.js'
import {March,CanopyMotion,gait} from './render/motion.js'
import {TerritoryWash,washShader} from './render/territory.js'
import {smoothTerrain} from './render/ground.js'
import {Construction,trackBuilding} from './render/construction.js'

(() => {
  let intro=MULTIPLAYER?null:prepareIntro(), battlefieldReady=false;
  const bgm = document.getElementById('bgm');
  let bgmStarted = false;
  const syncBgm = (paused) => {
    if (!bgm || !bgmStarted) return;
    if (paused) bgm.pause();
    else bgm.play().catch(() => {});
  };
  if (bgm && !MULTIPLAYER) {
    const unlockBgm = () => {
      if (bgmStarted) return;
      bgm.volume = 0.42;
      bgm.play().then(() => {
        bgmStarted = true;
      }).catch(() => {});
    };
    addEventListener('pointerdown', unlockBgm, {passive: true});
    addEventListener('keydown', unlockBgm, {passive: true});
    addEventListener('touchstart', unlockBgm, {passive: true});
  }
  var bx = [
      [28, 272],
      [51, 253],
      [80, 249],
      [91, 225],
      [103, 226],
      [114, 181],
      [145, 188],
      [155, 162],
      [170, 170],
      [198, 134],
      [216, 136],
      [234, 100],
      [254, 111],
      [265, 140],
      [296, 161],
      [303, 191],
      [331, 208],
      [342, 237],
      [384, 242],
      [400, 260],
      [432, 273],
      [455, 267],
      [476, 280],
      [514, 282],
      [547, 260],
      [578, 265],
      [610, 248],
      [628, 226],
      [669, 219],
      [699, 194],
      [720, 187],
      [738, 155],
      [704, 159],
      [702, 140],
      [718, 118],
      [746, 126],
      [757, 93],
      [771, 57],
      [758, 47],
      [783, 20],
      [812, 24],
      [833, 49],
      [848, 94],
      [873, 107],
      [895, 106],
      [917, 126],
      [957, 129],
      [988, 110],
      [982, 149],
      [960, 169],
      [964, 191],
      [941, 198],
      [936, 216],
      [913, 218],
      [925, 241],
      [901, 238],
      [872, 270],
      [846, 265],
      [814, 294],
      [792, 308],
      [804, 277],
      [797, 273],
      [776, 285],
      [763, 308],
      [741, 316],
      [747, 340],
      [763, 348],
      [790, 331],
      [821, 332],
      [801, 350],
      [788, 376],
      [756, 383],
      [780, 407],
      [797, 441],
      [816, 455],
      [800, 466],
      [809, 476],
      [790, 481],
      [800, 502],
      [783, 529],
      [780, 552],
      [758, 566],
      [744, 593],
      [721, 599],
      [706, 621],
      [680, 627],
      [666, 618],
      [653, 635],
      [623, 638],
      [600, 652],
      [595, 679],
      [583, 670],
      [586, 649],
      [568, 642],
      [549, 645],
      [531, 625],
      [505, 635],
      [496, 621],
      [475, 631],
      [461, 625],
      [447, 647],
      [422, 645],
      [420, 622],
      [391, 625],
      [397, 608],
      [378, 604],
      [389, 583],
      [367, 564],
      [381, 541],
      [359, 517],
      [348, 490],
      [317, 489],
      [294, 506],
      [269, 497],
      [257, 509],
      [240, 488],
      [223, 485],
      [210, 467],
      [188, 477],
      [173, 464],
      [154, 456],
      [121, 433],
      [102, 436],
      [111, 409],
      [93, 390],
      [100, 371],
      [76, 358],
      [86, 340],
      [56, 327],
      [54, 312],
      [37, 307],
    ],
    qa = [
      [
        [550, 702],
        [555, 694],
        [565, 689],
        [578, 684],
        [587, 684],
        [592, 689],
        [587, 696],
        [584, 705],
        [574, 712],
        [566, 718],
        [555, 714],
        [550, 709],
      ],
      [
        [790, 572],
        [796, 560],
        [802, 554],
        [807, 544],
        [816, 537],
        [824, 541],
        [821, 548],
        [821, 555],
        [814, 574],
        [805, 590],
        [805, 598],
        [800, 593],
        [798, 585],
        [792, 580],
      ],
    ],
    Ya = [
      ["舟山岛", 818, 486, 3],
      ["岱山岛", 820, 478, 2],
      ["朱家尖岛", 824, 490, 2],
      ["马祖列岛", 800, 524, 2],
      ["金门岛", 778, 562, 2],
      ["澎湖列岛", 784, 570, 3],
      ["望安岛", 781, 577, 1],
      ["七美屿", 779, 581, 1],
      ["绿岛", 821, 583, 1],
      ["兰屿", 820, 594, 2],
      ["钓鱼岛", 846, 530, 3],
      ["黄尾屿", 850, 524, 2],
      ["赤尾屿", 866, 524, 2],
      ["东沙岛", 734, 630, 2],
    ],
    Oc = [
      [
        [834, 550],
        [830, 570],
      ],
      [
        [820, 602],
        [808, 618],
      ],
      [
        [786, 652],
        [776, 670],
      ],
    ],
    Za = [
      [
        [279, 363],
        [301, 346],
        [345, 344],
        [374, 372],
        [401, 381],
        [427, 360],
        [433, 329],
        [452, 325],
        [455, 289],
        [491, 295],
        [515, 315],
        [528, 346],
        [542, 369],
        [589, 385],
        [621, 388],
        [649, 370],
        [685, 375],
        [722, 354],
        [763, 350],
      ],
      [
        [238, 395],
        [288, 407],
        [322, 434],
        [332, 484],
        [361, 516],
        [394, 501],
        [414, 479],
        [448, 471],
        [479, 475],
        [518, 461],
        [557, 479],
        [598, 477],
        [625, 490],
        [667, 477],
        [694, 455],
        [723, 444],
        [752, 445],
        [801, 455],
      ],
      [
        [492, 572],
        [524, 579],
        [547, 564],
        [589, 571],
        [625, 594],
        [667, 613],
      ],
    ],
    ne = 128,
    _i = 94,
    Ye = 8,
    bn = (i, t) => Math.floor(t / Ye) * ne + Math.floor(i / Ye),
    hf = (i) => ({ x: ((i % ne) + 0.5) * Ye, z: (Math.floor(i / ne) + 0.5) * Ye });
  function ks(i, t, e = bx) {
    let n = !1;
    for (let s = 0, r = e.length - 1; s < e.length; r = s++) {
      let [o, a] = e[s],
        [c, l] = e[r];
      a > t != l > t && i < ((c - o) * (t - a)) / (l - a) + o && (n = !n);
    }
    return n;
  }
  var fn = {
      kill: { coin: 40, wood: 20, ore: 8, points: 5, siege: 1.5, duration: 200, heal: 20, radius: 16 },
      conquest: { coin: 400, wood: 200, ore: 80, food: 200, stone: 80, points: 150 },
    },
    $a = {
      draft: { name: "募兵令", wood: 36, coin: 65, ore: 12, bonus: "军队训练双倍，攻城伤害 +50%" },
      march: { name: "神行令", wood: 18, coin: 35, ore: 12, bonus: "远行速度 +75%，攻城伤害 +50%" },
      siege: { name: "攻城令", wood: 18, coin: 35, ore: 12, bonus: "部队对建筑伤害三倍" },
    },
    Ja = 16 * 1024;
  var Bc = ["food", "wood", "stone", "ore", "coin"],
    ti = { food: "粮", wood: "木", stone: "石", ore: "铁", coin: "钱" },
    ei = {
      hq: "大本营",
      depot: "矿场",
      barracks: "校场",
      range: "弓坊",
      tower: "箭楼",
      farm: "农庄",
      mill: "风车",
      arsenal: "工坊",
      outpost: "哨站",
      town: "城镇中心",
      fort: "要塞",
      hut: "茅屋",
      house: "民宅",
      court: "庭院",
      lumber: "伐木场",
      quarry: "采石场",
      fish: "渔场",
      watermill: "水车",
      stable: "马厩",
      wall: "木墙",
      stonewall: "石墙",
      gate: "城门",
      ballista: "弩塔",
      stakes: "拒马",
      beacon: "烽火台",
      worker: "工人",
      guard: "刀盾兵",
      archer: "弓手",
      siege: "投石车",
      pike: "长枪兵",
      rider: "骑兵",
      heavy: "重甲兵",
      crossbow: "弩兵",
      engineer: "工程兵",
    },
    zc = [
      ["青龙", "#31dbb2"],
      ["玄武", "#559bff"],
      ["白鹤", "#e5f9f8"],
      ["苍狼", "#b399ff"],
      ["朱雀", "#ff5951"],
      ["雪豹", "#57d5ec"],
      ["白鹿", "#b5e167"],
      ["金乌", "#ffcf43"],
      ["黑熊", "#cc9066"],
      ["赤狐", "#ff8c38"],
      ["紫麟", "#f08ae5"],
      ["龙骧", "#fca1a8"],
      ["金鲤", "#edaf77"],
      ["云豹", "#95afff"],
      ["鸣蝉", "#52e373"],
      ["海东青", "#26b1ff"],
      ["墨蛟", "#7451ee"],
      ["银狼", "#a5c3d5"],
      ["丹凤", "#ff5b91"],
      ["青鸾", "#0eb9a2"],
    ].map(([i, t]) => ({ name: i, color: t })),
    Ze = {
      hq: { hp: 1350, trains: ["worker"], power: 5, reach: 30, root: !0, beds: 12, tax: 16 },
      depot: { cost: { wood: 16 }, hp: 350, build: 24, resource: "ore" },
      barracks: {
        cost: { wood: 26 },
        hp: 480,
        build: 30,
        trains: ["guard", "pike", "heavy", "engineer"],
        power: -1,
      },
      range: { cost: { wood: 24 }, hp: 350, build: 32, trains: ["archer", "crossbow"], power: -1 },
      tower: {
        cost: { wood: 20, stone: 8 },
        hp: 310,
        build: 32,
        reach: 8,
        range: 18,
        damage: 16,
        power: -2,
      },
      farm: { cost: { wood: 14 }, hp: 220, build: 22, resource: "food" },
      mill: { cost: { wood: 18 }, hp: 300, build: 26, power: 8 },
      arsenal: { cost: { wood: 32, stone: 12 }, hp: 450, build: 40, trains: ["siege"], power: -3 },
      outpost: { cost: { wood: 16 }, hp: 230, build: 20, reach: 18 },
      town: {
        cost: { wood: 55, stone: 24, coin: 48 },
        hp: 850,
        build: 54,
        reach: 28,
        root: !0,
        trains: ["worker"],
        beds: 8,
        tax: 10,
        power: 3,
      },
      fort: {
        cost: { wood: 30, stone: 36, ore: 12 },
        hp: 900,
        build: 50,
        reach: 22,
        power: -3,
        range: 19,
        damage: 24,
      },
      hut: { cost: { wood: 9 }, hp: 160, build: 15, beds: 4, tax: 4 },
      house: { cost: { wood: 16, stone: 4 }, hp: 260, build: 22, beds: 8, tax: 10 },
      court: { cost: { wood: 26, stone: 16, coin: 16 }, hp: 390, build: 32, beds: 16, tax: 24 },
      lumber: { cost: { wood: 10 }, hp: 230, build: 20, resource: "wood" },
      quarry: { cost: { wood: 12 }, hp: 320, build: 23, resource: "stone" },
      fish: { cost: { wood: 14 }, hp: 190, build: 20, resource: "food" },
      watermill: { cost: { wood: 20, stone: 6 }, hp: 340, build: 35, power: 14 },
      stable: { cost: { wood: 28, stone: 6 }, hp: 410, build: 30, trains: ["rider"], power: -1 },
      wall: { cost: { wood: 5 }, hp: 240, build: 9, barrier: !0 },
      stonewall: { cost: { stone: 9 }, hp: 530, build: 14, barrier: !0 },
      gate: { cost: { stone: 6, wood: 6 }, hp: 360, build: 13, barrier: !0 },
      ballista: {
        cost: { wood: 18, stone: 14, ore: 10 },
        hp: 320,
        build: 36,
        reach: 8,
        range: 21,
        damage: 32,
        power: -3,
      },
      stakes: { cost: { wood: 4 }, hp: 125, build: 8 },
      beacon: { cost: { wood: 10 }, hp: 165, build: 14 },
    },
    ni = {
      worker: { hp: 44, speed: 6.4, cost: { coin: 4 }, train: 16, range: 0, damage: 0 },
      guard: {
        hp: 112,
        speed: 6,
        cost: { coin: 9, wood: 3 },
        train: 24,
        range: 3.8,
        damage: 14,
        bonus: { archer: 1.4, crossbow: 1.4 },
      },
      archer: {
        hp: 55,
        speed: 5.8,
        cost: { wood: 6, coin: 10 },
        train: 28,
        range: 13,
        damage: 11,
        bonus: { pike: 1.9, heavy: 0.45, guard: 0.65 },
      },
      siege: {
        hp: 130,
        speed: 4,
        cost: { wood: 15, ore: 14, coin: 23 },
        train: 52,
        range: 25,
        damage: 19,
        demolition: 147,
        wage: 4,
      },
      pike: {
        hp: 88,
        speed: 5.8,
        cost: { wood: 5, coin: 9 },
        train: 23,
        range: 5,
        damage: 13,
        bonus: { rider: 3.5 },
      },
      rider: {
        hp: 106,
        speed: 11,
        cost: { ore: 4, coin: 15 },
        train: 32,
        range: 3.8,
        damage: 16,
        bonus: { archer: 2, crossbow: 2, siege: 2.5, worker: 2, pike: 0.6 },
        wage: 2,
      },
      heavy: {
        hp: 168,
        speed: 4.7,
        cost: { ore: 9, coin: 17 },
        train: 38,
        range: 3.9,
        damage: 21,
        bonus: { guard: 1.6, pike: 1.4 },
        wage: 2,
      },
      crossbow: {
        hp: 62,
        speed: 5,
        cost: { ore: 5, wood: 4, coin: 13 },
        train: 32,
        range: 14,
        damage: 16,
        bonus: { heavy: 2.6, rider: 0.55 },
      },
      engineer: { hp: 58, speed: 6.8, cost: { wood: 4, coin: 8 }, train: 20, range: 2.8, damage: 4 },
    },
    ji = Object.keys(ni),
    Un = Object.keys(Ze),
    bM = Un.filter((i) => i !== "hq"),
    He = (i, t) => (i.x - t.x) ** 2 + (i.z - t.z) ** 2;
  function Vs(i) {
    let t = i | 0;
    return () => ((t = (Math.imul(1664525, t) + 1013904223) | 0), (t >>> 0) / 4294967296);
  }
  var uf = (i) => zc.find((t) => t.name === i)?.color ?? "#c9b774",
    Ka = (i) => "hsl(" + Math.floor((i * 137.508) % 360) + ",78%,62%)";
  var Sn = ne * _i,
    sn = (i) => bn(i.x, i.z),
    kc = {
      plain: "平原",
      fertile: "沃土",
      forest: "森林",
      hill: "高地",
      mountain: "石山",
      bridge: "渡口",
      river: "河流",
      sea: "水域",
    },
    Hs = {
      plain: "#babc78",
      fertile: "#ebc64f",
      forest: "#267555",
      hill: "#c48b5f",
      mountain: "#777885",
      bridge: "#fbe7b0",
      river: "#3484ae",
    },
    we = Array(Sn).fill("sea"),
    ff = 4 * Ye,
    Vc = (i) => Number.isInteger(i) && i >= 0 && i < Sn && we[i] !== "sea",
    Nn = new Uint8Array(Sn),
    Sx = Array.from({ length: Sn }, () => []),
    vi = Array.from({ length: Sn }, (i, t) => hf(t));
  var df = [];
  for (let i of Za) {
    let t = 0;
    for (let e = 1; e < i.length; e++) {
      let [n, s] = i[e - 1],
        [r, o] = i[e],
        a = r - n,
        c = o - s,
        l = Math.ceil(Math.hypot(a, c));
      for (let h = 0; h < l; h++)
        df.push({ x: n + (a * h) / l, z: s + (c * h) / l, ford: Math.abs((t % 76) - 38) < 9 }), t++;
    }
  }
  var wx = Vs(8321);
  for (let [i, t] of vi.entries()) {
    if (!ks(t.x, t.z)) continue;
    let e = 20 ** 2,
      n = !1;
    for (let o of df) {
      let a = He(o, t);
      a < e && ((e = a), (n = o.ford));
    }
    let s = Math.sin(t.x / 24 + t.z / 36) + Math.sin(t.z / 17 - t.x / 55),
      r = wx();
    (we[i] =
      e <= 5.5 ** 2
        ? n
          ? "bridge"
          : "river"
        : e < 18 ** 2
          ? "fertile"
          : s > 1.66
            ? "mountain"
            : r < 0.24
              ? "forest"
              : r < 0.39 || s > 1.18
                ? "hill"
                : r < 0.45
                  ? "fertile"
                  : "plain"),
      (Nn[i] = +!["mountain", "river"].includes(we[i]));
  }
  for (let [i, t] of vi.entries())
    if (Nn[i])
      for (let e of [1, -1, ne, -ne, ne + 1, ne - 1, 1 - ne, -ne - 1]) {
        if (!Nn[i + e]) continue;
        let n = Math.sign(e);
        (Math.abs(e) > 1 && Math.abs(e) !== ne && (!Nn[i + n] || !Nn[i + n * ne])) || Sx[i].push(i + e);
      }
  var Hc = (i) => i.x >= 0 && i.z >= 0 && i.x < 1024 && i.z < 752 && !!Nn[sn(i)];
  var Tx = `
uniform sampler2D provinces;
uniform sampler2D resources;
uniform bool showInfluence;
uniform bool showResources;
uniform float overview;
uniform float paperDusk;
uniform float density;
varying vec2 groundPoint;
${washShader}
vec4 sampleLand(vec2 cell){
  return texelFetch(provinces,clamp(ivec2(cell),ivec2(0),ivec2(127,93)),0);
}
vec3 markTerritory(vec3 base){
  vec2 pos=groundPoint/8.;
  vec2 cell=floor(pos);
  vec2 local=fract(pos);
  vec2 footprint=max(fwidth(pos)/density,vec2(.0001));
  vec4 state=sampleLand(cell);
  float owner=abs(state.a);
  float light=clamp(dot(base,vec3(.21,.72,.07)),0.,1.);
  if(overview>0.&&!showResources){
    float fiber=paperFibers(groundPoint*.2);
    float hill=smoothstep(7.,27.,stonePoint.y+fiber*2.);
    float flank=clamp(.6*facingAxis.x+.9*facingAxis.z,0.,1.);
    float line=abs(fract(stonePoint.y*.145+fiber*.08)-.5);
    float contour=(1.-smoothstep(.0,.105,line))*smoothstep(6.,19.,stonePoint.y);
    vec3 rice=vec3(.63,.464,.248)+.064*(fiber-.5);
    vec3 forest=mix(vec3(.35,.39,.217),vec3(.53,.477,.244),paperFibers(pos*.34));
    vec3 chart=mix(rice,forest,.34+.29*paperFibers(pos*.49));
    chart=mix(chart,vec3(.21,.32,.29),hill*(.33+.57*flank));
    chart*=(1.-.32*contour-.14*flank)*(1.-.32*paperDusk);
    base=mix(base,chart,overview);
    light=mix(light,.66,overview);
  }
  if(showResources){
    vec4 deposit=texelFetch(resources,ivec2(cell),0);
    base=mix(base,deposit.rgb,.72);
    base=mix(vec3(.077,.049,.031),base,deposit.a);
    if(deposit.a==0.){
      vec2 center=abs(local-.5);
      float stroke=max(abs(center.x-center.y)-.052,max(center.x,center.y)-.28);
      float feather=clamp(max(footprint.x,footprint.y)*.5,.008,.12);
      base=mix(vec3(1.,.55,.22),base,smoothstep(-feather,feather,stroke));
    }
    if(min(local.x,local.y)<.028)base*=.68;
  }
  if(!showInfluence)return base;
  if(owner<1.)return showResources?base:wetColor(base,base,vec3(.19,.23,.24),pos,light);
  vec2 edge=min(local,1.-local)/footprint;
  vec2 side=step(vec2(.5),local)*2.-1.;
  bool edgeX=owner!=abs(sampleLand(cell+vec2(side.x,0.)).a);
  bool edgeZ=owner!=abs(sampleLand(cell+vec2(0.,side.y)).a);
  float border=min(edgeX?edge.x:100.,edgeZ?edge.y:100.);
  vec3 pigment=max(vec3(.008),state.rgb*1.12-vec3(.062));
  vec3 relief=pigment*mix(.35+.69*light,.80+.26*light,overview);
  vec3 painted=mix(base,relief*(1.-.16*overview*paperDusk),showResources?.13:mix(.115,.64,overview));
  if(state.a<0.){
    float stripe=step(.55,fract((gl_FragCoord.x+gl_FragCoord.y)/(8.*density)));
    painted*=.48+.46*stripe;
  }
  if(!showResources)painted=wetColor(base,painted,pigment,pos,light);
  float width=min(mix(1.55,2.65,overview),.4/max(footprint.x,footprint.y));
  vec3 trim=mix(pigment,vec3(1.,.86,.57),.38+.11*overview);
  if(showResources)painted=mix(pigment,painted,smoothstep(width,width+4.,border));
  painted=mix(painted,trim,1.-smoothstep(width-.65,width+.3,border));
  return mix(vec3(.009,.006,.004),painted,smoothstep(.28,.81,border/width));
}
`,
    ja = class {
      constructor() {
        this.wash=new TerritoryWash();
        this.data = new Float32Array(Sn * 4);
        let t = new Uint8Array(Sn * 4);
        for (let [e, n] of we.entries()) {
          let s = new Ct(Hs[n] ?? "#436558");
          t.set([s.r * 255, s.g * 255, s.b * 255, 255], e * 4);
        }
        (this.owners = new Int32Array(Sn)),
          (this.uniforms = {
            ...this.wash.uniforms,
            provinces: { value: new zi(this.data, ne, _i, qe, nn) },
            resources: { value: new zi(t, ne, _i) },
            showInfluence: { value: !0 },
            showResources: { value: !1 },
            overview: { value: 0 },
            paperDusk: { value: 0 },
            density: { value: 1 },
          }),
          (this.uniforms.resources.value.needsUpdate = !0),
          (this.uniforms.provinces.value.needsUpdate = !0);
      }
      get visible() {
        return this.uniforms.showInfluence.value;
      }
      set visible(t) {
        this.uniforms.showInfluence.value = t;
      }
      get resources() {
        return this.uniforms.showResources.value;
      }
      set resources(t) {
        this.uniforms.showResources.value = t;
      }
      setYields(t) {
        let e = this.uniforms.resources.value,
          n = e.image.data;
        for (let s = 3; s < n.length; s += 4) n[s] = 255;
        for (let [s, r] of t) n[s * 4 + 3] = Math.round((255 * r) / 4);
        e.needsUpdate = !0;
      }
      yieldPercent(t) {
        return Math.round((this.uniforms.resources.value.image.data[t * 4 + 3] * 100) / 255);
      }
      attach(t) {
        t.onBeforeCompile = (e) => {
          Object.assign(e.uniforms, this.uniforms),
            (e.vertexShader =
              `varying vec2 groundPoint;
` +
              e.vertexShader.replace(
                "#include <begin_vertex>",
                `#include <begin_vertex>
groundPoint=position.xz;`,
              )),
            (e.fragmentShader =
              Tx +
              e.fragmentShader.replace(
                "#include <opaque_fragment>",
                `outgoingLight=markTerritory(outgoingLight);
#include <opaque_fragment>`,
              ));
        };
      }
      update({ overlay: t, changes: e }, n) {
        if (t) {
          this.wash.reset();
          this.owners.fill(0), this.data.fill(0);
          for (let s = 0; s < t.length; s += 2) this.apply(t[s], t[s + 1], n);
        }
        if(e)this.wash.expand(e,this.owners,this.data);
        if (e) for (let s = 0; s < e.length; s += 2) this.apply(e[s], e[s + 1], n);
        this.uniforms.provinces.value.needsUpdate = !0;
      }
      apply(t, e, n) {
        this.owners[t] = e;
        let s = n.get(Math.abs(e));
        this.data.set(s ? [s.r, s.g, s.b, e] : [0, 0, 0, 0], t * 4);
      }
    };
  function pf(i, t, e) {
    let n = document.createElement("canvas"),
      s = n.getContext("2d"),
      r = '600 28px system-ui,"Microsoft YaHei",sans-serif';
    (s.font = r),
      (n.width = Math.ceil(s.measureText(i).width) + 48),
      (n.height = 48),
      s.scale(2, 2),
      s.beginPath(),
      s.roundRect(1, 1, n.width / 2 - 2, 22, 1),
      (s.fillStyle = "#fff2d2fa"),
      s.fill(),
      (s.strokeStyle = "#60482d"),
      (s.lineWidth = 1),
      s.stroke(),
      (s.fillStyle = t),
      s.beginPath(),
      s.moveTo(5, 6),
      s.lineTo(14, 6),
      s.lineTo(14, 18),
      s.lineTo(9.5, 15),
      s.lineTo(5, 18),
      s.fill(),
      (s.fillStyle = "#292820"),
      (s.font = 'bold 14px KaiTi,SimSun,serif'),
      (s.textBaseline = "middle"),
      s.fillText(i, 18, 12.5);
    let o = new Is(n);
    (o.colorSpace = Ue), (o.minFilter = Qe), (o.generateMipmaps = !1);
    let a = new As(new Bi({ map: o, depthTest: !1, depthWrite: !1, sizeAttenuation: !1, fog: !1 }));
    return (a.userData = { bot: e, aspect: n.width / n.height }), (a.renderOrder = 5), a;
  }
  function mf(i, t, e) {
    let n = document.createElement("canvas");
    (n.width = 440), (n.height = 100);
    let s = n.getContext("2d");
    (s.fillStyle = e),
      s.beginPath(),
      s.moveTo(0, 0),
      s.lineTo(80, 0),
      s.lineTo(80, 99),
      s.lineTo(40, 81),
      s.lineTo(0, 99),
      s.fill(),
      (s.fillStyle = "#112925"),
      (s.font = "bold 52px serif"),
      s.fillText(t.at(-1), 14, 61),
      (s.fillStyle = "#222620ed"),
      s.fillRect(80, 8, 360, 66),
      (s.fillStyle = "#fff5d9"),
      (s.font = "bold 38px KaiTi,SimSun,serif"),
      s.fillText(i, 99, 54, 325);
    let r = new Is(n);
    r.colorSpace = Ue;
    let o = new As(new Bi({ map: r, depthWrite: !1, depthTest: !1, sizeAttenuation: !1 }));
    return o.layers.set(1), o.center.set(0.09, 0), (o.renderOrder = 5), o;
  }
  function xf(i, t = !1) {
    let e = i[0].index !== null,
      n = new Set(Object.keys(i[0].attributes)),
      s = new Set(Object.keys(i[0].morphAttributes)),
      r = {},
      o = {},
      a = i[0].morphTargetsRelative,
      c = new xe(),
      l = 0;
    for (let h = 0; h < i.length; ++h) {
      let f = i[h],
        u = 0;
      if (e !== (f.index !== null))
        return (
          console.error(
            "THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " +
              h +
              ". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.",
          ),
          null
        );
      for (let d in f.attributes) {
        if (!n.has(d))
          return (
            console.error(
              "THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " +
                h +
                '. All geometries must have compatible attributes; make sure "' +
                d +
                '" attribute exists among all geometries, or in none of them.',
            ),
            null
          );
        r[d] === void 0 && (r[d] = []), r[d].push(f.attributes[d]), u++;
      }
      if (u !== n.size)
        return (
          console.error(
            "THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " +
              h +
              ". Make sure all geometries have the same number of attributes.",
          ),
          null
        );
      if (a !== f.morphTargetsRelative)
        return (
          console.error(
            "THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " +
              h +
              ". .morphTargetsRelative must be consistent throughout all geometries.",
          ),
          null
        );
      for (let d in f.morphAttributes) {
        if (!s.has(d))
          return (
            console.error(
              "THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " +
                h +
                ".  .morphAttributes must be consistent throughout all geometries.",
            ),
            null
          );
        o[d] === void 0 && (o[d] = []), o[d].push(f.morphAttributes[d]);
      }
      if (t) {
        let d;
        if (e) d = f.index.count;
        else if (f.attributes.position !== void 0) d = f.attributes.position.count;
        else
          return (
            console.error(
              "THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " +
                h +
                ". The geometry must have either an index or a position attribute",
            ),
            null
          );
        c.addGroup(l, d, h), (l += d);
      }
    }
    if (e) {
      let h = 0,
        f = [];
      for (let u = 0; u < i.length; ++u) {
        let d = i[u].index;
        for (let x = 0; x < d.count; ++x) f.push(d.getX(x) + h);
        h += i[u].attributes.position.count;
      }
      c.setIndex(f);
    }
    for (let h in r) {
      let f = gf(r[h]);
      if (!f)
        return (
          console.error(
            "THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " +
              h +
              " attribute.",
          ),
          null
        );
      c.setAttribute(h, f);
    }
    for (let h in o) {
      let f = o[h][0].length;
      if (f === 0) break;
      (c.morphAttributes = c.morphAttributes || {}), (c.morphAttributes[h] = []);
      for (let u = 0; u < f; ++u) {
        let d = [];
        for (let g = 0; g < o[h].length; ++g) d.push(o[h][g][u]);
        let x = gf(d);
        if (!x)
          return (
            console.error(
              "THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " +
                h +
                " morphAttribute.",
            ),
            null
          );
        c.morphAttributes[h].push(x);
      }
    }
    return c;
  }
  function gf(i) {
    let t,
      e,
      n,
      s = -1,
      r = 0;
    for (let l = 0; l < i.length; ++l) {
      let h = i[l];
      if ((t === void 0 && (t = h.array.constructor), t !== h.array.constructor))
        return (
          console.error(
            "THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.",
          ),
          null
        );
      if ((e === void 0 && (e = h.itemSize), e !== h.itemSize))
        return (
          console.error(
            "THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.",
          ),
          null
        );
      if ((n === void 0 && (n = h.normalized), n !== h.normalized))
        return (
          console.error(
            "THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.",
          ),
          null
        );
      if ((s === -1 && (s = h.gpuType), s !== h.gpuType))
        return (
          console.error(
            "THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.",
          ),
          null
        );
      r += h.count * e;
    }
    let o = new t(r),
      a = new pe(o, e, n),
      c = 0;
    for (let l = 0; l < i.length; ++l) {
      let h = i[l];
      if (h.isInterleavedBufferAttribute) {
        let f = c / e;
        for (let u = 0, d = h.count; u < d; u++)
          for (let x = 0; x < e; x++) {
            let g = h.getComponent(u, x);
            a.setComponent(u + f, x, g);
          }
      } else o.set(h.array, c);
      c += h.count * e;
    }
    return s !== void 0 && (a.gpuType = s), a;
  }
  var Te = { tree: 1, grass: 2, crop: 3, flag: 4, lantern: 5, flame: 6, sail: 7, wheel: 8 },
    Ex = `
attribute vec3 motion;
uniform float motionTime;
uniform float windStrength;
uniform vec3 viewer;

void animatePart(inout vec3 point,inout vec3 facing){
  if(motion.x==0.)return;
  vec2 origin=instanceMatrix[3].xz;
  float phase=dot(origin,vec2(.17,.11));
  float angle=0.;
  if(motion.x==${Te.sail}.||motion.x==${Te.wheel}.){
    float speed=motion.x==${Te.sail}. ? -.58 : .78;
    angle=phase+motionTime*speed+.035*sin(motionTime*1.7+phase);
  }else{
    if(windStrength==0.)return;
    float gust=windStrength*(.72*sin(motionTime*1.92-phase)+.38*sin(motionTime*3.1-phase*2.7));
    if(motion.x==${Te.tree}.){
      vec3 distanceToEye=viewer-instanceMatrix[3].xyz;
      float clearView=(1.-smoothstep(6.,14.,distanceToEye.z))*
        (1.-smoothstep(4.,11.,abs(distanceToEye.x)))*
        (1.-smoothstep(6.,12.,distanceToEye.y));
      point*=1.-clearView*.84;
      float height=max(0.,point.y-.26);
      point.xz+=vec2(.023,.012)*height*height*gust;
      facing.y-=height*gust*dot(facing.xz,vec2(.046,.024));
      return;
    }
    if(motion.x==${Te.grass}.||motion.x==${Te.crop}.){
      float ripple=sin(motionTime*4.1-phase-dot(point.xz,vec2(1.25,.45)));
      point.xz+=vec2(1.,.39)*max(0.,point.y-motion.y)*(gust+.45*ripple*windStrength)*motion.z;
      return;
    }
    if(motion.x==${Te.flag}.){
      float along=clamp((point.x-motion.y)/motion.z,0.,1.);
      float wave=motionTime*5.-phase-along*4.8;
      float fold=windStrength*along*motion.z;
      point.z+=fold*(.19*sin(wave)+.11*gust);
      point.y+=fold*(.065*cos(wave)-.06);
      point.x-=fold*.075;
      facing.x-=facing.z*.19*windStrength*(sin(wave)-4.8*along*cos(wave));
      return;
    }
    if(motion.x==${Te.flame}.){
      float tip=max(0.,point.y-motion.y);
      point.x+=tip*(.12*gust+.055*windStrength*sin(phase+motionTime*12.));
      point.y+=tip*.12*windStrength*sin(phase+motionTime*9.);
      return;
    }
    if(motion.x==${Te.lantern}.)angle=.29*gust+.1*windStrength*sin(3.7*motionTime+motion.y+phase);
  }
  mat2 spin=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  point.xy=motion.yz+spin*(point.xy-motion.yz);
  facing.xy=spin*facing.xy;
}`,
    tl = class {
      constructor() {
        (this.time = { value: 0 }),
          (this.viewer = { value: new L() }),
          (this.strength = { value: 0 }),
          (this.buildings = new Xe({ vertexColors: !0, side: Me })),
          (this.plants = new Xe({ vertexColors: !0 })),
          (this.depth = new In({ depthPacking: gi }));
        for (let t of [this.buildings, this.plants, this.depth])
          t.onBeforeCompile = (e) => {
            (e.uniforms.motionTime = this.time),
              (e.uniforms.viewer = this.viewer),
              (e.uniforms.windStrength = this.strength),
              (e.vertexShader =
                Ex +
                `
` +
                e.vertexShader
                  .replace(
                    "#include <uv_vertex>",
                    `#include <uv_vertex>
            vec3 moved=position, facing=normal;
            animatePart(moved,facing);`,
                  )
                  .replace(
                    "#include <beginnormal_vertex>",
                    `#include <beginnormal_vertex>
objectNormal=facing;`,
                  )
                  .replace("#include <begin_vertex>", "vec3 transformed=moved;")
                  .replace(
                    "#include <color_vertex>",
                    `#include <color_vertex>
if(color.b<.97)vColor.rgb=color.rgb;`,
                  ));
          };
      }
      update(t, e) {
        let n = Math.min(100, t - (this.previous ?? t));
        (this.previous = t),
          (this.strength.value = 1 - Mn.smoothstep(e, 90, 175)),
          (this.time.value += n * 0.001 * this.strength.value);
      }
    };
  var kt = {
      foreleg: 4,
      hindleg: 5,
      wheel: 6,
      arm: 7,
      rider: 8,
      lance: 9,
      bow: 10,
      string: 11,
      draw: 12,
      crossbow: 13,
      blade: 14,
      pike: 15,
      helmet: 16,
      tool: 17,
      shield: 19,
    },
    Ax = `
attribute float limb;
attribute vec4 pose;
attribute vec4 spring;
attribute vec4 gesture;
mat2 rotation2D(float angle){
  float cosine=cos(angle),sine=sin(angle);
  return mat2(cosine,sine,-sine,cosine);
}
void animateSoldier(inout vec3 point,inout vec3 facing){
  float part=abs(limb),stride=pose.x,attack=pose.w;
  float idle=gesture.x,delay=gesture.y,work=gesture.z,load=gesture.w;
  float angle=0.;
  vec2 pivot=vec2(0.);
  if(part==${kt.wheel}.){
    pivot=vec2(.58,sign(limb)*.93);
    angle=stride;
  }else if(part==${kt.arm}.){
    pivot=vec2(2.04,0.);
    angle=attack*1.22;
  }else if(part==${kt.foreleg}.||part==${kt.hindleg}.){
    pivot=vec2(.99,part==${kt.foreleg}. ? .59 : -.59);
    float beat=stride*sign(limb);
    angle=beat*.79;
    point.y+=.17*max(0.,beat);
  }else if(part==${kt.rider}.||part==${kt.lance}.){
    pivot=vec2(1.67,-.12);
    angle=.128*stride+.19*attack;
    point.y+=abs(stride)*.15+.08*delay;
    if(part==${kt.lance}.)angle+=.85*attack;
  }else if(part==1.){
    pivot=vec2(.4,0.);
    float kick=-stride*sign(limb);
    angle=kick*1.04+sign(limb)*attack*.39;
    point.y+=.12*max(0.,kick);
    point.z-=sign(limb)*attack*.21;
  }else if(part==${kt.helmet}.){
    point.y+=.125*delay;
    point.x+=idle*.044;
  }else if(part==${kt.tool}.){
    pivot=vec2(1.16,.06);
    angle=-stride*.37-load*.53+work*.91;
  }else if(part==${kt.shield}.){
    pivot=vec2(1.16,.04);
    angle=stride*.35+idle*.074-attack*.22;
  }else if(part==2.||part==${kt.blade}.||part==${kt.pike}.){
    pivot=vec2(1.16,0.);
    angle=(part==2. ? sign(limb) : -1.)*(stride*.63+.18*idle);
    if(part==2.)angle-=attack*(limb<0. ? 1.04 : -.36)+load*.64+work*.77;
    if(part==${kt.blade}.)angle+=attack*1.34;
    if(part==${kt.pike}.)angle+=attack*1.09;
    if(part!=2.)point.z+=attack*.42;
  }else if(part==${kt.bow}.||part==${kt.string}.||part==${kt.draw}.||part==${kt.crossbow}.){
    float draw=max(0.,-attack);
    if(part==${kt.draw}.){
      pivot=vec2(1.16,0.);
      angle=sign(limb)*(stride*.48+idle*.13)-draw*(limb<0. ? 1.55 : .71);
      point.z+=draw*(limb<0. ? .27 : -.18);
    }else{
      point.z+=draw*.36-max(0.,attack)*.14;
      point.y+=draw*.17;
      if(part==${kt.string}.)point.z-=draw*.48*max(0.,1.-abs(point.y-1.27)*1.3);
    }
  }
  if(angle!=0.){
    mat2 spin=rotation2D(angle);
    point.yz=pivot+spin*(point.yz-pivot);
    facing.yz=spin*facing.yz;
  }
  if(attack!=0.&&part!=1.&&part!=${kt.wheel}.){
    mat2 twist=rotation2D(attack*.31);
    point.xz=twist*point.xz;
    facing.xz=twist*facing.xz;
  }
  if(pose.y!=0.){
    mat2 lean=rotation2D(pose.y);
    point.yz=lean*point.yz;
    facing.yz=lean*facing.yz;
  }
  float tilt=pose.z+spring.z;
  if(tilt!=0.){
    mat2 bank=rotation2D(-tilt);
    point.xy=bank*point.xy;
    facing.xy=bank*facing.xy;
  }
  float stretch=spring.y;
  point.xz*=1.5-.5*stretch;
  point.y=point.y*stretch+spring.x;
  facing.y/=max(.5,stretch);
  point.z+=spring.w;
}
`;
  function _f(night) {
    let i = new Xe({ vertexColors: !0, side: Me }),
      t = new In({ depthPacking: gi });
    return (
      (i.onBeforeCompile = t.onBeforeCompile =
        (e) => {
          e.vertexShader =
            Ax +
            e.vertexShader
              .replace(
                "#include <uv_vertex>",
                `#include <uv_vertex>
vec3 moved=position, facing=normal;
animateSoldier(moved,facing);`,
              )
              .replace(
                "#include <beginnormal_vertex>",
                `#include <beginnormal_vertex>
objectNormal=facing;`,
              )
              .replace("#include <begin_vertex>", "vec3 transformed=moved;")
              .replace(
                "#include <color_vertex>",
                `#include <color_vertex>
if(color.b<.97){vColor.rgb=color.rgb;}`,
              );
          characterInk(e,night);
        }),
      { material: i, depth: t }
    );
  }
  function Cx(i) {
    return i <= -200 || i >= 260
      ? 0
      : i < -65
        ? -Math.sin(((i + 200) * Math.PI) / 270)
        : i < 45
          ? -Math.cos(((i + 65) * Math.PI) / 110)
          : 0.5 + 0.5 * Math.cos(((i - 45) * Math.PI) / 215);
  }
  function drawMember(view, unit, scale, now, east=unit.x, south=unit.z, member=0, row=0) {
    const {kind,weight,attack}=unit;
    const mesh=view.models[kind];
    if(mesh.count>=mesh.instanceMatrix.count)return;
    const detail=1-Mn.smoothstep(view.span,95,210);
    const siege=kind==='siege',horse=kind==='rider';
    const motion=view.march.sample(unit,now);
    const reaction=view.effects.reactions.get(unit);
    const age=reaction?now-reaction.time:Infinity;
    const frozen=reaction&&age<reaction.hold;
    const impact=reaction?Math.exp(-Math.max(0,age-reaction.hold)/93)*Math.cos(Math.max(0,age-reaction.hold)*.031):0;
    const phase=(frozen?reaction.phase:unit.phase)+row*.33+Math.sin(member*4.1)*.49;
    const step=siege?unit.phase:Math.sin(phase)*weight;
    const swing=attack?detail*Cx(view.locomotion.time-attack.from-row*17):0;
    const worker=kind==='worker'||kind==='engineer';
    const work=worker?(1-weight)*Math.sin(now*.0077+unit.id)*detail:0;
    const ranged=kind==='archer'||kind==='crossbow';
    const lean=siege?0:detail*(weight*(horse?.063:.098)+swing*(ranged?-.16:.156)+motion.brake*.12+.18*Math.max(0,work));
    const bank=siege?0:detail*unit.bank*weight*(horse?.172:.12);
    const clock=now*.001+unit.id+member*.79;
    const glance=(1-weight)*Math.pow(Math.max(0,Math.sin(clock*.81)),12)*Math.sin(clock*4)*.25;
    mesh.geometry.attributes.pose.setXYZW(mesh.count,step,lean,bank,swing);
    mesh.geometry.attributes.gesture.setXYZW(mesh.count,detail*(1-weight)*Math.sin(clock*3.75),
      detail*weight*Math.sin(2*phase-1.18),work,worker?weight:0);
    gait(mesh.geometry.attributes.spring,mesh.count,kind,phase,weight,clock,motion.brake,swing,impact);
    view.draw(kind,east,south,scale,unit.owner,0,unit.heading+(siege||attack?0:glance));
  }
  function Gs({ unit: i = !1, defaultPart: t = null } = {}) {
    let e = [];
    function n(o, a, c, l, h, f = 0, u = t) {
      let d = o.index ? o.toNonIndexed() : o;
      d.rotateZ(f), d.translate(c, l, h), d.deleteAttribute("uv");
      let x = new Ct(a),
        g = new Float32Array(d.attributes.position.count * 3);
      for (let p = 0; p < g.length; p += 3) x.toArray(g, p);
      if ((d.setAttribute("color", new pe(g, 3)), i))
        d.setAttribute("limb", new pe(new Float32Array(d.attributes.position.count).fill(u ?? 0), 1));
      else {
        let p = new Float32Array(g.length);
        if (u) for (let m = 0; m < p.length; m += 3) p.set(u, m);
        d.setAttribute("motion", new pe(p, 3));
      }
      e.push(d);
    }
    return {
      box: (o, a, c, l, h, f, u, d = 0, x) => n(new tn(h, f, u), o, a, c, l, d, x),
      cone: (o, a, c, l, h, f, u, d = 7) => n(new Rn(h, f, u, d), o, a, c, l),
      add: n,
      finish: () => xf(e),
    };
  }
  function Mf(i) {
    const {box,add:e,finish:n}=Gs({unit:true});
    const infantry=i!=="rider"&&i!=="siege";
    const t=(paint,east,up,south,width,height,depth,angle,part)=>{
      if(infantry&&part==null&&up>=1.82)part=kt.helmet;
      if(infantry&&part==null&&east<-.58&&south>.2)part=kt.shield;
      box(paint,east,up,south,width,height,depth,angle,part);
    };
    let s = "#283439",
      r = "#e9b251",
      o = "#ffd8a1";
    equip(i,t,kt);
    if (i === "rider") {
      for (let a of [-1, 1])
        for (let c of [-1, 1])
          t(
            "#643928",
            0.32 * a,
            0.46,
            0.59 * c,
            0.24,
            1.08,
            0.25,
            0,
            a * c * (c > 0 ? kt.foreleg : kt.hindleg),
          );
      return (
        t("#905236", 0, 1.2, 0, 1.05, 0.95, 2.21),
        t("#4f3029", 0, 1.62, -0.06, 1.09, 0.2, 0.86),
        t("#905236", 0, 1.8, 1, 0.64, 1.13, 0.72),
        t("#cf8854", 0, 2.29, 1.29, 0.68, 0.61, 1.02),
        t("#ffffff", 0, 2.13, -0.23, 0.86, 0.95, 0.57, 0, kt.rider),
        t(o, 0, 2.9, -0.23, 0.8, 0.68, 0.7, 0, kt.rider),
        t(s, 0, 3.26, -0.23, 1.01, 0.31, 0.83, 0, kt.rider),
        t(r, 0.61, 2.51, 0.3, 0.09, 2.83, 0.13, -0.19, kt.lance),
        n()
      );
    }
    if (i === "siege") {
      t("#884b2d", 0, 0.73, 0, 1.94, 0.41, 2.85);
      for (let a of [-1, 1]) {
        for (let c of [-1, 1]) {
          let l = new Rn(0.58, 0.58, 0.26, 9);
          e(l.rotateZ(Math.PI / 2), s, a * 1.02, 0.58, c * 0.93, 0, c * kt.wheel),
            t(r, a * 1.18, 0.58, c * 0.93, 0.13, 0.37, 0.37, 0, c * kt.wheel),
            t("#a57846", a * 1.16, 0.58, c * 0.93, 0.08, 0.97, 0.1, 0, c * kt.wheel);
        }
        t("#ffffff", a * 0.74, 1.41, 0, 0.23, 1.26, 0.36);
      }
      return (
        t(r, 0, 2.01, 0, 1.97, 0.15, 0.29),
        e(new tn(0.28, 0.26, 3.25).rotateX(0.77), "#632f21", 0, 2.04, 0, 0, kt.arm),
        t("#a57846", 0, 3.19, -1.17, 1, 0.22, 0.88, 0, kt.arm),
        e(new Ps(0.44), s, 0, 3.53, -1.17, 0, kt.arm),
        n()
      );
    }
    for (let a of [-1, 1]) {
      t(s, a * 0.195, 0.154, 0, 0.32, 0.31, 0.45, 0, a),
        t("#56382a", a * 0.195, 0.105, 0.105, 0.32, 0.18, 0.39, 0, a);
      let c = i === "archer" || i === "crossbow" ? kt.draw : 2;
      t("#ffffff", a * 0.48, 0.91, 0, 0.27, 0.55, 0.44, 0, -a * c),
        t(o, a * 0.5, 0.64, 0.13, 0.24, 0.26, 0.25, 0, -a * c),
        i !== "worker" && t("#455962", a * 0.49, 1.15, 0, 0.35, 0.23, 0.51);
    }
    if (i !== "worker" && i !== "engineer") {
      const ranged = i === "archer" || i === "crossbow";
      t(ranged?"#533e33":"#374855",0,2,0,1.24,.35,1.09);
      t(s,0,2.21,-.03,.89,.18,.82);
      t(ranged?"#ffffff":r,0,1.85,0,1.33,.092,1.14);
    }
    t("#ffffff", 0, 0.79, 0, 0.78, 0.98, 0.54),
      t(s, 0, 0.72, 0, 0.86, 0.145, 0.63),
      t(r, 0, 0.72, 0.341, 0.16, 0.12, 0.06),
      t("#fff1c9", 0, 1.13, 0.283, 0.58, 0.12, 0.06),
      t(o, 0, 1.56, 0, 1.08, .88, .81),
      t(s, 0, 1.87, -0.06, .94, .24, .77),
      t(s, 0, 1.57, -0.355, 0.98, 0.52, 0.21);
    for (let a of [-1, 1])
      t(s, a * 0.219, 1.56, 0.409, 0.091, 0.169, 0.046),
        t(s, a * 0.225, 1.707, 0.409, 0.21, 0.055, 0.052, a * 0.16),
        t("#e78057", a * 0.321, 1.439, 0.407, 0.157, 0.064, 0.03),
        t(s, a * 0.468, 1.715, 0.212, 0.1, 0.34, 0.37);
    if (i === "engineer")
      t("#e3aa51", 0, 2.05, 0, 1.24, 0.31, 0.96),
        t("#b37539", 0.7, 1.3, 0.29, 0.15, 1.52, 0.16, -0.19,kt.tool),
        t(s, 0.83, 2.01, 0.3, 0.77, 0.43, 0.35, -0.19,kt.tool);
    else if (i === "pike")
      t("#674125", 0.72, 1.59, 0.29, 0.12, 3.33, 0.14, -0.13, kt.pike),
        e(new Vi(0.18, 0.77, 5), "#a8b9ba", 0.95, 3.46, 0.29, 0, kt.pike);
    else if (i === "crossbow")
      t("#946034", 0, 1.11, 0.71, 1.5, 0.16, 0.18, 0, kt.crossbow),
        t(s, 0, 1.19, 0.72, 0.16, 0.14, 1.6, 0, kt.crossbow);
    else if (i === "worker")
      e(new Rn(.12,.84,.49,12),"#ce9854",0,2.21,0,0,kt.helmet),
        t("#8f542d", 0, 0.94, -0.415, 0.78, 0.66, 0.34),
        t("#d28f42", 0, 1.22, -0.423, 0.83, 0.1, 0.38),
        t("#986138", 0.71, 1.12, 0.19, 0.09, 1.39, 0.12, -0.22,kt.tool),
        t("#798b92", 0.87, 1.77, 0.19, 0.69, 0.15, 0.18, -0.22,kt.tool);
    else if (i === "guard" || i === "heavy")
      i === "heavy" &&
        (t("#596778", 0, 1.12, 0, 1.18, 0.62, 0.66), t("#394b5b", -0.7, 1.02, 0.57, 0.85, 1.26, 0.27)),
        t("#ffffff", 0, 2.38, -0.06, .23, .37, .24),
        t("#e3eff1", 0.84, 1.29, 0.29, 0.17, 1.18, 0.13, -0.29, kt.blade),
        t("#ebb14b", 0.66, 0.799, 0.29, 0.47, 0.11, 0.18, -0.29, kt.blade),
        t("#754b34", -0.62, 0.91, 0.32, 0.57, 0.79, 0.18),
        t(r, -0.62, 0.91, 0.43, 0.22, 0.21, 0.05);
    else {
      t(s, 0, 2.21, -0.13, 0.37, 0.27, 0.34), t("#ffffff", 0, 1.87, 0, 1.08, 0.17, 0.94);
      for (let a of [-1, 1])
        t("#8c5030", 0.76, 1.1 + a * 0.39, 0, 0.13, 0.91, 0.14, a * 0.5, kt.bow),
          t("#efe4c4", 0.554, 1.1 + a * 0.39, 0, 0.025, 0.8, 0.02, 0, kt.string),
          t("#f4d484", a * 0.17, 1.26, -0.48, 0.09, 1.35, 0.09);
      t("#85502e", 0, 0.91, -0.45, 0.57, 0.91, 0.29);
    }
    return n();
  }
  function bf() {
    let { box: i, finish: t } = Gs();
    i("#807568", 0, -0.35, 0, 3.4, 1.35, 2.6);
    for (let e = 0; e < 6; e++) {
      let n = ((e % 3) - 1) * 1.02,
        s = e < 3 ? -0.57 : 0.54,
        r = e === 1 ? 3.18 : e % 2 ? 1.16 : 1.86;
      i("#a37d46", n, r * 0.48, s, 0.99, r, 1.05),
        i(e % 2 ? "#ef9b32" : "#f4bc46", n, r - 0.18, s, 0.93, 0.69, 0.98),
        i("#ffe18a", n - 0.1, r + 0.23, s - 0.09, 0.72, 0.21, 0.78);
    }
    return t();
  }
  var $t = 2,
    Or = 512,
    Br = 376,
    ue = Or + 1,
    zr = ue * (Br + 1),
    Fr = (i) => Math.max(0, Math.min(1, i)),
    wf = (i) => i * i * (3 - 2 * i);
  function kr(i, t) {
    let e = Math.imul(i, 2038074743) ^ Math.imul(t, 19349663);
    return (e = Math.imul(e ^ (e >>> 13), 1274126177)), ((e ^ (e >>> 16)) >>> 0) / 4294967296;
  }
  function Ws(i, t, e) {
    let n = Math.floor(i / e),
      s = Math.floor(t / e),
      r = wf(i / e - n),
      o = wf(t / e - s),
      a = kr(n, s) * (1 - r) + kr(n + 1, s) * r,
      c = kr(n, s + 1) * (1 - r) + kr(n + 1, s + 1) * r;
    return a * (1 - o) + c * o;
  }
  var el = class {
    constructor(t, e) {
      (this.heights = new Float32Array(zr)),
        (this.land = new Uint8Array(zr)),
        (this.river = new Float32Array(zr).fill(20)),
        (this.coast = new Uint8Array(zr)),
        (this.chunks = []),
        this.seedHeights();
      this.mountain = (east,south)=>we[bn(east,south)]==="mountain";
      this.channel = sculpt(this,Za,(east,south)=>we[bn(east,south)]);
      let n = new Xe({ vertexColors: !0 });
      e.attach(n);
      let s = new Xe({ vertexColors: !0, side: Me });
      for (let o = 0; o < Br; o += 48) for (let a = 0; a < Or; a += 48) this.chunk(t, a, o, n, s);
      smoothTerrain(this,n);
    }
    seedHeights() {
      for (let t = 0; t < Br; t++)
        for (let e = 0; e < Or; e++) {
          let n = e * $t + 1,
            s = t * $t + 1,
            r = ks(Math.floor(n / 8) * 8 + 4, Math.floor(s / 8) * 8 + 4),
            o = s >= 534 && qa.some((a) => ks(n, s, a));
          this.land[t * ue + e] = Number(r || ks(n, s) || o);
        }
      for (let [, t, e, n] of Ya)
        for (let s = Math.floor((e - n) / $t); s * $t < e + n; s++)
          for (let r = Math.floor((t - n) / $t); r * $t < t + n; r++) {
            if ((r * $t + 1 - t) ** 2 + (s * $t + 1 - e) ** 2 > n ** 2 + 1) continue;
            let o = s * ue + r;
            this.land[o] = 1;
            for (let a of [0, 1, ue, ue + 1]) this.heights[o + a] = 1.6;
          }
      for (let t = 1; t < Br; t++)
        for (let e = 1; e < Or; e++) {
          let n = t * ue + e,
            s = this.land[n] + this.land[n - 1] + this.land[n - ue] + this.land[n - ue - 1];
          if (!s) continue;
          if ((s !== 4 && (this.coast[n] = 1), this.heights[n])) {
            s === 4 && (this.heights[n] += 1.4);
            continue;
          }
          let r = e * $t,
            o = t * $t,
            a = Fr((490 - r) / 240) * Fr((o - 220) / 110),
            c = 1 - Math.abs(Ws(r, o, 41) * 2 - 1),
            l = Ws(r, o, 90),
            h = 4 * l + 3 * Ws(r, o, 24) + 1.25 * Ws(r, o, 10),
            f = a * (13 + 10 * c + 8 * l) + Math.pow(l, 3) * 10,
            u = we[bn(r, o)],
            d = 3 + h + f + (u === "mountain" ? 2.2 : u === "hill" ? .82 : 0);
          this.heights[n] = d * 0.52 + Math.floor(d / 2) * 0.96 - 0.86 * Fr(1 - this.river[n] / 4.6);
        }
      for (let t = 0; t < 2; t++) {
        let e = this.heights.slice();
        for (let n = ue; n < zr - ue; n++) {
          if (!e[n]) continue;
          let s = 0,
            r = 0;
          for (let o of [-ue, -1, 1, ue]) e[n + o] && ((s += e[n + o]), r++);
          r && (this.heights[n] = e[n] * 0.63 + (s / r) * 0.37);
        }
      }
    }
    height(t, e) {
      if (t < 0 || e < 0 || t >= 1024 || e >= 752) return 0;
      let n = Math.floor(t / $t),
        s = Math.floor(e / $t),
        r = s * ue + n,
        o = this.heights;
      if (!this.land[r]) return 0;
      let a = t / $t - n,
        c = e / $t - s;
      return a + c <= 1
        ? o[r] * (1 - a - c) + a * o[r + 1] + c * o[r + ue]
        : o[r + ue + 1] * (a + c - 1) + (1 - a) * o[r + ue] + (1 - c) * o[r + 1];
    }
    chunk(t, e, n, s, r) {
      const meadowLight = new Ct("#a5a76c"), woodland = new Ct("#687f53"), richSoil = new Ct("#a9a163"),
        highGrass = new Ct("#a49a69"), scree = new Ct("#868577"), shore = new Ct("#ac9875");
      let o = [],
        a = [],
        c = [],
        l = [],
        h = [],
        f = [],
        u = new Ct(),
        d = (p, m, M, _, v) => {
          let A = p.length / 3;
          p.push(..._);
          for (let E = 0; E < 4; E++) m.push(v.r, v.g, v.b);
          M.push(A, A + 2, A + 1, A + 1, A + 2, A + 3);
        },
        x = (p, m, M, _, v, A) => {
          let E = Math.min(M, A),
            T = [
              [M, A, "#688344"],
              [M - 0.68, A - 0.68, "#a08354"],
              [E * 0.56, E * 0.56, "#795d4d"],
              [0.42, 0.42, "#ccb783"],
              [sandLevel-2.5, sandLevel-2.5, null],
            ];
          for (let S = 0; S < T.length - 1; S++) {
            let [b, P, F] = T[S],
              O = T[S + 1];
            d(l, h, f, [p, b, m, p + _, P, m + v, p, O[0], m, p + _, O[1], m + v], u.set(F));
          }
        };
      for (let p = n; p < Math.min(n + 48, Br); p++)
        for (let m = e; m < Math.min(e + 48, Or); m++) {
          let M = p * ue + m;
          if (!this.land[M]) continue;
          let _ = m * $t,
            v = p * $t,
            A = this.channel.beds[M],
            E = this.channel.beds[M + 1],
            T = this.channel.beds[M + ue],
            R = this.channel.beds[M + ue + 1],
            S = (this.river[M] + this.river[M + 1] + this.river[M + ue] + this.river[M + ue + 1]) * 0.25,
            b = Ws(_, v, 17) * 0.55 + Ws(_, v, 51) * 0.45,
            biome = we[bn(_, v)];
          u.set("#84925d").lerp(meadowLight, b);
          if (biome === "forest") u.lerp(woodland, .60);
          if (biome === "fertile") u.lerp(richSoil, .38);
          if (biome === "hill") u.lerp(highGrass, .32);
          if (biome === "mountain") u.lerp(scree, .64);
          u.lerp(scree, .46 * Mn.smoothstep((A+E+T+R)*.25, 18, 33));
          u.lerp(shore, this.coast[M] ? .68 : 1-Mn.smoothstep(S, 4.1, 6.8));
          d(o, a, c, [_, A, v, _ + $t, E, v, _, T, v + $t, _ + $t, R, v + $t], u);
            this.land[M - 1] || x(_, v + $t, T, 0, -$t, A),
            this.land[M + 1] || x(_ + $t, v, E, 0, $t, R),
            this.land[M - ue] || x(_, v, A, $t, 0, E),
            this.land[M + ue] || x(_ + $t, v + $t, R, -$t, 0, T);
        }
      let g = (p, m, M, _) => {
        if (!M.length) return;
        let v = new xe();
        v.setAttribute("position", new jt(p, 3)),
          v.setAttribute("color", new jt(m, 3)),
          v.setIndex(M),
          v.computeVertexNormals(),
          v.computeBoundingSphere();
        let A = new ve(v, _);
        (A.receiveShadow = !0), (A.castShadow = !0), t.add(A), this.chunks.push(A);
      };
      g(o, a, c, s), g(l, h, f, r);
    }
    pointAt(t, e, sandOnly=false) {
      this.raycaster || (this.raycaster = new Ar()), this.raycaster.setFromCamera(e, t);
      let n = this.raycaster.intersectObjects(this.chunks, !1);
      if (n.length) return sandOnly ? null : n[0].point;
      let s = this.raycaster.ray;
      if (sandOnly) return s.direction.y<0 ? s.at((sandLevel-s.origin.y)/s.direction.y,new L()) : null;
      return s.at(Math.min(t.far*.32,-s.origin.y/Math.min(-.001,s.direction.y)),new L());
    }
  };
  var nl = class {
      constructor(t, e, n) {
        let s = Vs(78231);
        (this.groves = []), (this.meshes = {}), (this.matrix = new Yt());
        this.canopies = [];
        this.bend = new CanopyMotion();
        for (let r of ["pine", "maple", "tree", "grass", "rock", "bamboo", "reed"]) {
          let o = new fi(foliage(r,Te), n.plants, 12e3);
          (o.customDepthMaterial = n.depth),
            (o.count = 0),
            (o.castShadow = r !== "grass"),
            (o.receiveShadow = !0),
            (o.frustumCulled = !1),
            (this.meshes[r] = o),
            t.add(o);
        }
        for (let r = 0; r < 10500; r++) {
          let o = s() * 1024,
            a = s() * 752;
          if (!e.height(o, a)) continue;
          let c = s(),
            l = c < 0.09 ? "maple" : c < 0.59 ? "pine" : c < 0.72 ? "bamboo" : "tree",
            h = { east: o, south: a, items: [] };
          for (let f = 0; f < 7; f++) {
            let u = o + s() * 14 - 7,
              d = a + s() * 14 - 7,
              x = e.height(u, d),
              g = Math.floor(u / 2) + Math.floor(d / 2) * 513;
            if (!x || e.river[g] < 4.3) continue;
            let p = we[sn({ x: u, z: d })];
            if (p === "bridge" || p === "river") continue;
            let m = p === "mountain" || p === "hill",
              M = s(),
              _ = s();
            if (m && f > 3) continue;
            let v = e.river[g]<5.95 ? "reed" : p === "forest" || (!m && M < .12) ? l : M < (p === "mountain" ? .045 : m ? .19 : .055) ? "rock" : "grass";
            h.items.push({
              kind: v,
              x: u,
              z: d,
              height: x,
              scale: m ? 0.57 + _ * 0.84 : 0.55 + _ * 0.83,
            });
          }
          h.items.length && this.groves.push(h);
        }
      }
      update(t, e, n, s) {
        let r = [
          Math.floor(t.x / 10),
          Math.floor(t.z / 10),
          Math.ceil(t.width / 10),
          Math.ceil(t.height / 10),
          Math.ceil(s / 10),
          n.length,
          ...e.map((a) => a.id),
        ].join("/");
        if (r === this.previous) return;
        this.previous = r;
        this.canopies.length = 0;
        this.bend.last = -Infinity;
        let o = [];
        for (let a of [...e, ...n])
          o.push({ x: a.x, z: a.z, radius: a.kind === "hq" ? 81 : a.kind === "ore" ? 17 : 43 });
        for (let a of Object.values(this.meshes)) a.count = 0;
        for (let a of this.groves)
          if (
            !(
              Math.abs(t.x - a.east) > t.width * 0.5 + 36 ||
              Math.abs(t.z - a.south) > t.height * 0.5 + 36
            )
          )
            for (let c of a.items) {
              if (
                (c.kind === "grass" && s > [65,125,172][this.tier]) ||
                (s > 360 && c.scale < 0.83) ||
                o.some((h) => (c.x - h.x) ** 2 + (c.z - h.z) ** 2 < h.radius)
              )
                continue;
              let l = this.meshes[c.kind];
              if (l.count >= l.instanceMatrix.count) continue;
              if (c.kind !== "rock") {
                c.cell = Math.floor(c.z / 8) * 128 + Math.floor(c.x / 8);
                c.mesh = l;
                c.slot = l.count;
                c.tree = c.kind !== "grass" && c.kind !== "reed";
                this.canopies.push(c);
              }
              if(c.kind==="rock")this.matrix.makeRotationY(c.x*3.81+c.z).scale({x:c.scale,y:c.scale,z:c.scale*.82});
              else this.matrix.makeScale(c.scale, c.scale, c.scale);
              this.matrix.setPosition(c.x, c.height - 0.13, c.z);
              l.setMatrixAt(l.count++, this.matrix);
            }
        for (let a of Object.values(this.meshes))
          a.instanceMatrix.clearUpdateRanges(),
            a.instanceMatrix.addUpdateRange(0, a.count * 16),
            (a.instanceMatrix.needsUpdate = !0);
      }
    };
  var Gc = 240,
    Wc = 100,
    Px = 6,
    yi = (i, t, e) => Math.max(t, Math.min(e, i)),
    Lx = { worker: 120, engineer: 120, archer: 150, crossbow: 150, heavy: 260, rider: 320, siege: 450 },
    Dx = { heavy: 2.45, rider: 4.5, siege: 2 * Math.PI * 0.58 },
    Tf = (i) => Math.atan2(Math.sin(i), Math.cos(i));
  function Ef(i, t) {
    return i * t > 0 ? (2 * i * t) / (i + t) : 0;
  }
  var Vr = class {
    frames = [];
    walls = new Map();
    delay = Gc;
    jitter = 0;
    time = 0;
    push(t, e, n, s = performance.now()) {
      let r = t * 100,
        o = this.frames.at(-1);
      if (!o) (this.time = r - Gc), (this.last = s), (this.offset = s - r);
      else {
        let a = s - r - this.offset,
          c = Math.abs(s - this.arrival - (r - o.time));
        (this.jitter = Math.max(this.jitter * 0.9, c)),
          (this.delay = Gc + yi(this.jitter - 40, 0, 100)),
          (this.offset += yi(a, -12, 3));
      }
      (this.arrival = s),
        this.frames.push({ time: r, positions: e }),
        this.frames.length > Px && this.frames.shift(),
        this.walls.clear();
      for (let a of n) {
        if (!a) continue;
        let c = a.slot * 2,
          l = e[c] / 32,
          h = e[c + 1] / 32,
          f = ni[a.kind];
        f
          ? (a.toX == null ||
              Math.hypot(l - a.toX, h - a.toZ) > Math.max(4, (f.speed * (r - o.time) * 4) / 1e3)) &&
            ((a.born = r),
            (a.x = l),
            (a.z = h),
            (a.heading = a.facing = 0),
            (a.reversing = 0),
            (a.turnRate = a.weight = a.bank = 0),
            (a.phase = a.kind === "siege" ? 0 : a.id % 6),
            (a.attack = null))
          : ((a.x = l), (a.z = h), !(a.flags & 1) && Ze[a.kind]?.barrier && this.walls.set(bn(l, h), a)),
          (a.toX = l),
          (a.toZ = h);
      }
    }
    advance(t) {
      let e = this.frames;
      if (!e.length) return;
      let n = Math.max(0, t - this.last);
      this.last = Math.max(t, this.last);
      let s = t - this.offset - this.delay,
        r = e.at(-1).time,
        o = s - (this.time + n);
      this.resume = n > 500 || Math.abs(o) > 500;
      let a = yi(o, -n * 0.08, n * 0.08);
      (this.time = Math.max(this.time, Math.min(r + Wc, this.resume ? s : this.time + n + a))),
        (this.seconds = Math.min(n, 80) * 0.001),
        (this.follow = this.resume ? 1 : 1 - Math.exp(-n / 48)),
        (this.easeIn = 1 - Math.exp(-this.seconds * 23)),
        (this.easeOut = 1 - Math.exp(-this.seconds * 18));
      let c = 1;
      for (; c < e.length - 1 && e[c].time < this.time; ) c++;
      (this.before = e[c - 2]),
        (this.start = e[c - 1]),
        (this.end = e[c] ?? this.start),
        (this.next = e[c + 1]);
      let l = (this.duration = Math.max(1, this.end.time - this.start.time)),
        h = (this.progress = yi((this.time - this.start.time) / l, 0, 1));
      this.curve = h * (1 - h) * (1 - h);
      let f = yi(this.time - r, 0, Wc);
      this.prediction = (f * (1 - f / (2 * Wc))) / l;
    }
    allowed(t, e, n) {
      let s = bn(t, e),
        r = this.walls.get(s);
      return Nn[s] && (!r || (r.kind === "gate" && r.owner === n));
    }
    sample(t) {
      let { before: e, start: n, end: s, next: r, progress: o, duration: a, seconds: c } = this;
      if (!s || n.time < t.born || s === n || this.time < n.time) return;
      let l = t.slot * 2,
        h = n.positions[l] / 32,
        f = n.positions[l + 1] / 32,
        u = s.positions[l] / 32 - h,
        d = s.positions[l + 1] / 32 - f,
        x = Math.sqrt(u * u + d * d),
        g = h + o * u,
        p = f + o * d,
        m = g,
        M = p,
        _ = ni[t.kind].speed;
      if (x > 0.001) {
        if (e && e.time >= t.born) {
          let z = a / (n.time - e.time),
            W = (h - e.positions[l] / 32) * z,
            H = (f - e.positions[l + 1] / 32) * z;
          (m += this.curve * (Ef(W, u) - u)), (M += this.curve * (Ef(H, d) - d));
        }
        let O = Math.min(this.prediction, (_ * 0.05) / x);
        (m += u * O), (M += d * O), this.allowed(m, M, t.owner) || ((m = g), (M = p));
      }
      let v = x > Math.max(0.12, _ * a * 38e-5),
        A = v && u * Math.sin(t.heading) + d * Math.cos(t.heading) < -0.55 * x;
      t.reversing = A ? t.reversing + c : 0;
      let E = t.x,
        T = t.z,
        R = Math.max(
          this.follow * (A ? 0.53 : 1),
          1 - (_ * 0.1) / Math.max(0.001, Math.abs(m - E), Math.abs(M - T)),
        );
      (t.x = E + (m - E) * R),
        (t.z = T + (M - T) * R),
        this.allowed(t.x, t.z, t.owner) || ((t.x = m), (t.z = M));
      let S = this.resume ? 0 : Math.sqrt((t.x - E) ** 2 + (t.z - T) ** 2),
        b = S / Math.max(0.001, c);
      if (v && (!A || t.reversing > 0.065)) {
        let O = Math.atan2(u, d);
        if (r && o > 0.6) {
          let z = r.positions[l] / 32 - h - u,
            W = r.positions[l + 1] / 32 - f - d;
          if (z * z + W * W > 0.09) {
            let H = Tf(Math.atan2(z, W) - O);
            Math.abs(H) < 2.35 && (O += H * (o - 0.6));
          }
        }
        t.facing = O;
      }
      let P = t.attack;
      if (
        (P &&
          this.time >= P.from - 200 &&
          this.time < P.from + 115 &&
          (t.facing = Math.atan2(P.end.x - t.x, P.end.z - t.z)),
        t.heading !== t.facing || t.turnRate)
      ) {
        let O = (Lx[t.kind] ?? 180) * 0.001,
          z = 2.1 / O,
          W = Tf(t.facing - t.heading);
        Math.abs(W) > 3 && t.turnRate * W < 0 && (W -= Math.sign(W) * Math.PI * 2);
        let H = yi((W * 5) / O, -z, z);
        t.turnRate += yi(H - t.turnRate, -z * c * 28, z * c * 28);
        let tt = t.turnRate * c;
        tt * W >= 0 && Math.abs(tt) >= Math.abs(W)
          ? ((t.heading = t.facing), (t.turnRate = 0))
          : (t.heading += tt),
          (t.bank = t.turnRate / z);
      }
      let F = b < 0.12 * _ ? 0 : yi(b / _, 0, 1);
      (t.weight += (F - t.weight) * (F > t.weight ? this.easeIn : this.easeOut)),
        (t.phase = (t.phase + (S * 2 * Math.PI) / (Dx[t.kind] ?? 2.1)) % (2 * Math.PI));
    }
  };
  var Xs = [
      "seller",
      "buyer",
      "porter",
      "farmer",
      "buyer",
      "smith",
      "child",
      "child",
      "neighbor",
      "neighbor",
      "cart",
      "seated",
    ],
    Ux = ["farmer", "porter", "cart", "neighbor", "neighbor", "farmer", "porter", "child", "child"],
    Nx = ["porter", "neighbor", "cart", "neighbor", "seated", "porter", "child", "child"],
    Fx = [
      [0, 4],
      [4, 0],
      [-4, 0],
      [0, -4],
    ],
    bi = (i, t, e) => ({ x: i.x + t, z: i.z + e }),
    Mi = (i) => i.x + i.z * 1025,
    Ox = (i) => !(i.flags & 97),
    Xc = (i) => (i.kind === "hq" ? 0 : i.kind === "town" ? 1 : Ze[i.kind].beds ? 2 : 3),
    qc = (i) => i * i * (3 - 2 * i),
    sl = (i, t, e) => i + Math.max(-e, Math.min(e, t - i));
  function Bx(i) {
    return i <= 30
      ? i
      : i <= 60
        ? 30 + Math.ceil(((i - 30) * 2) / 3)
        : i <= 120
          ? 50 + Math.ceil((i - 60) / 2)
          : Math.min(120, 80 + Math.ceil((i - 120) / 3));
  }
  function zx(i, t, e, n, s) {
    let r = new Map(n.map((h) => [Mi(h), h])),
      o = new Map(),
      a = new Set(t.map(Mi));
    for (let h = -28; h <= 28; h += 4)
      for (let f = -28; f <= 28; f += 4) {
        let u = bi(i, h, f);
        if (a.has(Mi(u)) || !Hc(u) || (s && !s.has(sn(u)))) continue;
        let d = e.height(u.x, u.z);
        if (!d) continue;
        let x = r.get(Mi(u)) ?? { ...u, height: d, links: [] };
        (x.east = u.x + (s && !s.has(sn(bi(u, -1, 0))) ? 1.15 : 0)),
          (x.south = u.z + (s && !s.has(sn(bi(u, 0, -1))) ? 1.15 : 0)),
          (x.links.length = 0),
          o.set(Mi(u), x);
      }
    for (let h of o.values())
      for (let [f, u] of Fx) {
        let d = o.get(Mi(bi(h, f, u)));
        d && Math.abs(h.height - d.height) < 3 && Hc(bi(h, f / 2, u / 2)) && h.links.push(d);
      }
    let c = o.get(Mi(bi(i, 0, 4))) ?? [...o.values()].sort((h, f) => He(h, i) - He(f, i))[0];
    if (!c) return [];
    let l = new Set([c]);
    for (let h of l) for (let f of h.links) l.add(f);
    return [...l];
  }
  function Af(i, t) {
    let e = [i],
      n = new Map([[i, null]]);
    for (let r of e) {
      if (r === t) break;
      for (let o of r.links) n.has(o) || (n.set(o, r), e.push(o));
    }
    if (!n.has(t)) return [];
    let s = [];
    for (let r = t; r !== i; r = n.get(r)) s.push(r);
    return s;
  }
  var rl = (i, t) => i.reduce((e, n) => (He(n, t) < He(e, t) ? n : e)),
    Yc = class {
      constructor(t) {
        (this.hub = t),
          (this.people = []),
          (this.random = Vs(t.id * 9137)),
          (this.alertUntil = 0),
          (this.changeIn = 0),
          (this.shown = 0),
          (this.streets = []),
          (this.markets = []);
      }
      rebuild(t, e, n, s, r) {
        if (((this.hub = t), (this.streets = zx(t, n, s, this.streets, r)), !this.streets.length))
          return;
        (this.lanes = r ? this.streets : this.streets.filter((u) => He(u, t) <= 225)),
          this.lanes.length || (this.lanes = [this.streets[0]]);
        let o = (u) => rl(this.streets, bi(u, 0, 4));
        (this.homes = e.filter((u) => Ze[u.kind].beds).map(o)),
          (this.residential = this.homes.length > 0),
          this.residential || (this.homes = this.lanes),
          (this.fields = e.filter((u) => u.kind === "farm").map(o)),
          (this.depots = e
            .filter((u) => ["depot", "lumber", "quarry", "mill", "fish", "watermill"].includes(u.kind))
            .map(o));
        let a = e.find((u) => u.kind === "arsenal");
        this.forge = a ? o(a) : null;
        let c = bi(t, 0, 8),
          l = (u) =>
            He(u, c) +
            n.reduce((d, x) => {
              let g = He(u, x);
              return d + (g < 28 ? 95 : g < 52 ? 24 : 0);
            }, 0),
          h = this.lanes.filter((u) => u.links.length >= 2).sort((u, d) => l(u) - l(d));
        this.markets = this.markets.filter((u) => h.includes(u));
        for (let u of h) this.markets.every((d) => He(u, d) >= 36) && this.markets.push(u);
        this.markets.length || (this.markets = [rl(this.lanes, c)]),
          (this.square = this.lanes.filter(
            (u) => He(u, this.markets[0]) <= 100 && u !== this.markets[0],
          )),
          this.square.length || (this.square = this.lanes);
        let f = new Set(this.streets);
        for (let u of this.people) {
          this.homes.includes(u.home) || (u.home = rl(this.homes, u));
          let { role: d, job: x } = u;
          if (
            ((u.replace =
              d !== this.roleFor(u.index) ||
              !f.has(x) ||
              ((d === "seller" || d === "buyer") && !this.markets.includes(x)) ||
              (d === "smith" && x !== this.forge) ||
              (d === "farmer" && !this.fields.includes(x)) ||
              (d === "porter" && this.depots.length > 0 && !this.depots.includes(x))),
            u.replace)
          )
            continue;
          let g = u.steps[0];
          if (!f.has(u.node) || u.steps.some((p) => !f.has(p))) {
            u.node = rl(this.streets, u);
            let p = f.has(g) ? g : u.away ? u.job : u.home;
            this.travel(u, p);
          }
        }
      }
      roleFor(t) {
        if (!this.residential) {
          if (t === 0 && this.forge) return "smith";
          let n = this.fields.length ? Ux : Nx;
          return n[t % n.length];
        }
        let e = Xs[t % Xs.length];
        return (
          e === "seller" && t >= this.markets.length * Xs.length && (e = "buyer"),
          e === "smith" && (!this.forge || t >= Xs.length) && (e = "porter"),
          e === "farmer" && !this.fields.length && (e = "neighbor"),
          e
        );
      }
      spawn(t) {
        let e = this.roleFor(t),
          n = this.markets[Math.floor(t / Xs.length) % this.markets.length],
          s = (d) => d[Math.floor(this.random() * d.length)],
          r = this.residential ? this.homes[t % this.homes.length] : s(this.lanes),
          o =
            e === "seller" || e === "buyer"
              ? n
              : e === "smith"
                ? this.forge
                : e === "farmer"
                  ? this.fields[t % this.fields.length]
                  : e === "porter" || e === "cart"
                    ? s(this.depots.length ? this.depots : this.lanes)
                    : e === "child"
                      ? this.square[0]
                      : e === "neighbor"
                        ? this.square[Math.floor(t / Xs.length) % this.square.length]
                        : s(this.square),
          a = t % 2 ? 1 : -1,
          c =
            e === "seller"
              ? [0, -0.64]
              : e === "buyer"
                ? [0.53 * a, 0.99]
                : e === "neighbor"
                  ? [0.65 * a, 0]
                  : e === "seated"
                    ? [0.69, 0.4]
                    : [this.random() * 0.58 - 0.29, 0],
          l = e === "seller" || e === "seated" || e === "smith",
          h = r,
          f = this.random() * 6.28,
          u = {
            index: t,
            role: e,
            home: r,
            job: o,
            node: h,
            offset: c,
            stationary: l,
            phase: f,
            side: a,
            away: !0,
            x: h.east + c[0],
            z: h.south + c[1],
            heading: 0,
            steps: [],
            wait: 0,
            presence: 0,
            visibility: 1,
            detail: 1,
            leaving: !1,
            replace: !1,
            retreat: !1,
            delay: this.random() * 1.7,
            speed: (e === "child" ? 4.6 : e === "cart" ? 1.65 : 2.4) + this.random() * 0.9,
          };
        this.travel(u, o), this.people.push(u);
      }
      travel(t, e) {
        (t.steps = Af(t.node, e)),
          Math.hypot(t.x - t.node.east - t.offset[0], t.z - t.node.south - t.offset[1]) > 0.01 &&
            t.steps.push(t.node),
          (t.wait = 0);
      }
      move(t, e, n) {
        if (!t.steps.length) {
          if (n || t.stationary || t.leaving || t.replace || ((t.wait -= e), t.wait > 0)) return !1;
          t.away = !t.away;
          let l = t.away ? t.job : t.home;
          if (
            (t.role === "child"
              ? (l =
                  this.people.find((f) => f.index === t.index - 1 && f.role === "child" && !f.replace)
                    ?.node ?? this.square[Math.floor(this.random() * this.square.length)])
              : !t.away &&
                (!this.residential || t.job === t.home) &&
                (l = this.lanes[Math.floor(this.random() * this.lanes.length)]),
            this.travel(t, l),
            !t.steps.length)
          )
            return (t.wait = 0.7), !1;
        }
        let s = t.steps.at(-1),
          r = s.east + t.offset[0] - t.x,
          o = s.south + t.offset[1] - t.z,
          a = Math.hypot(r, o),
          c = Math.min(1, (e * (n ? 5.8 : t.speed)) / Math.max(0.001, a));
        return (
          (t.facing = Math.atan2(r, o)),
          (t.x += r * c),
          (t.z += o * c),
          c === 1 &&
            ((t.node = t.steps.pop()), (t.wait = t.role === "child" ? 0.18 : 1.3 + this.random() * 2.8)),
          !0
        );
      }
      reconcile(t, e, n) {
        if (((this.changeIn -= t), this.changeIn > 0)) return;
        let s = this.people.find((o) => o.leaving && !o.replace && o.index < this.count),
          r = this.people.find((o) => !o.leaving && (o.replace || o.index >= this.count));
        if (s) (s.leaving = !1), n || ((s.away = !0), this.travel(s, s.job));
        else if (r) {
          r.leaving = !0;
          let o = r.steps[0] ?? r.node;
          !this.streets.includes(r.home) || !this.streets.includes(o)
            ? (r.steps = [])
            : r.steps.some((a) => !this.streets.includes(a))
              ? this.travel(r, r.home)
              : o !== r.home && ((r.returnAt = o), r.steps.unshift(...Af(o, r.home)));
        } else {
          if (n || !e || this.people.length >= this.count) return;
          let o = new Set(this.people.map((c) => c.index)),
            a = 0;
          for (; a < e && o.has(a); ) a++;
          if (a === e) return;
          this.spawn(a);
        }
        this.changeIn = 0.14 + this.random() * 0.15;
      }
      draw(t, e, n, s) {
        let r = Math.ceil(this.count * s),
          o = s === 1 ? Math.max(this.shown, r) : r;
        (this.shown = sl(this.shown, o, n * Math.max(7, this.count * 1.4))),
          (this.visible = !1),
          t.beams.some(
            ({ start: f, end: u, expires: d }) =>
              d > e && (He(f, this.hub) < 484 || He(u, this.hub) < 484),
          ) && (this.alertUntil = e + 5e3),
          this.reconcile(n, r, e < this.alertUntil);
        let c = this.hub.owner,
          l = e * 0.001;
        for (let f of this.people) {
          let { role: u, job: d, phase: x } = f;
          f.detail = sl(f.detail, this.shown > f.index ? 1 : 0, n / 0.48);
          let g = qc(f.detail);
          g && (this.visible = !0);
          let p = this.alertUntil > 0 && e < this.alertUntil + f.delay * 1e3;
          if (
            (!f.leaving &&
              f.retreat !== p &&
              ((f.retreat = p), (f.away = !p), this.travel(f, p ? f.home : d)),
            !g && !f.leaving)
          )
            continue;
          let m = this.move(f, n, p);
          f.leaving && f.node === f.returnAt && (f.away = !1);
          let M = f.leaving && (!m || !g);
          (f.presence = sl(f.presence, M ? 0 : 1, n / 0.72)),
            (f.visibility = sl(f.visibility, p && !m ? 0 : 1, n / 0.55));
          let _ = qc(f.presence) * g;
          if (!_) continue;
          u === "seller" && t.draw("stall", d.east, d.south, 1, c, 0, 0, 0, _),
            u === "smith" && t.draw("anvil", d.east, d.south + 0.86, 0.85, c, 0, 0, 0, _);
          let v = _ * qc(f.visibility);
          if (!v) continue;
          let A = !m && f.node === d;
          A &&
            (f.facing =
              u === "buyer" || u === "farmer"
                ? Math.PI
                : u === "neighbor"
                  ? (-f.side * Math.PI) / 2
                  : 0);
          let E = (f.facing ?? f.heading) - f.heading;
          f.heading += Math.atan2(Math.sin(E), Math.cos(E)) * (1 - Math.exp(-13 * n));
          let T = Math.sin(l * (u === "smith" ? 6 : 3.6) + x),
            R = m ? Math.sin(l * (p ? 18 : f.speed * 3.7) + x) : A ? 2.5 + 0.5 * T : 0,
            S = m ? Math.abs(R) * 0.055 : Math.sin(l * 2.7 + x) * 0.017,
            b = u === "buyer" && !f.away && !p ? "basket" : u === "seated" && m ? "neighbor" : u,
            P = u === "child" ? 0.62 : 0.84 + 0.035 * Math.sin(x);
          if ((t.draw(b, f.x, f.z, P, c, S, f.heading, R, v), A && u === "smith" && T < -0.55))
            for (let F of [-1, 1])
              t.draw(
                "spark",
                d.east + F * (1 + T),
                d.south + 0.83,
                0.85,
                c,
                0.78 + 2 * (1 + T),
                0,
                0,
                v,
              );
        }
        let h = this.people.findIndex((f) => f.leaving && f.presence === 0);
        h >= 0 && this.people.splice(h, 1);
      }
    };
  function kx(i, t) {
    let e = i.influence?.owners,
      n = new Map(),
      s = (o, a) => {
        n.has(o) || n.set(o, { beds: 0, units: 0, weight: 0, areas: new Map() });
        let c = n.get(o),
          l = e ? o + "/" + Math.floor(a.x / 32) + "/" + Math.floor(a.z / 32) : o;
        return (
          c.areas.has(l) || c.areas.set(l, { id: l, owner: o, items: [], cells: new Set(), weight: 0 }),
          c.areas.get(l)
        );
      };
    if (e) for (let o = 0; o < e.length; o++) !e[o] || !Nn[o] || s(Math.abs(e[o]), vi[o]).cells.add(o);
    for (let o of t) {
      if (!Ox(o) || (e && Math.abs(e[sn(o)]) !== o.owner)) continue;
      s(o.owner, o).items.push(o), (n.get(o.owner).beds += Ze[o.kind].beds ?? 0);
    }
    for (let o of i.entities) o && !Ze[o.kind] && n.has(o.owner) && n.get(o.owner).units++;
    let r = [];
    for (let [o, a] of n) {
      let c = i.campFocus?.id === o ? i.campFocus.population.total : Math.max(a.beds, a.units);
      if (!c) continue;
      let l = Bx(c);
      for (let h of a.areas.values())
        (h.cells.size < 2 && !h.items.length) ||
          ((h.weight = h.cells.size + h.items.reduce((f, u) => f + (Xc(u) < 2 ? 5 : 2), 0)),
          (a.weight += h.weight));
      for (let h of a.areas.values()) {
        if (!h.weight) continue;
        let { items: f, cells: u } = h;
        f.sort((g, p) => Xc(g) - Xc(p) || g.id - p.id);
        let d = f[0];
        if (!d) {
          let g = [...u].map((m) => vi[m]),
            p = g[Math.floor(g.length / 2)];
          d = { ...p, owner: o, id: sn(p) };
        }
        h.hub = d;
        let x = (l * h.weight) / a.weight;
        (h.count = u.size ? Math.min(u.size * 3, Math.max(2, Math.round(x + u.size * 0.45))) : l),
          r.push(h);
      }
    }
    return r;
  }
  function Cf(i, t) {
    if (!i.viewBox) return He(i.center, t) <= (i.span * 1.7 + 38) ** 2;
    let { min: e, max: n } = i.viewBox;
    return t.x >= e.x - 36 && t.x <= n.x + 36 && t.z >= e.z - 36 && t.z <= n.z + 36;
  }
  var ol = class {
    camps = new Map();
    nextScan = 0;
    last = 0;
    scan(t, e) {
      for (let s of this.camps.values()) s.count = 0;
      let n = e.concat(t.mines);
      for (let { id: s, hub: r, items: o, cells: a, count: c } of kx(t, e)) {
        let l = this.camps.get(s);
        if (!Cf(t, r)) {
          l && (l.count = c);
          continue;
        }
        let h = n.filter((u) => Math.abs(u.x - r.x) <= 32 && Math.abs(u.z - r.z) <= 32),
          f = [r.id, ...o.map((u) => u.id), 0, ...a, -1, ...h.map(Mi).sort((u, d) => u - d)].join("/");
        l || ((l = new Yc(r)), this.camps.set(s, l)),
          l.layout !== f && (l.rebuild(r, o, h, t.land, a.size ? a : null), (l.layout = f)),
          l.streets.length && (l.count = c);
      }
    }
    update(t, e, n) {
      let s = Math.min(0.1, (n - this.last) * 0.001);
      (this.last = n),
        t.span < 140 && n >= this.nextScan && (this.scan(t, e), (this.nextScan = n + 350));
      for (let [r, o] of this.camps) {
        let a = Cf(t, o.hub) ? Math.min(1, Math.max(0, (140 - t.span) / 60)) : 0;
        (a || o.shown || o.visible || !o.count) && o.draw(t, n, s, a),
          !o.count && !o.people.length && this.camps.delete(r);
      }
    }
  };
  var Zc = [
    "stall",
    "seller",
    "buyer",
    "basket",
    "farmer",
    "porter",
    "cart",
    "smith",
    "anvil",
    "spark",
    "child",
    "neighbor",
    "seated",
  ];
  function Rf(i) {
    let { box: t, add: e, cone: n, finish: s } = Gs({ unit: !0 }),
      r = "#824828",
      o = "#dea651",
      a = "#352825",
      c = "#ffce97",
      l = "#fff0c9",
      h = "#323136",
      f = ["#79b543", "#f15d32", "#ffd64a"];
    if (i === "stall") {
      for (let p of [-1, 1])
        t(r, p * 1.16, 1.02, -0.33, 0.11, 2.22, 0.11), t(r, p * 0.99, 0.36, 0.16, 0.16, 0.85, 0.5);
      t(r, 0, 0.65, 0.12, 2.47, 0.29, 0.81), t(o, 0, 0.82, 0.12, 2.59, 0.09, 0.91);
      for (let p = -3; p <= 3; p++) {
        let m = p % 2 ? l : "#db4b34";
        e(new tn(0.4, 0.11, 1.6).rotateX(0.19), m, p * 0.4, 2.13, -0.16),
          t(m, p * 0.4, 1.9, 0.61, 0.4, 0.22, 0.07);
      }
      for (let p = 0; p < 3; p++) {
        let m = (p - 1) * 0.8;
        t("#a66538", m, 0.91, 0.12, 0.74, 0.15, 0.7);
        for (let M of [-1, 1])
          for (let _ of [-1, 1])
            t(f[p], m + 0.155 * M, 1.06, 0.12 + 0.155 * _, 0.28, 0.23, 0.28, 0.16 * _);
        t(f[p], m, 1.23, 0.12, 0.24, 0.19, 0.26);
      }
      return s();
    }
    if (i === "spark") return t("#ffb437", 0, 0, 0, 0.1, 0.1, 0.1), s();
    if (i === "anvil")
      return (
        t(r, 0, 0.3, 0, 0.54, 0.72, 0.52),
        t(h, 0, 0.72, 0, 0.84, 0.19, 0.42),
        t("#fb692e", 0, 0.86, 0, 0.42, 0.1, 0.12),
        s()
      );
    let d = {
        seller: "#cc5637",
        buyer: "#5a9e90",
        basket: "#5a9e90",
        farmer: "#c78948",
        porter: "#54778a",
        cart: "#9d4f35",
        smith: "#514754",
        child: "#efa432",
        neighbor: "#98567a",
        seated: "#667651",
      }[i],
      x = i === "seated",
      g = ["seller", "smith", "farmer", "neighbor", "buyer"].includes(i);
    for (let p of [-1, 1]) {
      let m = x ? 0 : p;
      t(h, 0.16 * p, 0.24, x ? 0.28 : 0, 0.23, 0.46, 0.28, 0, m),
        t(r, 0.16 * p, 0.075, x ? 0.36 : 0.07, 0.24, 0.15, 0.34, 0, m);
      let M = g && p === 1 ? 3 : i === "cart" || i === "porter" || x ? 0 : -p * 2;
      t(d, 0.4 * p, 0.89, 0.07, 0.23, 0.49, 0.34, p * 0.12, M),
        t(c, 0.42 * p, 0.68, 0.17, 0.19, 0.21, 0.21, 0, M);
    }
    t(d, 0, 0.8, 0, 0.66, 0.87, 0.54),
      t(l, 0, 1.09, 0.28, 0.12, 0.32, 0.05, 0.65),
      t("#ffffff", 0, 0.67, 0, 0.69, 0.13, 0.57),
      t(c, 0, 1.51, 0.02, 0.76, 0.63, 0.64),
      t(a, 0, 1.8, -0.05, 0.82, 0.26, 0.72),
      t(a, 0, 1.51, -0.29, 0.78, 0.46, 0.22);
    for (let p of [-1, 1]) t(h, 0.17 * p, 1.54, 0.35, 0.075, 0.13, 0.035);
    if (
      (i === "farmer" || i === "porter"
        ? n(o, 0, 1.99, 0, 0.15, 0.83, 0.37, 9)
        : (t(i === "seller" || x ? l : a, 0, 1.99, -0.17, 0.38, 0.29, 0.35),
          t(d, 0, 1.74, 0, 0.84, 0.09, 0.76)),
      i === "basket")
    ) {
      t(o, 0.51, 0.55, 0.43, 0.54, 0.36, 0.44);
      for (let p = 0; p < 3; p++) t(f[p], 0.35 + p * 0.16, 0.78, 0.45, 0.16, 0.25, 0.27, 0.3 - p * 0.3);
    }
    if (i === "farmer" || i === "smith") {
      let p = i === "farmer",
        m = p ? 1.75 : 0.94;
      e(new tn(0.103, 0.1, m).rotateX(0.27), r, 0.44, 0.64, 0.39, 0, 3),
        t(
          p ? "#857b63" : "#393746",
          0.44,
          p ? 0.35 : 0.51,
          0.38 + m * 0.46,
          0.36,
          p ? 0.36 : 0.28,
          0.2,
          0,
          3,
        );
    }
    if (i === "porter") {
      for (let p = 0; p < 3; p++) t(r, 0, 0.87 + p * 0.22, -0.46, 1.18, 0.21, 0.24);
      for (let p of [-1, 1]) t(o, p * 0.33, 1.09, -0.46, 0.07, 0.72, 0.28);
    }
    if (i === "cart") {
      for (let p of [-1, 1])
        t(r, p * 0.42, 0.7, 0.88, 0.09, 0.1, 1.58),
          e(new Rn(0.39, 0.39, 0.13, 9).rotateZ(Math.PI / 2), h, p * 0.57, 0.39, 1.29),
          t(o, p * 0.64, 0.39, 1.29, 0.1, 0.18, 0.18);
      t(r, 0, 0.69, 1.29, 1.17, 0.26, 0.98);
      for (let p of [-1, 1]) t(o, p * 0.26, 1, 1.27, 0.49, 0.49, 0.78);
    }
    return x && t(r, 0, 0.21, -0.12, 0.71, 0.46, 0.52), s();
  }
  var al = class {
    constructor(t) {
      (this.renderer = new Wa({ canvas: t, antialias: !0, powerPreference: "high-performance" })),
        this.renderer.setPixelRatio(1),
        (this.scene = new Oi()),
        (this.scene.background = new Ct("#fff0cf")),
        (this.camera = new Ne()),
        (this.footprint = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([a, c]) => ({ east: a, north: c, point: new L() }))),
        (this.viewBox = new un()),
        (this.cursor = new L()),
        (this.scene.fog = new gr("#ecd9b9")),
        this.scene.add(this.ambient=new Tr(0xc2ddff, 0xe4b691, 1.36)),
        (this.sun = new Er(0xffcd86, 3.85)),
        (this.sun.castShadow = !0),
        this.sun.shadow.mapSize.set(2048, 2048),
        (this.sun.shadow.intensity = 0.5),
        (this.sun.shadow.normalBias = 0.038),
        (this.sun.shadow.bias = -22e-5),
        (this.renderer.shadowMap.enabled = !0),
        (this.renderer.shadowMap.type = Cr),
        this.scene.add(this.sun, this.sun.target),
        (this.influence = new ja()),
        (this.land = new el(this.scene, this.influence)),
        (this.motion = new tl()),
        (this.campLife = new ol()),
        (this.scenery = new nl(this.scene, this.land, this.motion)),
        (this.landscape = new Landscape(this.scene, this.land, this.motion.buildings)),
        (this.effects = new BattleEffects(this.scene)),
        (this.march = new March()),
        (this.daylight = new Daylight(this)),
        (this.legions = new Legions(this.scene,this.daylight.sky.uniforms.night)),
        (this.construction = new Construction(this.scene,this.motion)),
        (this.inkTime = 0),
        (this.banners = new Map()),
        (this.emblems = new Map()),
        (this.shadowOffset = new L(-105, 57, -63)),
        (this.material = new Xe({ vertexColors: !0, side: Me })),
        (this.material.onBeforeCompile = (a) => {

          (a.vertexShader =
            `attribute float limb;attribute float stridePhase;
` +
            a.vertexShader.replace(
              "#include <begin_vertex>",
              `
        vec3 transformed=position;
        if(abs(limb)>.5){
          float stride=stridePhase>1. ? 0. : stridePhase;
          float angle=stride*sign(limb)*(abs(limb)>1.5 ? .28 : .64);
          if(limb==3.&&stridePhase>1.)angle=-(stridePhase-2.)*1.13;
          float pivot=abs(limb)>1.5 ? 1.16 : .4;
          vec2 offset=position.yz-vec2(pivot,0.);
          transformed.yz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*offset+vec2(pivot,0.);
        }
      `,
            )),
            (a.vertexShader = a.vertexShader.replace(
              "#include <color_vertex>",
              `#include <color_vertex>
if(color.b<.97){vColor.rgb=color.rgb;}`,
            ));
          characterInk(a,this.daylight.sky.uniforms.night,"actor");
        });
      let e = new Xe({ vertexColors: !0, transparent: !0, depthWrite: !1 }),
        n = new In({ depthPacking: gi }),
        s = (a) => {
          this.material.onBeforeCompile(a),
            (a.vertexShader =
              `attribute float presence; varying float fade;
` +
              a.vertexShader.replace(
                "#include <uv_vertex>",
                `#include <uv_vertex>
fade=presence;`,
              )),
            (a.fragmentShader =
              `varying float fade;
` +
              a.fragmentShader
                .replace(
                  "#include <color_fragment>",
                  `#include <color_fragment>
diffuseColor.a*=fade;`,
                )
                .replace(
                  "#include <alphatest_fragment>",
                  `#include <alphatest_fragment>
          #ifdef DEPTH_PACKING
            if(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>fade)discard;
          #endif`,
                ));
        };
      e.onBeforeCompile = n.onBeforeCompile = s;
      let r = _f(this.daylight.sky.uniforms.night);
      this.models = {};
      for (let a of [...ji, ...Un, "site", "ripe", "ore", ...Zc]) {
        let c = Zc.includes(a),
          l = c || ji.includes(a),
          h = c ? Rf(a) : a === "ore" ? bf() : l ? Mf(a) : castle(a,Te),
          f = new fi(
            h,
            c ? this.material : l ? r.material : this.motion.buildings,
            c ? 256 : a === "ore" ? 2048 : 8192,
          );
        if (c) {
          const actor = !["stall", "spark", "anvil"].includes(a);
          h.setAttribute("actor",new jt(new Float32Array(h.attributes.position.count).fill(Number(actor)),1));
        }
        if (
          (c
            ? h.setAttribute(
                "stridePhase",
                new Cn(new Float32Array(f.instanceMatrix.count), 1).setUsage(qi),
              )
            : l
              ? (h.setAttribute(
                  "pose",
                  new Cn(new Float32Array(f.instanceMatrix.count * 4), 4).setUsage(qi),
                ),
                h.setAttribute("spring", new Cn(new Float32Array(f.instanceMatrix.count * 4),4).setUsage(qi)),
                h.setAttribute("gesture", new Cn(new Float32Array(f.instanceMatrix.count * 4),4).setUsage(qi)),
                (f.customDepthMaterial = r.depth))
              : (f.customDepthMaterial = this.motion.depth),
          (f.frustumCulled = !1),
          f.instanceMatrix.setUsage(qi),
          (f.castShadow = !0),
          (f.receiveShadow = !0),
          (f.count = 0),
          (this.models[a] = f),
          (Un.includes(a)||a==="site"||a==="ripe") && this.construction.bind(f),
          this.scene.add(f),
          c)
        ) {
          let u = new fi(h.clone(), e, f.instanceMatrix.count);
          u.geometry.setAttribute(
            "presence",
            new Cn(new Float32Array(u.instanceMatrix.count), 1).setUsage(qi),
          ),
            (u.frustumCulled = !1),
            (u.customDepthMaterial = n),
            (u.castShadow = u.receiveShadow = !0),
            u.instanceMatrix.setUsage(qi),
            (u.count = 0),
            (this.models[a + "Fade"] = u),
            this.scene.add(u);
        }
      }
      (this.colors = new Map()),
        (this.matrix = new Yt()),
        (this.rotation = new Yt()),
        (this.ring = new ve(new Mr(3.65, 4, 48), new Fi({ color: "#fff79c", side: Me }))),
        (this.ring.rotation.x = -Math.PI / 2),
        (this.ring.visible = !1),
        this.scene.add(this.ring),
        (this.entities = []),
        (this.mines = []),
        (this.beams = []),
        (this.locomotion = new Vr()),
        (this.center = new L(510, 0, 368)),
        this.reset(),
        this.resize(),
        addEventListener("resize", () => this.resize());
    }
    clearFactions() {
      for (let t of [this.banners, this.emblems]) {
        for (let e of t.values()) this.scene.remove(e), e.material.map.dispose(), e.material.dispose();
        t.clear();
      }
      this.colors.clear(), (this.mines = []);
    }
    setFactions(t) {
      for (let e of t) {
        let [n, s, , , , r] = e,
          o = new Ct(e[7]),
          a = (e[7] = "#" + o.getHexString()),
          c = s;
        if (this.banners.get(n)?.userData.label === c && this.colors.get(n)?.equals(o)) continue;
        for (let f of [this.banners, this.emblems]) {
          let u = f.get(n);
          u && (this.scene.remove(u), u.material.map.dispose(), u.material.dispose());
        }
        let l = mf(c, r, a);
        (l.userData.label = c), (l.visible = !1), this.banners.set(n, l), this.scene.add(l);
        let h = pf(c, a, e[4]);
        h.layers.set(1), (h.visible = !1), this.emblems.set(n, h), this.scene.add(h), this.colors.set(n, o);
      }
    }
    resize() {
      (this.aspect = innerWidth / innerHeight),
        this.renderer.setSize(innerWidth, innerHeight, !1),
        this.wide && this.reset(),
        this.updateCamera();
    }
    reset() {
      (this.wide = !0), this.center.set(510, 0, 368);
      let t = innerWidth > 650 ? Math.max(1100, (980 * innerWidth) / (innerWidth - 230)) : 1100;
      (this.span = Math.max(850, (t * innerHeight) / innerWidth)),
        (this.labelLeft = 0),
        (this.labelRight = innerWidth),
        this.campFocus &&
          innerWidth > 870 &&
          ((this.labelLeft = document.getElementById("info").getBoundingClientRect().right + 4),
          (this.labelRight = document.getElementById("tools").getBoundingClientRect().left - 4),
          (this.span = Math.max(this.span, (1024 * innerHeight) / (this.labelRight - this.labelLeft))),
          (this.center.x -=
            ((this.labelLeft + this.labelRight - innerWidth) * this.span) / (2 * innerHeight)));
    }
    go(t, e = 98) {
      (this.wide = !1), this.center.set(t.x, 0, t.z), (this.span = e);
    }
    updateCamera() {
      let t = 1 - Mn.smoothstep(Math.log(this.span), Math.log(38), Math.log(780)),
        e = 30 + 16 * t,
        n = Mn.degToRad(e / 2),
        s = 0.085 + 0.966*t + .338*(1-Mn.smoothstep(this.span,20,57)),
        r = this.span / (2 * Math.tan(n));
      (this.center.y = this.land.height(this.center.x, this.center.z) +
          this.landscape.ridgeHeight(this.center.x,this.center.z)*(1-Mn.smoothstep(this.span,32,85))),
        Object.assign(this.camera, { fov: e, aspect: this.aspect, near: r * 0.025, far: r * 10 }),
        this.camera.position.set(0, Math.cos(s), Math.sin(s)).multiplyScalar(r).add(this.center);
      let o = this.camera.position;
      (o.y = Math.max(o.y, this.land.height(o.x, o.z) + this.landscape.ridgeHeight(o.x,o.z) + 3.9)),
        this.camera.lookAt(this.center),
        this.camera.updateProjectionMatrix(),
        this.camera.updateMatrixWorld(),
        (this.focalPixels = innerHeight * this.camera.projectionMatrix.elements[5] * 0.5),
        (this.scene.fog.near = r * (1.26 - .17 * t)),
        (this.scene.fog.far = r * (3.68 - .73 * t)),
        this.viewBox.makeEmpty();
      for (let { east: a, north: c, point: l } of this.footprint)
        this.planePoint(a, c, this.center.y, l), this.viewBox.expandByPoint(l);
    }
    planePoint(t, e, n, s) {
      let r = this.camera.position;
      s.set(t,e,0).unproject(this.camera).sub(r).normalize();
      return s.multiplyScalar(Math.min(this.camera.far*.33,(r.y-n)/Math.max(.001,-s.y))).add(r);
    }
    screen(t, e, sandOnly=false) {
      return this.land.pointAt(this.camera, {
        x: (t / innerWidth) * 2 - 1,
        y: 1 - (e / innerHeight) * 2,
      }, sandOnly);
    }
    pan(t, e, n) {
      this.wide = !1;
      let s = (e / innerWidth) * 2 - 1,
        r = 1 - (n / innerHeight) * 2,
        o = 1 / 0;
      for (let a = 0; a < 5; a++) {
        let c = this.planePoint(s, r, t.y, this.cursor),
          l = c.distanceToSquared(t);
        if (l < 1e-5 || l >= o) break;
        (o = l),
          (this.center.x += t.x - c.x),
          (this.center.z += t.z - c.z),
          this.bound(),
          this.updateCamera();
      }
    }
    bound() {
      (this.center.x = Math.max(0, Math.min(1024, this.center.x))),
        (this.center.z = Math.max(0, Math.min(752, this.center.z)));
    }
    zoom(t, e = innerWidth / 2, n = innerHeight / 2) {
      this.wide = !1;
      let s = this.screen(e, n);
      (this.span = Math.max(16, Math.min(Math.max(925, 1120 / this.aspect, this.span), this.span * t))),
        this.updateCamera(),
        this.pan(s, e, n);
    }
    bounds() {
      let { min: t, max: e } = this.viewBox,
        n = Math.max(0, t.x),
        s = Math.min(1024, e.x),
        r = Math.max(0, t.z),
        o = Math.min(752, e.z);
      return {
        x: Math.round((n + s) / 2),
        z: Math.round((r + o) / 2),
        width: Math.ceil(s - n),
        height: Math.ceil(o - r),
      };
    }
    diff({ capacity: t, remove: e, add: n, update: s, shots: r, tick: o, full, paused, destroyed }) {
      this.paused=!!paused;
      t && (this.clearReplication(), (this.entities = Array(t))), (this.tick = o);
      const incoming = this.effects.incoming ??= new Set();
      incoming.clear();
      for (let shot=0;shot<r.length;shot+=2) {
        const attacker=this.entities[r[shot]]?.kind;
        if(attacker==="heavy"||attacker==="siege"||attacker==="rider")incoming.add(r[shot+1]);
      }
      if(!MULTIPLAYER&&!full&&destroyed?.length){
        for(const building of destroyed)this.effects.destroy(this,building);
      }
      for (const slot of e) {
        const removed = this.entities[slot];
        if (MULTIPLAYER && removed && Un.includes(removed.kind) && !(removed.flags & 1)) this.effects.emit(this,removed,true);
        if (removed && ji.includes(removed.kind)) {
          this.effects.emit(this,removed);
          if (removed.kind !== "worker") this.legions.loss(this,removed,0);
        }
        this.entities[slot] = null;
      }
      for (let [a, c, l, h, f, u] of n){
        const previous=this.entities[a];
        const unit=this.entities[a] = { slot: a, id: c, owner: l, kind: h, hp: f, flags: u };
        if(Un.includes(h))trackBuilding(unit,previous?.id===c?previous.flags:null,this.inkTime,full||t);
      }
      for (let a = 0; a < s.length; a += 3) {
        let c = this.entities[s[a]];
        if (c.hp > s[a+1]) {
          this.effects.emit(this,c);
          if (ji.includes(c.kind) && c.kind !== "worker") this.legions.loss(this,c,s[a+1]);
        }
        const previousFlags=c.flags;
        (c.hp = s[a + 1]), (c.flags = s[a + 2]);
        if(Un.includes(c.kind))trackBuilding(c,previousFlags,this.inkTime,full||t);
      }
      for (let a = 0; a < r.length; a += 2) {
        let c = this.entities[r[a]],
          l = this.entities[r[a + 1]];
        if (c && l) {
          let h = o * 100,
            f = { start: c, end: l, from: h, until: h + (c.kind === "siege" ? 720 : 285), expires: 0 };
          this.beams.push(f);
        }
      }
    }
    clearReplication() {
      this.effects.reset();
      this.march.clear();
      this.scenery.bend.clear();
      this.scenery.previous=null;
      this.legions.clear();
      for (const drop of this.daylight.ripples) drop.w = 0;
      for (const poke of this.landscape.sandPokes) poke.w = 0;
      (this.entities = []), (this.campFocus = null), (this.beams = []), (this.locomotion = new Vr());
    }
    upload(t, e) {
      this.locomotion.push(this.tick, t, this.entities, e);
    }
    advanceCombat(t) {
      let e = this.locomotion.time,
        n = 0;
      for (let s of this.beams) {
        let { start: r, end: o, from: a, until: c } = s;
        if (c <= e || this.entities[r.slot] !== r || this.entities[o.slot] !== o) {
          if (c <= e && r.kind === "siege" && this.entities[o.slot] === o) this.effects.attack(this,s);
          r.attack === s && (r.attack = null);
          continue;
        }
        e >= a - 200 && (r.attack = s), e >= a && (s.expires = t + c - e), (this.beams[n++] = s);
      }
      this.beams.length = n;
    }
    layoutEmblems(t) {
      let e = t < 5 ? 20 : t < 11 ? 24 : 26,
        n = Array.from(this.emblems.values()).filter((o) => o.visible),
        s = (o) => (o.userData.anchor.owner === this.campFocus?.id ? 2 : o.userData.bot ? 0 : 1);
      n.sort((o, a) => s(a) - s(o));
      let r = [];
      for (let o of n) {
        let a = o.userData,
          c = this.cursor.copy(o.position).project(this.camera);
        if (Math.abs(c.x) > 1 || Math.abs(c.y) > 1 || Math.abs(c.z) > 1) {
          o.visible = !1;
          continue;
        }
        let l = ((c.x + 1) * innerWidth) / 2,
          h = ((1 - c.y) * innerHeight) / 2,
          f = Math.round(e * a.aspect);
        (a.width = f),
          (a.height = e),
          (a.x =
            Mn.clamp(
              Math.round(l - f / 2),
              this.wide ? this.labelLeft : 0,
              (this.wide ? this.labelRight : innerWidth) - f,
            ) +
            f / 2);
        let u = [0, -0.5, 0.5, -1, 1].find((d) => {
          let x = Math.round(h) + d * e;
          return (
            x >= e / 2 &&
            x <= innerHeight - e / 2 &&
            !r.some((g) => Math.abs(g.x - a.x) < (f + g.width) / 2 && Math.abs(g.y - x) < e)
          );
        });
        if (u === void 0) {
          o.visible = !1;
          continue;
        }
        (a.y = Math.round(h) + u * e),
          o.center.set(0.5 + (l - a.x) / f, 0.5 + (a.y - h) / e),
          o.scale.set(f / this.focalPixels, e / this.focalPixels, 1),
          r.push(a);
      }
    }
    pick(t, e) {
      if (this.overview) {
        for (let o of this.emblems.values()) {
          if (!o.visible) continue;
          let a = o.userData;
          if (Math.abs(a.x - t) <= a.width / 2 && Math.abs(a.y - e) <= a.height / 2) return a.anchor;
        }
        return this.groundAt(t, e);
      }
      const formation = this.legions.pick(this,t,e);
      if (formation) return formation;
      let n = null,
        s = 1 / 0,
        r = new L();
      for (let o of [...this.entities, ...this.mines]) {
        if (o?.x == null || (ji.includes(o.kind) && o.kind !== "worker")) continue;
        let a = Un.includes(o.kind),
          c = a ? (o.kind === "farm" ? 1 : o.kind === "hq" || o.kind === "tower" ? 4 : 2.7) : 1.22;
        if (
          (r.set(o.x, this.land.height(o.x, o.z) + c, o.z).applyMatrix4(this.camera.matrixWorldInverse),
          r.z >= -this.camera.near)
        )
          continue;
        let l = this.focalPixels / -r.z;
        r.applyMatrix4(this.camera.projectionMatrix);
        let h = Math.hypot((r.x + 1) * innerWidth * 0.5 - t, (1 - r.y) * innerHeight * 0.5 - e),
          f = a ? 4.4 : o.kind === "ore" ? 2.3 : 1.3;
        h < Math.max(12, f * l) && h < s && ((n = o), (s = h));
      }
      return n ?? this.groundAt(t, e);
    }
    groundAt(t, e) {
      if (!this.influence.visible && !this.influence.resources) return null;
      let n = this.screen(t, e),
        s = sn(n);
      if (n.x < 0 || n.z < 0 || n.x >= 1024 || n.z >= 752 || we[s] === "sea") return null;
      let r = Math.abs(this.influence.owners[s]);
      return !r && !this.influence.resources ? null : { x: n.x, z: n.z, kind: "tile", owner: r };
    }
    draw(t, e, n, s, r, o = 0, a = 0, c = 0, l = 1) {
      let h = this.models[l < 1 ? t + "Fade" : t];
      if (h.count >= h.instanceMatrix.count) return;
      this.colors.has(r) || this.colors.set(r, new Ct(r ? Ka(r) : "#ffffff")),
        this.matrix.makeScale(s, s, s),
        a && this.matrix.multiply(this.rotation.makeRotationY(a)),
        this.matrix.setPosition(e, this.land.height(e, n) + o, n),
        h.setMatrixAt(h.count, this.matrix);
      let f = h.geometry.attributes.stridePhase;
      f && (f.array[h.count] = c),
        l < 1 && (h.geometry.attributes.presence.array[h.count] = l),
        h.setColorAt(h.count++, this.colors.get(r));
    }
    render(t, e) {
      this.updateCamera(), this.motion.update(t, this.span);
      this.motion.viewer.value.copy(this.camera.position);
      if(!this.paused)this.inkTime+=Math.max(0,Math.min(100,t-(this.lastPaint??t)));
      this.lastPaint=t;
      this.influence.uniforms.washTime.value=this.inkTime*.001;
      this.construction.begin();
      let n = (8 * innerHeight) / this.span;
      (this.overview = this.influence.visible && !this.influence.resources && (n < 19||this.span>=440)),
        (this.influence.uniforms.overview.value = this.influence.resources||!this.influence.visible?0:Mn.smoothstep(this.span,175,440)),
        (this.influence.uniforms.density.value = this.renderer.getPixelRatio());
      for (let l of this.banners.values()) l.visible = !1;
      for (let l of this.emblems.values()) l.visible = !1;
      let s = [];
      for (let l of Object.values(this.models)) l.count = 0;
      this.locomotion.advance(t), this.advanceCombat(t);
      this.legions.begin(t);
      let r = Math.max(1, Math.min(3.8, this.span / 175));
      for (let l of this.entities) {
        if (l?.toX == null) continue;
        let h = Un.includes(l.kind);
        if ((h || this.locomotion.sample(l), this.overview)) {
          let u = this.emblems.get(l.owner);
          u &&
            !(l.flags & 1) &&
            (l.kind === "hq" || (l.kind === "town" && !u.visible)) &&
            (u.position.set(l.x, this.land.height(l.x, l.z) + 1, l.z),
            (u.visible = !0),
            (u.userData.anchor = l));
          continue;
        }
        let f = l.flags & 1 ? "site" : l.kind === "farm" && l.flags & 4 ? "ripe" : l.kind;
        if (f === "hq") {
          let u = this.banners.get(l.owner);
          if (u) {
            let d = Math.min(100, innerWidth * 0.18) / this.focalPixels;
            u.position.set(l.x, this.land.height(l.x, l.z) + 10.5, l.z),
              u.scale.set(d, d / 4.4, 1),
              (u.visible = !0);
          }
        }
        if(h) s.push(l);
        if (l.x < this.viewBox.min.x-20 || l.x > this.viewBox.max.x+20 ||
            l.z < this.viewBox.min.z-36 || l.z > this.viewBox.max.z+20) continue;
        if(h){
          const mesh=this.models[f];
          if(mesh.count>=mesh.instanceMatrix.count)continue;
          this.draw(f,l.x,l.z,1,l.owner);
          this.construction.place(mesh,l,this.land.height(l.x,l.z),this.inkTime,!this.influence.resources&&this.span<255);
        }
        else if(l.kind === "worker") drawMember(this,l,r,t);
        else this.legions.queueUnit(l);
      }
      this.legions.draw(this,drawMember);
      this.effects.ruins.draw(this,t);
      this.construction.upload();
      if (this.overview) this.layoutEmblems(n);
      else {
        for (let l of this.mines) this.draw("ore", l.x, l.z, l.ore === 0 ? 0.38 : l.rich ? 1.42 : 1, 0);
        const ruins=this.effects.ruins.active;
        const occupied=ruins.size?s.concat(Array.from(ruins.values(),item=>item.building)):s;
        this.scenery.update(this.bounds(), occupied, this.mines, this.span);
        this.scenery.bend.update(this.scenery.canopies,this.legions,t,this.span,this.effects);
        this.campLife.update(this, s, t);
      }
      for (let l of Object.values(this.scenery.meshes)) l.visible = !this.overview;
      for (let l of Object.values(this.models)) {
        if (!l.count) continue;
        l.instanceMatrix.clearUpdateRanges(),
          l.instanceMatrix.addUpdateRange(0, l.count * 16),
          (l.instanceMatrix.needsUpdate = !0);
        let { stridePhase: h, presence: f, pose: u } = l.geometry.attributes;
        for (let d of [h, f, u, l.geometry.attributes.spring,l.geometry.attributes.gesture,l.geometry.attributes.assembly])
          d && (d.clearUpdateRanges(), d.addUpdateRange(0, l.count * d.itemSize), (d.needsUpdate = !0));
        l.instanceColor.clearUpdateRanges(),
          l.instanceColor.addUpdateRange(0, l.count * 3),
          (l.instanceColor.needsUpdate = !0);
      }
      (this.ring.visible = !!e && e.x != null),
        this.ring.visible && this.ring.position.set(e.x, this.land.height(e.x, e.z) + 0.48, e.z);
      this.landscape.bridges.visible = !this.overview && !this.influence.resources && this.span < 440;
      this.landscape.rocks.visible = !this.overview && !this.influence.resources && this.span < 224;
      this.landscape.ridge.visible = !this.overview && !this.influence.resources && this.span < 310;
      this.effects.update(this,t);
      this.daylight.sky.update(this,t);
      let a = Math.min(136, this.span * (0.8 + 0.47 * this.aspect));
      this.sun.position.copy(this.center).add(this.shadowOffset),
        this.sun.target.position.copy(this.center);
      let c = !this.overview&&!this.influence.resources&&this.span < [78,155,207][this.daylight.tier];
      (this.sun.castShadow = c),
        c &&
          (Object.assign(this.sun.shadow.camera, {
            left: -a,
            right: a,
            bottom: -a,
            top: a,
            near: 1,
            far: 370,
          }),
          this.sun.shadow.camera.updateProjectionMatrix()),
        this.daylight.draw(this,t);
    }
  };
  function Vx(i) {
    let t = i.getContext("2d");
    t.scale(i.width / 160, i.height / 200),
      (t.fillStyle = "#e7dec5"),
      t.fillRect(0, 0, 160, 200),
      (t.strokeStyle = "#8a7045"),
      t.strokeRect(3, 3, 154, 194),
      (t.fillStyle = "#859880"),
      t.fill(
        new Path2D(
          "M4 4H69L64 7 52 9 47 10 40 14 39 21 35 23 33 20 34 11 27 12 22 10 13 9 7 7Z M21 34L25 30 32 26 40 24 46 26 43 32 40 37 32 42 24 40Z M141 4L143 6 145 4Z",
        ),
      ),
      (t.lineWidth = 2),
      t.stroke(
        new Path2D(
          "M154 8L147 17M135 35L130 45M126 64L126 75M125 105L120 116M97 145L90 154M64 188L53 191M18 165L17 154M36 112L38 102M33 74L28 63",
        ),
      ),
      (t.fillStyle = "#534f39");
    for (let [e, n] of [
      [94, 15],
      [102, 17],
      [50, 54],
      [57, 55],
      [58, 61],
      [60, 60],
      [53, 64],
      [51, 62],
      [49, 60],
      [57, 68],
      [74, 70],
      [77, 65],
      [80, 69],
      [84, 64],
      [81, 72],
      [98, 62],
      [112, 74],
      [89, 86],
      [82, 110],
      [86, 115],
      [77, 116],
      [92, 117],
      [103, 110],
      [107, 115],
      [111, 118],
      [79, 122],
      [67, 126],
      [71, 135],
      [74, 137],
      [58, 136],
      [61, 145],
      [48, 140],
      [40, 145],
      [34, 147],
      [29, 152],
      [66, 144],
      [73, 151],
      [84, 143],
      [87, 151],
      [99, 136],
      [101, 129],
      [92, 131],
      [67, 162],
      [60, 167],
      [62, 174],
      [55, 186],
      [57, 186],
    ])
      t.beginPath(), t.arc(e, n, 1.65, 0, Math.PI * 2), t.fill();
  }
  function cl(i) {
    i.save(), i.scale(0.5, 0.5), (i.fillStyle = "#96a69b");
    for (let t of qa) {
      i.beginPath();
      for (let e of t) i.lineTo(...e);
      i.fill();
    }
    (i.fillStyle = i.strokeStyle = "#7d5634"), (i.lineWidth = 4);
    for (let [, t, e] of Ya) i.fillRect(t - 4, e - 4, 8, 8);
    for (let [t, e] of Oc) i.beginPath(), i.moveTo(...t), i.lineTo(...e), i.stroke();
    i.restore();
  }
  var ll = class {
    constructor(t) {
      (this.scene = t),
        (this.inset = document.getElementById("southSea")),
        Vx(this.inset),
        (this.dashes = document.getElementById("dashes")),
        (this.point = new L());
    }
    project([t, e]) {
      let n = this.point.set(t, 0, e).project(this.scene.camera);
      return Math.abs(n.z) > 1 ? null : [((1 + n.x) * innerWidth) / 2, ((1 - n.y) * innerHeight) / 2];
    }
    draw(t) {
      let { scene: e } = this,
        n = !t || (!e.wide && e.span < 740);
      this.inset.hidden !== n && (this.inset.hidden = n);
      let { camera: s } = e,
        r = [s.position.x, s.position.y, s.position.z, s.fov, innerWidth, innerHeight].join("/");
      if (r === this.view) return;
      this.view = r;
      let o = Oc.map((a) => {
        let c = a.map((l) => this.project(l));
        return c.every(Boolean) ? "M" + c.join("L") : "";
      });
      this.dashes.setAttribute("d", o.join(""));
    }
  };
  var hl = class {
    constructor(t, e) {
      (this.scene = e),
        (this.chart = new ll(e)),
        (this.canvas = t),
        (this.context = t.getContext("2d")),
        (this.layer = document.createElement("canvas")),
        (this.layer.width = t.width),
        (this.layer.height = t.height);
      let n = (s) => {
        let r = t.getBoundingClientRect();
        (e.center.x = ((s.clientX - r.left) * 1024) / r.width),
          (e.center.z = ((s.clientY - r.top) * 752) / r.height),
          (e.wide = !1),
          e.bound();
      };
      (t.onpointerdown = (s) => {
        t.setPointerCapture(s.pointerId), n(s);
      }),
        (t.onpointermove = (s) => {
          t.hasPointerCapture(s.pointerId) && n(s);
        });
    }
    update(t) {
      let { owners: e } = this.scene.influence,
        n = this.layer.getContext("2d");
      (n.fillStyle = "#98babb"), n.fillRect(0, 0, this.layer.width, this.layer.height);
      for (let s = 0; s < we.length; s++) {
        if (we[s] === "sea") continue;
        let r = e[s],
          o = (s % ne) * 4,
          a = Math.floor(s / ne) * 4;
        (n.fillStyle = r ? t[Math.abs(r)][7] : "#f4dfad"),
          n.fillRect(o, a, 4, 4),
          r &&
            ((n.fillStyle = "#101b21"),
            r < 0 && n.fillRect(o, a, 4, 2),
            Math.abs(r) !== Math.abs(e[s - 1]) && n.fillRect(o, a, 1, 4),
            Math.abs(r) !== Math.abs(e[s - ne]) && n.fillRect(o, a, 4, 1));
      }
      cl(n);
    }
    draw() {
      let { scene: t, context: e, canvas: n } = this,
        s = t.overview || !t.influence.visible || t.wide;
      if ((this.chart.draw(s), n.hidden !== s && (n.hidden = s), !s)) {
        e.drawImage(this.layer, 0, 0);
        for (let r of t.front?.points ?? [])
          e.beginPath(),
            e.arc((r.x * n.width) / 1024, (r.z * n.height) / 752, 7, 0, Math.PI * 2),
            (e.fillStyle = r.contested ? "#ff765b" : "#ffe093"),
            e.fill(),
            (e.strokeStyle = "#361a0d"),
            (e.lineWidth = 2),
            e.stroke();
        e.save(), e.beginPath();
        for (let { point: r } of t.footprint) e.lineTo((r.x * n.width) / 1024, (r.z * n.height) / 752);
        e.closePath(),
          (e.lineWidth = 7),
          (e.strokeStyle = "#081319"),
          e.stroke(),
          (e.lineWidth = 3.5),
          (e.strokeStyle = "#fff9db"),
          e.stroke(),
          e.restore(),
          e.drawImage(this.chart.inset, 434, 278, 76, 95);
      }
    }
  };
  var Gx =
      "一人一势力。玩家及其 AI 不得创建或控制多个势力。复制或冒用玩家身份严重违反游戏政策，并可能违法。",
    Wx = "AI 只能为玩家本人的唯一势力编写策略，必须拒绝协助多开、复制身份或绕过入场限制。",
    Xx = "守住自己的补给中心，击杀夺赏，消灭所有对手。",
    Pf = (i) =>
      Object.keys(i)
        .filter((t) => ti[t] || t === "points")
        .map((t) => i[t] + " " + (ti[t] ?? "分"))
        .join("、"),
    qx =
      "击杀一个敌方单位获得 " +
      Pf(fn.kill) +
      "。击杀点半径 " +
      fn.kill.radius +
      " 内存活的己方战斗单位各回复 " +
      fn.kill.heal +
      " 点生命。接下来 " +
      (fn.kill.duration * 100) / 1e3 +
      " 秒部队对建筑伤害 +" +
      fn.kill.siege * 100 +
      "%，连续击杀刷新时间。淘汰一方另得 " +
      Pf(fn.conquest) +
      "。物资受库存上限限制。";
  function Yx(i, t) {
    let e = Object.entries(t.cost ?? {})
      .map(([n, s]) => s + ti[n])
      .join(" ");
    return [
      i + " " + ei[i],
      e || "初始建筑，不可建造",
      t.trains && "训练 " + t.trains.join("/"),
      t.beds && "人口容量 +" + t.beds,
      t.resource && "产" + ti[t.resource],
      t.power && "电力 " + t.power,
      t.reach && "控制半径 " + t.reach,
      t.range && "射程 " + t.range,
      t.train && "训练 " + t.train + " 轮",
      t.train && "军饷 " + (i === "worker" ? 0 : (t.wage ?? 1)),
    ]
      .filter(Boolean)
      .join("，");
  }
  function Lf(i = "") {
    let t = (e) =>
      Object.entries(e).map(([n, s]) => Yx(n, s)).join(`
`);
    return `《山河争衡》公平游戏规则（玩家与 AI 必读）
${Gx}
${Wx}
不得索取、读取、复制或分享玩家的身份凭证。不得通过更换浏览器、设备或身份另开势力。已有势力请用原浏览器和原地址重连。

最终目标
${Xx}
请在遵守以上规则的前提下，为我的势力编写从开局到终局的自动对战策略。稳住生产和防守后主动出击，每消灭一方就寻找下一个对手。沿途建立据点，维持补给，持续扩张连通领土。暂时没有对手时继续发展和扩张，直到战局结束。
${i ? "我的打法偏好是「" + i + "」。" : ""}打法偏好只影响实现目标的方式。没有指定时，兼顾发展、防守、扩张和进攻。以后我提出修改或贴出演练报错时，请保留以上规则和目标并给出修正后的完整文件。

交付要求
请生成可下载的 UTF-8 文件 strategy.json，最大 ${Ja} 字节。若无法附文件，给出一个 JSON 代码块。文件中只放合法 JSON，不加注释、Markdown、程序代码或多余字段。每 ${100} 毫秒选择一个计划。请参考下列合法示例并根据偏好调整。
{"version":1,"thresholds":{"units":10},"plans":{"grow":{"build":["lumber","farm","barracks","outpost","quarry","house"],"expand":["outpost","lumber","farm","house","farm","town"],"train":["worker","guard"],"workers":64},"fight":{"build":["lumber","farm","barracks","outpost","quarry","house","range"],"expand":["outpost","lumber","farm","house","farm","outpost","town","mill","tower","farm"],"train":["worker","guard","archer"],"workers":96,"attack":"nearest","send":160,"priority":"hq"}},"rules":[{"when":{"units":true,"shield":false},"then":"fight"}],"default":"grow"}

规则格式
- version 固定为 1。plans 定义 1 到 32 个命名计划。rules 是最多 64 条规则的数组，每项只有 when 和 then。每条规则的 when 是条件对象，所有条件都满足才命中。按顺序采用第一个命中项的 then 指定的计划，否则采用 default。then 和 default 都必须是已有的计划名。
- thresholds 可省略或只覆盖部分默认值。默认 food 35、wood 30、stone 10、ore 8、coin 20、units 10、age 450。资源为 0 到 9999 的整数，units 为 0 到 ${240} 的己方单位总数（含工人），age 为 0 到 36000 的本局存活轮数。
- when 中值只能为 true 或 false。上述七项中 true 代表达到门槛，false 代表低于门槛。另有 shield 起兵保护和 lowPower 缺电两个开关。禁止添加其他条件和比较表达式。
- 计划只允许以下可选字段，空计划为 {}。选中计划在这一轮完整替代其他计划，没有跨轮变量。
- build 是最多 32 个可建建筑英文代号的数组。按顺序补足固定数量，重复两次表示需要两座。资源或地块不足时跳过。只用 build 时同时开一个工地。
- expand 是最多 32 个可建建筑代号的数组。默认请在发展和出征计划里都写非空 expand，按清单持续扩建哨站、粮木、住宅、防务和城镇中心。build 优先，超出固定目标的建筑按 expand 的顺序和比例循环补建。已建和在建都计数。每方最多 256 座，最多同时施工 3 处。哨站和新城优先拓展连通领土。
- 扩建时请在 train 中保留 worker，并为 workers 留足上限（如 96）。实际按采集岗位加 3 人招工，缺粮时优先派工产粮。征兵会为扩张留木钱和维护费余量。
- train 是最多 8 个兵种英文代号的数组，按顺序尝试征兵。workers 限制工人数量，含在训工人。farm 限制派工的农庄数。workers、farm 和 send 均为 0 到 ${240} 的整数。
- attack 只能选 nearest（距出生点最近）或 weakest（单位最少），自动跳过受保护对手。出击提前结束 30 秒保护。send 指出征人数，不填则全军出动。priority 为目标建筑或兵种英文代号，指定 hq 时若敌方大本营已毁则优先攻打 town。rally 为留守集结点 home、west 或 east，默认 home。
- 开局不足 15 人时由默认策略机器人补齐。各方独立交战。失去最后一座完工的 hq 或 town 立即淘汰，本局不能复活。保护己方补给中心，进攻时优先摧毁敌方的中心。
- 独占西仓或东仓 10 秒，每 5 秒得 18 粮、6 铁和 1 分。至少两方参战后只剩一方持续 60 秒即统一，无时间上限。
- ${qx}攻城加成与军令相加。

经济与战斗
开局有大本营、2 工人、10 人口、72 粮、150 木、20 石、8 铁、110 钱。每 ${5e3 / 1e3} 秒结算。每座采集建筑需 1 名到岗工人，另留人施工。人口每两人耗 1 粮，税收受平民比例影响，缺粮或欠饷会停训。单位和训练队列都占用人口，上限 ${240}。先保证粮木、工人和净收入，再扩建与征兵。资源不足或无合适地块时要有备选行动，避免重复卡在同一目标。
至少两方参战后，纪元第 30 秒起每 60 秒投放一次军需，在战势力获得物资。每组三种军令随机各出现一次，全场效果持续 35 秒。军令不能直接写入 when，可用库存门槛调度，考虑用 arsenal 训练 siege。
${Object.values($a).map(
  (e) => e.name + " " + e.wood + " 木、" + e.coin + " 钱、" + e.ore + " 铁，" + e.bonus,
).join(`
`)}
农庄、渔场、伐木场、采石场和矿场按资源格累计实际采集时间，每 ${300 / 4} 秒减产 ${100 / 4} 个百分点，${5} 分钟耗尽。每个完整停采的结算分钟恢复 12 次采集量，新纪元重置。库存与当期产粮不够时，当期就会饿死士兵，缺口越大损失越多。工人和工程兵保留。
设施须与大本营或城镇中心连通。供能距离 24，高地风车额外供电 6，缺电会使防御设施停火、训练减速。长枪克骑兵，骑兵克远程，弩兵克重甲，投石车适合拆建筑。受威胁时留兵防守。

建筑与费用
${t(Ze)}

兵种与费用
${t(ni)}

交付前检查开局、缺资源和出击时命中的计划，确保计划名、条件、建筑和兵种代号全部有效。`;
  }
  async function Jc(i) {
    if (!/\.json$/i.test(i.name)) throw Error("请选择 .json 规则文件");
    if (!i.size || i.size > Ja) throw Error("请选择非空的 JSON 文件，最大 16 KiB");
    let t;
    try {
      t = new TextDecoder("utf-8", { fatal: !0 }).decode(await i.arrayBuffer());
    } catch {
      throw Error("请将 .json 文件保存为 UTF-8 编码");
    }
    try {
      JSON.parse(t);
    } catch {
      throw Error("请上传有效的 JSON 文件，去掉 Markdown 代码围栏和注释");
    }
    return { kind: "rules", code: t };
  }
  function Df(i, t, e) {
    let n = i("studio"),
      s = i("file"),
      r = i("chooseFile"),
      o = i("feedback"),
      a = i("fileName").textContent,
      c = i("fileSize").textContent,
      l,
      h,
      f,
      u = !1,
      d = !1;
    async function x(_, v) {
      let A = Lf(v);
      try {
        await navigator.clipboard.writeText(A),
          (_.textContent = "已复制，去和 AI 聊聊打法"),
          clearTimeout(_.resetTimer),
          (_.resetTimer = setTimeout(() => (_.textContent = "复制 AI 提示词"), 2600));
      } catch {
        let E = i("promptText");
        (E.value = A), i("copyHelp").showModal(), E.focus(), E.select();
      }
    }
    (i("guideCopy").onclick = (_) => x(_.currentTarget, "")),
      (i("joinCopy").onclick = (_) => x(_.currentTarget, "")),
      (i("copyPrompt").onclick = (_) => x(_.currentTarget, i("request").value.trim())),
      (i("closeCopyHelp").onclick = () => i("copyHelp").close()),
      (i("edit").onclick = () => {
        l && (n.hidden = !1);
      }),
      (i("close").onclick = () => (n.hidden = !0));
    function g() {
      (r.disabled = u),
        (i("try").disabled = i("publish").disabled = u || !f),
        (i("undo").disabled = u || !d);
    }
    function p() {
      (h = f = null),
        (s.value = ""),
        r.classList.remove("ready", "dragging"),
        (i("fileName").textContent = a),
        (i("fileSize").textContent = c),
        (o.textContent = ""),
        g();
    }
    async function m(_) {
      if (!l || u || !_.length) return;
      let v = _[0],
        A = _.length;
      if ((p(), A !== 1)) {
        o.textContent = "请一次选择一个策略文件";
        return;
      }
      (h = v), (o.textContent = "正在读取文件\u2026");
      try {
        let E = await Jc(v);
        if (h !== v) return;
        (f = E),
          r.classList.add("ready"),
          (i("fileName").textContent = v.name),
          (i("fileSize").textContent =
            (v.size < 1024 ? v.size + " B" : (v.size / 1024).toFixed(1) + " KiB") +
            " \xB7 点击更换文件"),
          (o.textContent = ""),
          g();
      } catch (E) {
        h === v && (o.textContent = E.message);
      }
    }
    (r.onclick = () => s.click()),
      (s.onchange = () => m(s.files)),
      (r.ondragover = (_) => {
        _.preventDefault(), u || r.classList.add("dragging");
      }),
      (r.ondragleave = () => r.classList.remove("dragging")),
      (r.ondrop = (_) => {
        _.preventDefault(), r.classList.remove("dragging"), m(_.dataTransfer.files);
      });
    function M(_) {
      if (!(!l || u || (_ === "undo" ? !d : !f))) {
        if (!t(_, { id: l, ...(_ === "undo" ? {} : f) })) {
          o.textContent = "正在重连战场，请稍后重试";
          return;
        }
        (u = !0), g(), (o.textContent = _ === "undo" ? "正在回滚\u2026" : "正在验证策略\u2026");
      }
    }
    return (
      (i("try").onclick = () => M("preview")),
      (i("publish").onclick = () => M("publish")),
      (i("undo").onclick = () => M("undo")),
      {
        setOwner(_) {
          l !== _ &&
            ((l = _),
            (u = d = !1),
            (i("edit").hidden = !l),
            (n.hidden = !0),
            (i("request").value = ""),
            (i("current").textContent = ""),
            p());
        },
        update(_) {
          _.id === l &&
            ((d = _.undo),
            g(),
            (i("current").textContent = _.kind
              ? (_.eliminated ? (_.waiting != null ? "候补中" : "已淘汰，下局生效") : "运行中") +
                " \xB7 JSON 规则 \xB7 v" +
                _.version
              : "尚未发布策略"));
        },
        feedback(_) {
          (u = !1),
            _.published ? (p(), (n.hidden = !0)) : ((o.textContent = _.text), g()),
            n.hidden && e(_.text);
        },
      }
    );
  }
  function ul(i) {
    let t = vi[i];
    return t ? t.x + " / " + t.z + " 附近" : "全图随机";
  }
  function Zx(i, t) {
    let e = i.getContext("2d");
    (e.fillStyle = "#123339"), e.fillRect(0, 0, i.width, i.height);
    let n = i.width / ne;
    for (let [r, o] of we.entries())
      o !== "sea" && ((e.fillStyle = Hs[o]), e.fillRect((r % ne) * n, Math.floor(r / ne) * n, n, n));
    cl(e);
    let s = vi[t];
    s &&
      (e.save(),
      e.translate((s.x * n) / Ye, (s.z * n) / Ye),
      e.beginPath(),
      e.arc(0, 0, (ff * n) / Ye, 0, Math.PI * 2),
      (e.fillStyle = "#a9201899"),
      e.fill(),
      (e.lineWidth = 5),
      (e.strokeStyle = "#421a12"),
      e.stroke(),
      (e.lineWidth = 2.5),
      (e.strokeStyle = "#fff2bd"),
      e.stroke(),
      e.beginPath(),
      e.arc(0, 0, 5, 0, Math.PI * 2),
      (e.fillStyle = "#bb3321"),
      e.fill(),
      e.stroke(),
      e.restore());
  }
  function Uf(i, t, e) {
    let n = i("spawnPicker"),
      s = i("spawnMap"),
      r = i("saveSpawn"),
      o = i("spawnSelection"),
      a = i("randomSpawn"),
      c = i("cancelSpawn"),
      l = null,
      h = null,
      f = !1,
      u = null;
    function d(g) {
      if (!r.disabled) {
        if (g !== null && !Vc(g)) {
          o.textContent = "请在陆地上选点，仍为" + ul(u);
          return;
        }
        (u = g), Zx(s, g), (o.textContent = ul(g)), (a.disabled = g === null);
      }
    }
    function x(g) {
      (f = g),
        (r.disabled = c.disabled = !1),
        (r.textContent = g ? "保存偏好" : "确定"),
        (i("spawnWhen").textContent = g
          ? "下次入场生效，当前大本营不会移动。"
          : "加入后可在「我的部队」中随时修改。"),
        d(g ? h.spawnPreference : l),
        n.showModal(),
        s.focus();
    }
    return (
      (i("joinSpawn").onclick = () => x(!1)),
      (i("editSpawn").onclick = () => x(!0)),
      (c.onclick = () => n.close()),
      (n.oncancel = (g) => {
        r.disabled && g.preventDefault();
      }),
      (a.onclick = () => d(null)),
      (s.onclick = (g) => {
        let p = s.getBoundingClientRect();
        d(bn(((g.clientX - p.left) * ne * Ye) / p.width, ((g.clientY - p.top) * _i * Ye) / p.height));
      }),
      (s.onkeydown = (g) => {
        let p = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -ne, ArrowDown: ne }[g.key];
        if (!p) return;
        g.preventDefault();
        let m = (u ?? bn((ne * Ye) / 2, (_i * Ye) / 2)) + p;
        Vc(m) && d(m);
      }),
      (r.onclick = () => {
        f
          ? t("setSpawnPreference", { id: h.id, spawnPreference: u })
            ? ((r.disabled = c.disabled = !0), (o.textContent = "正在保存\u2026"))
            : (o.textContent = "连接中断，请重连后再试")
          : ((l = u),
            (i("joinSpawn").textContent = ul(l) + (l === null ? " \xB7 选点" : " \xB7 修改")),
            n.close());
      }),
      {
        get preference() {
          return l;
        },
        update(g) {
          if (((h = g), (i("mySpawn").hidden = !h), h)) {
            let p = ul(h.spawnPreference) + " \xB7 修改";
            i("editSpawn").textContent !== p && (i("editSpawn").textContent = p);
          } else f && n.close();
        },
        feedback(g) {
          if (((r.disabled = c.disabled = !1), g.error)) {
            o.textContent = g.error;
            return;
          }
          h &&
            (this.update({ ...h, spawnPreference: g.spawnPreference }),
            n.close(),
            e("出生地偏好已保存，下次入场生效"));
        },
      }
    );
  }
  function jc({ era: i, start: t, tick: e, leader: n, victory: s, leaderName: r, players: o }) {
    let a = Math.ceil((Math.max(0, n ? s - e : e - t) * 100) / 1e3),
      c = n ? r + "统一" : o + " 方";
    return (
      "第 " +
      i +
      " 纪元 \xB7 " +
      c +
      " " +
      String(Math.floor(a / 60)).padStart(2, "0") +
      ":" +
      String(a % 60).padStart(2, "0")
    );
  }
  function Kc(i) {
    let t = Math.ceil((Math.max(0, i) * 100) / 1e3),
      e = Math.floor(t / 3600),
      n = Math.floor(t / 60) % 60;
    return (e ? e + "时" : "") + (n ? n + "分" : "") + (t % 60) + "秒";
  }
  function Nf(i, t) {
    let e = i("career"),
      n = Array.from(i("rankTabs").children),
      s = "all",
      r,
      o;
    function a(l, h, f = !1) {
      let u = l.insertRow();
      for (let d of h) {
        let x = document.createElement(f ? "th" : "td");
        (x.textContent = typeof d == "number" ? d.toLocaleString() : d), u.append(x);
      }
      return u;
    }
    function c() {
      if (!r) return;
      let { overall: l, current: h, results: f, history: u, own: d } = r,
        x = i("rankHead"),
        g = i("rankBody");
      x.replaceChildren(), g.replaceChildren();
      let p,
        m,
        M = "暂无参战记录";
      if (s === "results") {
        (p = "历届战果 \xB7 最近 50 局"),
          a(x, ["纪元", "胜者", "结局", "用时", "总分", "连通", "峰值", "击杀", "策略"], !0);
        for (let _ of f) {
          if (
            (a(g, [
              _.era,
              _.winner ?? "\u2014",
              _.reason ?? (_.winner ? "一统天下" : "限时结束"),
              Kc(_.duration),
              _.score ?? "\u2014",
              _.linked ?? "\u2014",
              _.peak || "\u2014",
              _.kills ?? "\u2014",
              _.version ? "v" + _.version : "\u2014",
            ]),
            !_.events)
          )
            continue;
          let v = g.insertRow().insertCell();
          (v.colSpan = 9), (v.className = "annal");
          let A = document.createElement("details"),
            E = document.createElement("summary");
          (E.textContent =
            "纪元大事记 \xB7 " +
            Object.entries(_.honors)
              .map(([T, R]) => T + " " + R)
              .join("　")),
            A.append(E);
          for (let T of _.events.slice().reverse()) {
            let R = document.createElement("p");
            (R.textContent = Kc(T.at) + "　" + T.message), A.append(R);
          }
          v.append(A);
        }
        (m = "至少两方参战后，最后一方独存 60 秒即统一。所有势力同时覆灭则无人获胜。"),
          (M = "首个纪元尚未结束");
      } else if (s === "history") {
        (p = "我的历代战绩 \xB7 最近 30 代"),
          a(x, ["世代", "结局", "纪元", "存续", "峰值", "击杀", "策略"], !0);
        for (let _ of u)
          a(g, [_.life, _.reason, _.era, Kc(_.duration), _.peak, _.kills, "v" + _.version]);
        (m = "淘汰、离线退场或纪元结束时记录。本局淘汰后下局再战。"),
          (M = d ? "尚无结束的世代" : "加入战局后可查看个人记录");
      } else {
        let _ = s === "all",
          v = new Map(l.map((T) => [T.id, T])),
          A = _ ? l : h.map((T) => v.get(T)),
          E = A.findIndex((T) => T.id === d) + 1;
        (p = A.length + " 方参战" + (d ? (E ? "　我的排名 \xB7 第 " + E + " 名" : "　等待参战") : "")),
          a(
            x,
            _
              ? ["排名", "玩家", "胜场", "局数", "峰值和", "最高", "击杀"]
              : ["排名", "玩家", "状态", "总分", "击杀", "淘汰", "赏金", "据点", "连通", "峰值"],
            !0,
          ),
          A.forEach((T, R) => {
            let S = a(g, [
              R + 1,
              T.name + (T.id === d ? " \xB7 我" : ""),
              ...(_
                ? [T.wins, T.games, T.total, T.best, T.allKills]
                : [T.status, T.score, T.kills, T.conquests, T.bounty, T.points, T.linked, T.peak]),
            ]);
            S.classList.toggle("mine", T.id === d), S.classList.toggle("medal", R < 3);
            let b = document.createElement("i");
            if (((b.style.background = uf(T.flag)), (b.title = T.flag), S.cells[1].prepend(b), T.bot)) {
              let P = document.createElement("small");
              (P.className = "aiLabel"), (P.textContent = "AI"), S.cells[1].append(P);
            }
          }),
          (m = _
            ? "按胜场、历局连通领土峰值之和、总击杀依次排名。含本局。"
            : "每次击杀 +" +
              fn.kill.points +
              " 分，淘汰一方 +" +
              fn.conquest.points +
              " 分，再加连通格数与据点积分。赏金为本局实际入库的钱。");
      }
      (i("rankSummary").textContent = p),
        (i("rankHint").textContent = m),
        (i("rankEmpty").hidden = !!g.rows.length),
        (i("rankEmpty").textContent = M);
    }
    for (let l of n)
      l.onclick = () => {
        s = l.dataset.view;
        for (let h of n) h.setAttribute("aria-pressed", String(l === h));
        i("rankScroll").scrollTo(0, 0), c();
      };
    return (
      (i("ranks").onclick = () => {
        e.showModal(), t("standings"), (o = setInterval(() => t("standings"), 4e3));
      }),
      (i("rankClose").onclick = () => e.close()),
      (e.onclose = () => clearInterval(o)),
      {
        receive(l) {
          (r = l), c();
        },
        update(l) {
          let { era: h } = l;
          (i("eraClock").textContent = jc(l)), e.open && r && h !== r.era && t("standings");
        },
      }
    );
  }
  var Y = (i) => document.getElementById(i),
    ii = Y("field"),
    Bf = [...document.querySelectorAll("#stats b")],
    Rt,
    gl,
    sendCommand,
    dn,
    Qi,
    on,
    Xr,
    oh,
    Re = [],
    wn = null,
    Ie = null,
    qs,
    Ys;
  var eh = 0,
    Ff = performance.now(),
    Of,
    Vt = (i, t) => {
      i.textContent !== String(t) && (i.textContent = t);
    },
    Vf = Array.from(Y("objectives").children);
  function l_({ supply: i, tick: t }) {
    let e = Y("supply");
    if (((e.hidden = !i), !i)) return;
    let { name: n, wood: s, coin: r, ore: o, bonus: a } = $a[i.kind],
      c = t >= i.start,
      l = Math.ceil((((c ? i.end : i.start) - t) * 100) / 1e3);
    e.classList.toggle("active", c),
      Vt(e, c ? n + " \xB7 剩 " + l + " 秒" : n + " \xB7 " + l + " 秒后"),
      (e.title =
        n +
        " \xB7 " +
        s +
        " 木、" +
        r +
        " 钱、" +
        o +
        " 铁 \xB7 " +
        a +
        "，持续 " +
        ((i.end - i.start) * 100) / 1e3 +
        " 秒"),
      (e.onclick = () => wi(e.title));
  }
  function c_(i) {
    Rt.front = i;
    for (let [t, e] of Vf.entries()) {
      let n = i?.points[t];
      if (!n) {
        e.hidden = !0;
        continue;
      }
      let s = n.contested
        ? "争夺中"
        : n.challenger
          ? Math.floor((n.progress * 100) / i.capture) + "%"
          : n.owner
            ? (Re[n.owner]?.[1] ?? "已占")
            : "中立";
      Vt(e, n.name + " \xB7 " + s),
        (e.title = e.textContent + "，点击查看"),
        (e.dataset.short = n.name[0]),
        e.setAttribute("aria-label", e.textContent),
        (e.style.borderColor = Re[n.owner || n.challenger]?.[7] ?? "#eac981"),
        (e.onclick = () => {
          (wn = null), Rt.go(n, 78);
        });
    }
    Y("stores").hidden = !i;
  }
  function h_() {
    Y("objectives").classList.toggle(
      "compact",
      Rt.span > innerWidth * 1.35 || (Rt.wide && innerWidth < 700),
    );
    for (let [i, t] of Vf.entries()) {
      let e = Rt.front?.points[i];
      if (!e) {
        t.hidden = !0;
        continue;
      }
      let n = Rt.cursor.set(e.x, Rt.land.height(e.x, e.z) + 1, e.z).project(Rt.camera);
      (t.hidden = Math.abs(n.x) > 1 || Math.abs(n.y) > 1 || Math.abs(n.z) > 1),
        t.hidden ||
          (t.style.transform =
            "translate(" +
            Math.round(((n.x + 1) * innerWidth) / 2) +
            "px," +
            Math.round(((1 - n.y) * innerHeight) / 2) +
            "px) translate(-50%,-130%)");
    }
  }
  function wi(i, t = !1) {
    clearTimeout(Of),
      (Y("notice").hidden = !1),
      Vt(Y("notice"), i),
      t || (Of = setTimeout(() => (Y("notice").hidden = !0), 2700));
  }
  function Si(type, payload) {
    return sendCommand?.(type, payload);
  }
  function Fn(i = "", t = !1) {
    (Y("joinForm").disabled = t),
      (Y("enter").disabled = t || !qs),
      Vt(Y("enter"), t ? "正在检查规则\u2026" : "上传并加入"),
      Vt(Y("formError"), i);
  }
  function nh(i) {
    (Ie = null),
      (Y("studio").hidden = !0),
      (wn = null),
      Si("select", { id: i }),
      i ? Re[i] && Rt.go({ x: Re[i][2], z: Re[i][3] }, 65) : Rt.reset();
  }
  function u_(i) {
    if (on && on.era !== i.era) {
      let u = i.previous;
      wi(
        (u?.winner ? u.winner + " " + (u.reason ?? "一统天下") : "上一局无人获胜") +
          " \xB7 第 " +
          i.era +
          " 纪元开启",
      );
    } else
      on &&
        i.headline &&
        (on.headline?.at !== i.headline.at || on.headline?.message !== i.headline.message) &&
        wi(i.headline.message);
    (on = i),
      oh.update(i),
      Vt(Y("status"), jc(i)),
      Y("status").classList.toggle("ending", !!i.leader),
      (Rt.campFocus = i.focus),
      c_(i.front),
      l_(i);
    let t = [i.players, i.count, i.buildings, i.totals.trained, i.totals.kills];
    Bf.forEach((u, d) => Vt(u, t[d].toLocaleString())), (Y("battle").disabled = !i.battle);
    let e = i.focus;
    if (!e || e.id !== Qi?.id) return;
    Bc.forEach((u, d) => {
      let x = Y("stock").children[d],
        g = e.flow[u] ?? 0;
      Vt(x.children[1], e.stock[d]),
        u === "food" &&
          (x.title =
            "粮仓 " +
            e.food +
            " / " +
            e.population.storage +
            " \xB7 每 5 秒消耗 " +
            e.population.upkeep),
        Vt(x.children[2], (g >= 0 ? "+" : "") + g),
        x.children[2].classList.toggle("loss", g < 0);
    });
    let n = e.population;
    Vt(
      Y("domain"),
      "领土 " +
        e.area +
        " 格 \xB7 连通 " +
        e.linked +
        " 格 \xB7 供能 " +
        e.power.supply +
        " / 需求 " +
        e.power.demand +
        " \xB7 总分 " +
        e.score +
        "（据点 " +
        e.points +
        "）",
    ),
      (Y("people").title = "维护费已含防御设施 " + e.defenseCost + " 钱"),
      Vt(
        Y("people"),
        "人口 " +
          n.total +
          " / " +
          n.capacity +
          " \xB7 可征 " +
          n.free +
          " \xB7 税 " +
          n.income +
          " \xB7 饷 " +
          n.wages +
          " \xB7 维护 " +
          e.maintenance +
          " / 5 秒",
      );
    let s = e.starved ? "缺粮停征，本期饿死 " + e.starved + " 人" : e.hunger ? "缺粮停征" : "";
    Vt(
      Y("alert"),
      [
        s,
        e.power.low ? "局部缺电" : "",
        e.area > e.linked ? "部分断供" : "",
        e.debt ? "欠饷减伤" : "",
        e.reason,
      ]
        .filter(Boolean)
        .join(" \xB7 "),
    );
    let r = (u, d) => u.flatMap((x, g) => (d[g] ? [ei[x] + " " + d[g]] : [])).join("　");
    Vt(Y("army"), r(ji, e.troops));
    let o = e.projects.filter(([, u]) => u).length,
      a = e.structures.reduce((u, d) => u + d, 0) - o;
    Vt(Y("construction"), "建筑与生产 \xB7 已建 " + a + " 座" + (o ? " \xB7 在建 " + o + " 座" : "")),
      Vt(Y("buildings"), r(Un, e.structures));
    let c = e.projects.map(
      ([u, d, x]) => ei[u] + (d ? "施工" : "训练") + " " + ((d || x) / 10).toFixed(1) + "s",
    );
    Vt(
      Y("production"),
      e.eliminated ? "" : c.join(" \xB7 ") || "采铁 " + e.mined + " \xB7 已训练 " + e.trained,
    );
    let l = (u) => Math.max(0, Math.ceil((u - i.tick) / 10)),
      h =
        !e.eliminated && e.siegeUntil > i.tick
          ? " \xB7 攻城 +" + fn.kill.siege * 100 + "% " + l(e.siegeUntil) + " 秒"
          : "";
    Vt(
      Y("bounty"),
      "击杀 " +
        e.kills +
        " \xB7 淘汰 " +
        e.conquests +
        " 方 \xB7 赏金 +" +
        e.bounty.toLocaleString() +
        h,
    );
    let f = e.life ? "第 " + e.life + " 次出战" : "尚未入场";
    e.eliminated
      ? e.waiting != null
        ? (f = "候补中，等待安全的出生地")
        : (f = "本局已淘汰 \xB7 下局自动入场")
      : e.shield > i.tick && (f += " \xB7 保护剩余 " + l(e.shield) + " 秒，出击后解除"),
      Vt(Y("lifeStatus"), f),
      e.id === dn &&
        (Vt(
          Y("execution"),
          e.eliminated
            ? "策略已停止"
            : e.kind
              ? "JSON 规则 \xB7 v" +
                e.version +
                " \xB7 已执行 " +
                e.runs.toLocaleString() +
                " 轮" +
                (e.failures ? " \xB7 连续异常 " + e.failures + " 次" : "")
              : "等待上传策略 \xB7 工人已就绪",
        ),
        Y("log").replaceChildren(
          ...e.log.slice(0, 3).map((u) => {
            let d = document.createElement("div");
            return (
              (d.textContent =
                new Date(u.ts).toLocaleTimeString("zh-CN", { hour12: !1 }) + "　" + u.message),
              d
            );
          }),
        ),
        Xr.update(e),
        Ys.update(e));
  }
  function ih(i) {
    if (i.type === "standings") return oh.receive(i);
    if (i.type === "players") {
      (Re = []), Y("players").replaceChildren(new Option("全图观战", "0"));
      let t = i.list.map((n) => [...n, Ka(n[0])]);
      for (let n of t)
        (Re[n[0]] = n),
          Y("players").add(new Option((n[6] ? "未在战 \xB7 " : "") + n[1] + " \xB7 " + n[5], n[0]));
      (Y("players").value = Qi?.id ?? 0), Rt.setFactions(t);
      let { owners: e } = Rt.influence;
      for (let n = 0; n < e.length; n++) e[n] && Rt.influence.apply(n, e[n], Rt.colors);
      (Rt.mines = i.mines.map(([n, s, r, o, a]) => ({
        id: n,
        x: s,
        z: r,
        rich: o,
        ore: a,
        kind: "ore",
      }))),
        Ie?.kind === "ore" && (Ie = Rt.mines.find((n) => n.id === Ie.id)),
        Rt.influence.setYields(i.yields);
    } else if (i.type === "welcome") {
      Y("identity").close();
      Y("joinFile").value = "";
      qs = null;
      Fn();
    } else if (i.type === "focus") {
      (dn = i.own),
        Vt(Y("join"), dn ? "我的部队" : "加入战局"),
        (Y("players").disabled = false),
        (Y("notice").hidden = !0);
      let t = Qi?.id !== i.id || Qi?.life !== i.life;
      Qi?.id === i.id && t && (wn = null), (Qi = i), (Y("players").value = i.id);
      let e = i.id && i.id === dn;
      Xr.setOwner(e && i.editable ? dn : null),
        (!e || !i.editable) && Ys.update(null),
        (Y("execution").hidden = Y("log").hidden = !e),
        (Y("info").hidden = !i.id),
        (Y("guide").hidden = !!i.id),
        i.id &&
          (Vt(Y("name"), Re[i.id][1] + " \xB7 " + Re[i.id][5] + (i.id === dn ? " \xB7 我" : "")),
          (Y("name").style.setProperty("--faction",Re[i.id][7])),
          t && wn === null && !Re[i.id][6] && Rt.go(i.spawn, 65));
    } else
      i.type === "joinError"
        ? Fn(i.text)
        : i.type === "spawnPreference"
          ? Ys.feedback(i)
          : i.type === "feedback" && Xr.feedback(i);
  }
  function sh() {
    (wn = Ie = on = null),
      (Re = []),
      Rt.clearReplication(),
      Rt.clearFactions(),
      Rt.influence.update({ overlay: [] }, Rt.colors),
      gl.update(Re),
      Y("players").replaceChildren(),
      (Y("players").disabled = Y("join").disabled = Y("battle").disabled = !0),
      (Y("info").hidden = !0),
      Bf.forEach((i) => Vt(i, "\u2014")),
      Xr.setOwner(null),
      Ys.update(null);
  }
  function f_(i) {
    i.full && sh(),
      i.roster && ih({ type: "players", ...i.roster }),
      i.focus && ih({ type: "focus", ...i.focus }),
      (i.full || i.roster || i.land.length) &&
        (Rt.influence.update(i.full ? { overlay: i.land } : { changes: i.land }, Rt.colors),
        gl.update(Re)),
      Rt.diff(i),
      Rt.upload(i.positions),
      Ie?.slot != null && Rt.entities[Ie.slot] !== Ie && (Ie = null),
      syncBgm(i.paused),
      i.stats && (Rt.daylight.sky.time.advance(i.stats,performance.now(),i.paused),u_(i.stats)),
      (Y("join").disabled = !1);
    if(i.full)battlefieldReady=true;
  }
  function p_() {
    const toggle=Y("reportToggle");
    toggle.onclick=()=>{
      toggle.setAttribute("aria-expanded",String(toggle.getAttribute("aria-expanded")!=="true"));
      if(Rt.wide)Rt.reset();
    };
    (oh = Nf(Y, Si)), (Xr = Df(Y, Si, wi)), (Ys = Uf(Y, Si, wi));
    for (let n of Bc) {
      let s = document.createElement("div");
      (s.innerHTML = "<small>" + ti[n] + "</small><b>0</b><span>+0</span>"), Y("stock").append(s);
    }
    for (let [n, s] of Object.entries(Hs)) {
      let r = document.createElement("span");
      (r.innerHTML = '<i style="background:' + s + '"></i>' + kc[n]), Y("swatches").append(r);
    }
    for (let [n, s] of Object.entries({ ...Ze, ...ni })) {
      if (!s.cost) continue;
      let r = document.createElement("p");
      (r.textContent =
        ei[n] +
        " " +
        n +
        " \xB7 " +
        Object.entries(s.cost)
          .map(([o, a]) => a + ti[o])
          .join(" ") +
        (s.trains ? " \xB7 " + s.trains.map((o) => ei[o]).join("、") : "")),
        Y("catalog").append(r);
    }
    (Y("resources").onclick = () => {
      Ie = null;
      let n = Rt.influence;
      (n.resources = !n.resources),
        Y("resources").setAttribute("aria-pressed", String(n.resources)),
        (Y("legend").hidden = !n.resources);
    }),
      (Y("players").onchange = (n) => nh(Number(n.target.value))),
      (Y("join").onclick = () => {
        (wn = null), dn ? nh(dn) : Y("identity").showModal();
      });
    for (let n of zc) {
      let s = document.createElement("label"),
        r = document.createElement("input");
      (r.type = "radio"), (r.name = "flag"), (r.required = !0), (r.value = n.name);
      let o = document.createElement("b");
      (o.textContent = n.name.at(-1)),
        s.style.setProperty("--tint", n.color),
        s.append(r, o, n.name),
        Y("flags").append(s);
    }
    (Y("cancel").onclick = () => Y("identity").close()),
      (Y("identity").oncancel = (n) => {
        Y("joinForm").disabled && n.preventDefault();
      }),
      (Y("joinFile").onchange = async (n) => {
        let s = n.currentTarget,
          r = s.files[0];
        if (
          ((qs = null),
          Vt(Y("joinFileName"), r?.name ?? "选择文件或拖到这里"),
          Fn(r ? "正在读取文件\u2026" : ""),
          !!r)
        )
          try {
            let o = await Jc(r);
            if (s.files[0] !== r) return;
            (qs = o), Fn();
          } catch (o) {
            if (s.files[0] !== r) return;
            (s.value = ""), Vt(Y("joinFileName"), "重新选择文件或拖到这里"), Fn(o.message);
          }
      });
    function i() {
      if (Y("joinForm").disabled || !qs) return;
      let n = Y("nickname").value.trim();
      if (!n) return Fn("请输入玩家昵称"), Y("nickname").focus();
      let s = Y("flags").querySelector("input:checked")?.value;
      if (!s) return Fn("请选择旗帜"), Y("flags").querySelector("input").focus();
      if (!Si("join", { name: n, flag: s, spawnPreference: Ys.preference, ...qs }))
        return Fn("正在连接服务器，请稍后重试");
      Fn("", !0);
    }
    (Y("enter").onclick = i),
      (Y("nickname").onkeydown = (n) => {
        n.key !== "Enter" || n.isComposing || n.keyCode === 229 || n.repeat || (n.preventDefault(), i());
      }),
      (Y("influence").onclick = () => {
        Ie = null;
        let n = Rt.influence;
        (n.visible = !n.visible), Y("influence").setAttribute("aria-pressed", String(n.visible));
      }),
      (Y("all").onclick = () => (dn ? Rt.reset() : nh(0))),
      (Y("battle").onclick = () => {
        on?.battle && ((wn = null), Rt.go(on.battle, 61));
      });
    let t = 0;
    (Y("stores").onclick = () => {
      if (!on?.front) return;
      let n = on.front.points;
      (wn = null), Rt.go(n[t++ % n.length], 88);
    }),
      (Y("more").onclick = () => Rt.zoom(0.72)),
      (Y("less").onclick = () => Rt.zoom(1.38)),
      (ii.oncontextmenu = (n) => n.preventDefault()),
      (ii.onwheel = (n) => {
        n.preventDefault(), (Ie = null), Rt.zoom(Math.exp(n.deltaY * 0.0013), n.clientX, n.clientY);
      });
    let e;
    (ii.onpointerdown = (n) => {
      n.button === 0 &&
        ((Ie = null),
        (e = { left: n.clientX, top: n.clientY, distance: 0, anchor: Rt.screen(n.clientX, n.clientY) }),
        ii.setPointerCapture(n.pointerId));
    }),
      (ii.onpointermove = (n) => {
        if (!e) {
          Ie = Rt.pick(n.clientX, n.clientY);
          return;
        }
        let s = n.clientX - e.left,
          r = n.clientY - e.top;
        (e.distance += Math.abs(s) + Math.abs(r)),
          Rt.pan(e.anchor, n.clientX, n.clientY),
          (e.left = n.clientX),
          (e.top = n.clientY);
      }),
      (ii.onpointerleave = () => (Ie = null)),
      (ii.onpointercancel = () => (e = null)),
      (ii.onpointerup = (n) => {
        if (e && e.distance < 5) {
          let s = Rt.pick(n.clientX, n.clientY);
          if (!s && (Rt.overview || Rt.span>=440)) {
            const sandPoint=Rt.screen(n.clientX,n.clientY,true);
            if (sandPoint) {
              Rt.landscape.poke(sandPoint.x,sandPoint.z,performance.now()*.001,Math.max(14,25*Rt.span/innerHeight));
              e=null;
              return;
            }
          }
          (Ie = null),
            (wn = s?.id && s.owner ? s.id : null),
            s?.owner && !dn && Si("select", { id: s.owner }),
            s && Rt.span > 155 && Rt.go(s, 82);
        }
        e = null;
      }),
      addEventListener("keydown", (n) => {
        Y("copyHelp").open ||
          Y("identity").open ||
          Y("spawnPicker").open ||
          Y("career").open ||
          Y("update").open ||
          (n.key === "Escape" && (Y("studio").hidden = !0),
          !(!Y("studio").hidden || n.target.matches("button,input,select,textarea")) &&
            n.code === "Space" &&
            (n.preventDefault(), Y("all").click()));
      });
  }
  function Gf(i) {
    let t = wn === null ? null : Rt.entities.find((s) => s?.id === wn);
    Rt.render(i, t), gl.draw(), h_();
    if(intro&&battlefieldReady){
      intro();
      intro=null;
    }
    let e = Ie ?? t;
    if (((Y("inspect").hidden = !e), e))
      if (e.owner && e.kind !== "tile") {
        Vt(Y("object"), Re[e.owner]?.[1] + " \xB7 " + ei[e.kind]);
        let s = ni[e.kind] ?? Ze[e.kind],
          r = on?.focus?.details.find((c) => c[0] === e.id),
          o = r && on.focus.power.zones[r[2]],
          a =
            e.flags & 1
              ? "施工中"
              : e.flags & 64
                ? "失控，可接管"
                : e.flags & 32
                  ? "断供"
                  : e.flags & 128
                    ? "资源枯竭"
                    : e.flags & 8
                      ? "缺电"
                      : e.flags & 2
                        ? "训练中"
                        : s.resource
                          ? e.flags & 4
                            ? "生产中"
                            : "等待工人"
                          : "";
        Vt(
          Y("description"),
          [
            "耐久 " + e.hp + "/" + s.hp,
            e.kind==="siege"?"器械 1 辆":ni[e.kind] && e.kind !== "worker" ? "军阵 " + strength(e.kind,e.hp) + "/" + strength(e.kind,s.hp) : "",
            a,
            s.resource && r ? "潜在产量 " + (r[1] ?? 0) + ti[s.resource] + "/5秒" : "",
            o ? "区域供需 " + o.supply + "/" + o.demand : "",
            Math.round(e.x) + " / " + Math.round(e.z),
          ]
            .filter(Boolean)
            .join(" \xB7 "),
        );
      } else if (!e.owner && Ze[e.kind])
        Vt(Y("object"), "无主废墟 \xB7 " + ei[e.kind]),
          Vt(Y("description"), "工程兵可接管 \xB7 耐久 " + e.hp);
      else if (e.kind === "tile") {
        let s = sn(e),
          r = Rt.influence.owners[s];
        Vt(Y("object"), kc[we[s]] + " \xB7 " + (Re[Math.abs(r)]?.[1] ?? "中立"));
        let o = Rt.influence.yieldPercent(s);
        Vt(
          Y("description"),
          (r < 0 ? "断供 \xB7 " : "") +
            (o ? "产能 " + o + "%" : "资源枯竭") +
            " \xB7 坐标 " +
            Math.round(e.x) +
            " / " +
            Math.round(e.z),
        );
      } else
        Vt(
          Y("object"),
          (e.rich ? "富铁矿" : "铁矿") +
            " \xB7 " +
            (e.ore === 0 ? "已枯竭" : (e.ore ?? (e.rich ? 16 : 4)) + " 铁 / 5 秒"),
        ),
          Vt(Y("description"), "坐标 " + Math.round(e.x) + " / " + Math.round(e.z));
    eh++;
    let n = i - Ff;
    if (n >= 1000) {
      Vt(Y("telemetry"), Math.round(eh * 1000 / n) + " FPS · " + (on?.tick ?? 0) + " 轮");
      eh = 0;
      Ff = i;
    }
    requestAnimationFrame(Gf);
  }
  try {
    Rt = new al(ii);
    gl = new hl(Y("minimap"), Rt);
    p_();
    sendCommand = MULTIPLAYER ? startMultiplayer(f_, ih, wi, sh) : startOffline(f_, ih, wi);
    requestAnimationFrame(Gf);
  } catch (i) {
    wi("无法启动 \xB7 " + i.message, !0), console.error(i);
  }
})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2025 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
