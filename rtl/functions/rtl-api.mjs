import {liveBackend} from '../netlify-runtime.mjs';
const backend=liveBackend();
export default request=>backend.handle(request);
