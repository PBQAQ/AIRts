import {FrameReader as Reader} from '../replication.js'
export const PROTOCOL=3
export class FrameReader extends Reader {
  constructor(){super(PROTOCOL)}
}
