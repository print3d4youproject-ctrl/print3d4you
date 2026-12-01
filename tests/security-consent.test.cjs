const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const source = fs.readFileSync('tracking.js', 'utf8');
function fixture(options = {}) {
  const stored = new Map(Object.entries(options.stored || {}));
  const scripts = [], cookieWrites = [], events = {}, domEvents = {};
  let reloads = 0;
  const document = {
    readyState: 'loading', referrer: 'https://example.test/from?secret=private',
    documentElement: {getAttribute: () => options.noMeasurement ? '' : 'G-C6DGYZ65X0'},
    head: {appendChild: e => scripts.push(e)}, createElement: tag => ({tag}),
    addEventListener: (name, f) => { domEvents[name] = f; }
  };
  Object.defineProperty(document, 'cookie', {get: () => '_ga=old; _ga_C6DGYZ65X0=old; essential=keep', set: v => cookieWrites.push(v)});
  const location = {origin:'https://www.print3d4you.it', hostname:'www.print3d4you.it', pathname:'/richiesta.html',search:'?note=private&prodotto=test&utm_source=instagram&utm_medium=social&utm_campaign=reel_ps2',reload:()=>reloads++};
  const storage = {getItem:k=>{if(options.blocked)throw Error('blocked');return stored.get(k)||null},setItem:(k,v)=>{if(options.blocked)throw Error('blocked');stored.set(k,v)},removeItem:k=>stored.delete(k)};
  const window = {P4MAnalyticsPreferences:{isExcluded:()=>!!options.excluded},addEventListener:(name,f)=>{events[name]=f}};
  const context = {window,document,location,localStorage:storage,URL,URLSearchParams,Date,Number};
  vm.runInNewContext(source,context);
  return {window,stored,scripts,cookieWrites,events,reloads:()=>reloads};
}
const choice = analytics => JSON.stringify({version:1,analytics,savedAt:Date.now()});
test('no tag or Google calls before consent',()=>{const f=fixture();assert.equal(f.scripts.length,0);assert.equal(f.window['ga-disable-G-C6DGYZ65X0'],true)});
test('rejection never loads Google',()=>{const f=fixture();f.window.P4MCookieConsent.choose(false);assert.equal(f.scripts.length,0);assert.equal(JSON.parse(f.stored.get('p4m_cookie_consent')).analytics,false)});
test('acceptance loads one tag; repeating does not duplicate it',()=>{const f=fixture();f.window.P4MCookieConsent.choose(true);f.window.P4MCookieConsent.choose(true);assert.equal(f.scripts.length,1);assert.equal(f.window['ga-disable-G-C6DGYZ65X0'],false)});
test('owner exclusion wins over consent',()=>{const f=fixture({excluded:true});f.window.P4MCookieConsent.choose(true);assert.equal(f.scripts.length,0);assert.equal(f.window['ga-disable-G-C6DGYZ65X0'],true)});
test('revoke disables immediately, clears GA cookies and reloads',()=>{const f=fixture();f.window.P4MCookieConsent.choose(true);f.window.P4MCookieConsent.choose(false);assert.equal(f.window['ga-disable-G-C6DGYZ65X0'],true);assert.equal(f.reloads(),1);assert(f.cookieWrites.some(x=>x.startsWith('_ga=;')));assert(!f.cookieWrites.some(x=>x.startsWith('essential=')))});
test('expired, corrupt and future records do not authorize',()=>{for(const entry of ['bad',JSON.stringify({version:1,analytics:true,savedAt:1}),JSON.stringify({version:1,analytics:true,savedAt:Date.now()+999999}),JSON.stringify({version:1,analytics:'true',savedAt:Date.now()})]){const f=fixture({stored:{p4m_cookie_consent:entry}});assert.equal(f.window.P4MCookieConsent.isAllowed(),false)}});
test('valid rejection persists',()=>{const f=fixture({stored:{p4m_cookie_consent:choice(false)}});assert.equal(f.window.P4MCookieConsent.isAllowed(),false);assert.equal(f.scripts.length,0)});
test('valid acceptance can be read; bootstrap does not load tag before DOM',()=>{const f=fixture({stored:{p4m_cookie_consent:choice(true)}});assert.equal(f.window.P4MCookieConsent.isAllowed(),true);assert.equal(f.scripts.length,0)});
test('blocked storage starts with no consent and allows a page-only choice',()=>{const f=fixture({blocked:true});assert.equal(f.scripts.length,0);f.window.P4MCookieConsent.choose(true);assert.equal(f.scripts.length,1);assert.equal(f.stored.has('p4m_cookie_consent'),false)});
test('page and referrer omit request data while preserving campaign',()=>{const f=fixture();f.window.P4MCookieConsent.choose(true);const config=f.window.dataLayer.find(x=>x[0]==='config')[2];assert(!config.page_location.includes('private'));assert(!config.page_location.includes('prodotto'));assert(config.page_location.includes('utm_source=instagram'));assert.equal(config.page_referrer,'https://example.test/from');assert.equal(config.allow_google_signals,false)});
test('page_view emitted once per load',()=>{const f=fixture();f.window.P4MCookieConsent.choose(true);f.window.P4MCookieConsent.choose(true);assert.equal(f.window.dataLayer.filter(x=>x[0]==='event'&&x[1]==='page_view').length,1)});
test('storage change in another tab forces re-read',()=>{const f=fixture();f.events.storage({key:'p4m_cookie_consent'});assert.equal(f.reloads(),1)});
test('policy page does not load Analytics even after acceptance',()=>{const f=fixture({noMeasurement:true});f.window.P4MCookieConsent.choose(true);assert.equal(f.scripts.length,0)});
test('every root HTML has CSP and referrer policy; no inline scripts or eager GA',()=>{for(const file of fs.readdirSync('.').filter(x=>x.endsWith('.html'))){const html=fs.readFileSync(file,'utf8');assert(html.includes('Content-Security-Policy'),file);assert(html.includes('name="referrer" content="no-referrer"'),file);assert(!/<script\s*>/.test(html),file);assert(!/<script[^>]+src="https:\/\/www.googletagmanager/.test(html),file);assert(!html.includes('fonts.googleapis.com'),file)}});
test('request iframe and widget require explicit activation',()=>{const html=fs.readFileSync('richiesta.html','utf8');assert(!/<script[^>]+src="https:\/\/tally/.test(html));assert(!/<iframe[^>]+\ssrc=/.test(html));assert(html.includes('id="load-request-form"'));assert(html.includes('<iframe hidden'))});
