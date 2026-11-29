import {liveBackend} from '../netlify-runtime.mjs';
const backend=liveBackend();
export default async function (_request,context){
  return backend.dispatch(context?.site?.url || process.env.URL);
}
