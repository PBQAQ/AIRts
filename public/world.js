export const SIZE = 34
export const LIMIT = 10
export const resources = { wood: '木材', gold: '金币', gem: '水晶' }
export const styles = ['骑士', '游侠', '矿工', '法师']
export const district = coordinate => Math.floor(coordinate / SIZE + 0.5)
export const distance = (from, to) => Math.hypot(from.x - to.x, from.z - to.z)
export const camp = (column, row) => ({ x: column * SIZE - 3.6, z: row * SIZE - 1.6 })
export const river = depth => 8 + 3.5 * Math.sin(0.154 * depth + 2.88) + 0.7 * Math.cos(0.4 * depth + 1.7)
export const crossing = depth => 1.7 + Math.round((depth - 1.7) / 17) * 17
export const bank = (east, depth) => district(east - river(depth)) * SIZE + river(depth)
export const bridgeHeight = (east, depth) => Math.abs(crossing(depth) - depth) < 1.18 ? Math.max(0, 0.48 - 0.069 * (east - bank(east, crossing(depth))) ** 2) : 0

export function randomFor(column, row, seed = 1) {
  let state = Math.imul(149273, column) ^ Math.imul(673063, row) ^ Math.imul(seed, 1013904223)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ state >>> 15, state | 1)
    value ^= value + Math.imul(value ^ value >>> 7, value | 61)
    return ((value ^ value >>> 14) >>> 0) / 4294967296
  }
}

export function deposits(column, row) {
  const random = randomFor(column, row, 82)
  const scatter = () => column || row ? random() * 3 - 1.5 : 0
  return [
    ['wood', -9, 3.8], ['gem', 2.6, 4.7], ['gold', 1.5, -5.8],
    ['gold', -5.8, 8.7], ['gem', -11.4, -5], ['wood', 13.8, -5],
    ['gold', 12, 8.8], ['wood', -3, -12], ['gem', 6, -13]
  ].map(([resource, east, depth], index) => {
    let x = column * SIZE + east + scatter()
    const z = row * SIZE + depth + scatter()
    const water = bank(x, z)
    if (Math.abs(x - water) < 3.15) x = water + Math.sign(x - water || 1) * 3.15
    return { x, z, resource, id: [column, row, index].join('/') }
  })
}

export const templates = [
  { name: '巡卫', style: 0, code: `function tick({ me, enemy, home }) {
  if (me.hp < 35) return heal()
  if (enemy && enemy.distance < 6) return attack()
  return patrol()
}` },
  { name: '伐木', style: 1, code: `function tick({ me, enemy }) {
  if (me.hp < 50) return heal()
  if (enemy && enemy.distance < 2) return attack()
  return gather("wood")
}` },
  { name: '挖矿', style: 2, code: `function tick({ me, enemy, stock }) {
  if (me.hp < 40) return heal()
  if (enemy && enemy.distance < 2.5) return attack()
  return gather(stock.gold < stock.gem * 3 ? "gold" : "gem")
}` },
  { name: '远征', style: 3, code: `function tick({ me, rival, enemy, home }) {
  if (me.hp < 28) return heal()
  if (rival) return attack("rival")
  if (enemy) return attack()
  return move(home.x + 34, home.z + 4)
}` }
]
