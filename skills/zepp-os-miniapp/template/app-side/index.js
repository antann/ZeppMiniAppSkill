import { BaseSideService } from '@zeppos/zml/base-side'

// ZML answers the watch's httpRequest() here, running fetch() inside the Zepp
// app on the phone. No custom handler is needed for a plain HTTP bridge.
AppSideService(BaseSideService({}))
