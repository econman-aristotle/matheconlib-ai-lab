// Read-only. Mirrors Chrome's preflight, without sending codes, creating an
// account or following a redirect. No GitHub or site credentials are required.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const checks = [
  ['/auth/github/start','POST','content-type'],
  ['/auth/complete','POST','content-type'],
  ['/auth/gist/start','POST','content-type'],
  ['/auth/gist/verify','POST','content-type'],
  ['/auth/session','GET','authorization'],
  ['/auth/logout','POST','authorization,content-type'],
  ['/auth/github/register','POST','authorization,content-type'],
];

export async function checkSignIn(api, origin, request=fetch) {
  for(const url of [api,origin]){
    if(new URL(url).origin!==url || !url.startsWith('https://'))throw Error('Use bare HTTPS origins.');
  }
  const opts={credentials:'omit',redirect:'error',cache:'no-store'};
  for(const [path,method,headers] of checks){
    const response=await request(api+path,{...opts,method:'OPTIONS',signal:AbortSignal.timeout(10000),
      headers:{origin,'access-control-request-method':method,'access-control-request-headers':headers}});
    const allows=(name,value)=>(response.headers.get('access-control-allow-'+name)||'').toLowerCase()
      .split(',').map(s=>s.trim()).includes(value.toLowerCase());
    if(!response.ok || response.headers.get('access-control-allow-origin')!==origin ||
      !allows('methods',method) || !headers.split(',').every(h=>allows('headers',h))){
      throw Error('Browser preflight failed for '+method+' '+path+' (HTTP '+response.status+').');
    }
    await response.body?.cancel();
  }
  const response=await request(api+'/auth/status',{...opts,headers:{origin},signal:AbortSignal.timeout(10000)});
  if(!response.ok || response.headers.get('access-control-allow-origin')!==origin ||
    (await response.json()).oauth!==true)throw Error('GitHub sign-in is unavailable.');
  return checks.length;
}
if(process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [api,origin]=process.argv.slice(2);
  if(!api || !origin)throw Error('Usage: node scripts/check-signin.mjs <API origin> <site origin>');
  console.log('Passed',await checkSignIn(api,origin),'browser preflights. GitHub sign-in is configured.');
}
