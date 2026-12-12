import { dispatch } from './runtime'
import type { Request } from './session'

self.onmessage = async ({ data }: MessageEvent<Request>) => self.postMessage(await dispatch(data))
