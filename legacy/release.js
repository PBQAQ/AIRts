import {stampClient as stamp,verifyClient as verify} from '../release.js'
import {PROTOCOL} from './replication.js'
export const stampClient=html=>stamp(html,PROTOCOL)
export const verifyClient=html=>verify(html,PROTOCOL)
