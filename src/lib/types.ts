export type Page = 'Overview'|'Faith'|'Body'|'Nutrition'|'Glow Up'|'Create'|'Growth'|'Journal'|'Settings';
export type RecordItem = { id:string; date:string; [key:string]:unknown };
export type AddRecord = (key:'workouts'|'meals'|'water'|'glow'|'content'|'journal'|'growth'|'body'|'gratitude', item:RecordItem)=>void;
export type RemoveRecord = (key:'workouts'|'meals'|'water'|'glow'|'content'|'journal'|'growth'|'body'|'gratitude', id:string)=>void;
export type ContentStatus = 'Idea'|'Planned'|'Filmed'|'Editing'|'Ready'|'Published';
export type OniceData = { version:number; profile:{name:string;intention:string}; goals:{water:number;calories:number;protein:number;workouts:number}; routines:{morning:string[];night:string[];weekly:string[]}; prayers:Record<string,string[]>; workouts:RecordItem[]; meals:RecordItem[]; water:RecordItem[]; glow:RecordItem[]; content:RecordItem[]; journal:RecordItem[]; growth:RecordItem[]; body:RecordItem[]; gratitude:RecordItem[] };
export const freshData = ():OniceData => ({version:1,profile:{name:'Yuna',intention:''},goals:{water:8,calories:2200,protein:120,workouts:4},routines:{morning:['Brush teeth','Wash face','Moisturizer','Sunscreen','Hair grooming','Get dressed'],night:['Wash face','Moisturize','Brush and floss','Prepare clothes','Sleep routine'],weekly:['Hair maintenance','Nail care','Clean shoes','Laundry','Change bedding']},prayers:{},workouts:[],meals:[],water:[],glow:[],content:[],journal:[],growth:[],body:[],gratitude:[]});
export function validData(value:unknown):value is OniceData {
 if(!value||typeof value!=='object')return false;
 const d=value as Partial<OniceData>,g=d.goals,p=d.profile;
 if(d.version!==1||!p||typeof p.name!=='string'||typeof p.intention!=='string'||!g)return false;
 if(![g.water,g.calories,g.protein,g.workouts].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>0))return false;
 if(d.routines&&(['morning','night','weekly'] as const).some(k=>!Array.isArray(d.routines?.[k])||d.routines[k].some(task=>typeof task!=='string')))return false;
 if(!d.prayers||typeof d.prayers!=='object'||Object.values(d.prayers).some(v=>!Array.isArray(v)||v.some(n=>typeof n!=='string')))return false;
 const keys=['workouts','meals','water','glow','content','journal','growth','body','gratitude'] as const;
 return keys.every(k=>Array.isArray(d[k])&&d[k].every(item=>!!item&&typeof item.id==='string'&&typeof item.date==='string'));
}
