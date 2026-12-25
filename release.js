import {createHash} from 'node:crypto'
import {PROTOCOL} from './replication.js'

const marker='data-client-version=""'

function versionOf(html,protocol){
  const digest=createHash('sha256').update(html.replaceAll('\r\n','\n')).digest('hex')
  return protocol+'-'+digest.slice(0,24)
}

export function stampClient(html,protocol=PROTOCOL){
  if(!html.includes(marker))throw Error('客户端模板缺少版本标记')
  return html.replace(marker,'data-client-version="'+versionOf(html,protocol)+'"')
}

export function verifyClient(html,protocol=PROTOCOL){
  const match=html.match(/data-client-version="([^"]+)"/)
  if(!match||match[1]!==versionOf(html.replace(match[0],marker),protocol))
    throw Error('客户端版本与发布内容或服务端协议不匹配，请重新构建客户端')
  return match[1]
}
