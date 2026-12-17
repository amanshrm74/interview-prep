import { runSuite } from './harness.js?v=__V__';
self.onmessage = async (e) => { self.postMessage(await runSuite(e.data.code, e.data.tests)); };
