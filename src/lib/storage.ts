import { openDB, type IDBPDatabase } from 'idb';
import { freshData, validData, type OniceData } from './types';
const DB='onice-local', STORE='life-os', KEY='primary'; let dbPromise:Promise<IDBPDatabase>|undefined;
function db(){ if(typeof indexedDB==='undefined') return Promise.reject(new Error('IndexedDB unavailable')); return dbPromise??=openDB(DB,1,{upgrade(d){if(!d.objectStoreNames.contains(STORE))d.createObjectStore(STORE)}}); }
export async function loadData():Promise<OniceData>{try{const saved=await(await db()).get(STORE,KEY);if(validData(saved))return {...saved,routines:saved.routines??freshData().routines};}catch{}try{const saved=localStorage.getItem('onice-fallback');if(saved){const parsed=JSON.parse(saved);if(validData(parsed))return {...parsed,routines:parsed.routines??freshData().routines};}}catch{}return freshData();}
export async function saveData(value:OniceData){try{await(await db()).put(STORE,value,KEY);}catch{localStorage.setItem('onice-fallback',JSON.stringify(value));}}
export { freshData, validData };
