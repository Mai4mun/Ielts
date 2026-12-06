export type Point = { x: number; y: number; p?: number }
export type Stroke = { id: string; points: Point[]; color: string; size: number; opacity: number; tool: 'pen' | 'pencil' | 'highlighter' | 'eraser'; layerId: string }
export type BoardObject = { id: string; type: 'rect' | 'circle' | 'triangle' | 'line' | 'arrow' | 'text' | 'image'; x: number; y: number; w: number; h: number; color: string; size: number; text?: string; src?: string; layerId: string }
export type BoardLayer = { id: string; name: string; visible: boolean; locked: boolean }
export type BoardSlide = { id: string; background: string; strokes: Stroke[]; objects: BoardObject[]; layers: BoardLayer[] }
export type BoardDoc = { id: string; name: string; createdAt: number; updatedAt: number; activeSlide: number; viewZoom?: number; viewX?: number; viewY?: number; slides: BoardSlide[] }

export const freshSlide = (background = 'plain'): BoardSlide => ({ id: crypto.randomUUID(), background, strokes: [], objects: [], layers: [{ id: 'layer-default', name: 'Layer 1', visible: true, locked: false }] })
export const freshBoard = (name = 'Untitled board', background = 'plain'): BoardDoc => ({ id: crypto.randomUUID(), name, createdAt: Date.now(), updatedAt: Date.now(), activeSlide: 0, slides: [freshSlide(background)] })

const DB_NAME = 'from-batch-107-board-files'
const STORE = 'boards'
let dbPromise: Promise<IDBDatabase> | null = null
function openDb() {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('IndexedDB is unavailable in this browser.'))
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' }) }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Could not open board storage.'))
  })
  return dbPromise
}
export async function saveBoard(doc: BoardDoc) {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(doc)
    tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error ?? new Error('Board save failed.')); tx.onabort = () => reject(tx.error ?? new Error('Board save was cancelled.'))
  })
}
export async function getBoard(id: string) {
  const db = await openDb()
  return new Promise<BoardDoc | undefined>((resolve, reject) => { const req = db.transaction(STORE).objectStore(STORE).get(id); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error) })
}
export async function listBoards() {
  const db = await openDb()
  return new Promise<BoardDoc[]>((resolve, reject) => { const req = db.transaction(STORE).objectStore(STORE).getAll(); req.onsuccess = () => resolve((req.result as BoardDoc[]).sort((a,b) => b.updatedAt-a.updatedAt)); req.onerror = () => reject(req.error) })
}
export async function deleteBoard(id: string) {
  const db = await openDb()
  return new Promise<void>((resolve, reject) => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).delete(id); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error) })
}

export const templates = [
  { id: 'plain', name: 'Blank whiteboard', detail: 'A clean canvas for teaching', color: '#fffdf9' },
  { id: 'lined', name: 'Lined paper', detail: 'Soft writing guides', color: '#fffdf9' },
  { id: 'grid', name: 'Grid paper', detail: 'A neat square grid', color: '#fffdf9' },
  { id: 'dotted', name: 'Dotted paper', detail: 'Subtle alignment dots', color: '#fffdf9' },
  { id: 'mindmap', name: 'Mind map', detail: 'A center and four branches', color: '#fffdf9' },
  { id: 'flowchart', name: 'Flowchart', detail: 'A simple process layout', color: '#fffdf9' },
  { id: 'vocabulary', name: 'Vocabulary table', detail: 'Three column writing guide', color: '#fffdf9' },
  { id: 'essay', name: 'Essay planning', detail: 'A structured planning canvas', color: '#fffdf9' },
  { id: 'practice', name: 'Writing practice', detail: 'Lined page with a title area', color: '#fffdf9' },
  { id: 'presentation', name: 'Presentation canvas', detail: 'A spacious slide layout', color: '#fffdf9' },
]

export function templateBoard(id: string, name?: string): BoardDoc {
  const doc = freshBoard(name ?? templates.find(t => t.id === id)?.name ?? 'Untitled board', id)
  const slide = doc.slides[0]
  const layer = slide.layers[0].id
  const line = (x: number, y: number, w: number, h = 2) => slide.objects.push({ id: crypto.randomUUID(), type: 'line', x, y, w, h, color: '#d9e0eb', size: 2, layerId: layer })
  const box = (x: number, y: number, w: number, h: number, color = '#6d84c3') => slide.objects.push({ id: crypto.randomUUID(), type: 'rect', x, y, w, h, color, size: 2, layerId: layer })
  const label = (x: number, y: number, text: string) => slide.objects.push({ id: crypto.randomUUID(), type: 'text', x, y, w: 600, h: 54, color: '#65728a', size: 22, text, layerId: layer })
  if (id === 'lined' || id === 'practice') for (let y=140; y<880; y+=52) line(72,y,1456,1)
  if (id === 'practice') label(80,56,'Writing practice')
  if (id === 'mindmap') { slide.objects.push({id:crypto.randomUUID(),type:'circle',x:650,y:350,w:300,h:180,color:'#b9a9e6',size:3,layerId:layer}); for (const [x,y,w,h] of [[180,150,270,150],[1150,150,270,150],[180,620,270,150],[1150,620,270,150]]) slide.objects.push({id:crypto.randomUUID(),type:'rect',x,y,w,h,color:'#c9d9f5',size:3,layerId:layer}) }
  if (id === 'flowchart') { box(550,100,500,110,'#90cbb8'); box(550,370,500,110,'#b8c6eb'); box(550,640,500,110,'#f1c28c'); line(800,210,2,160); line(800,480,2,160) }
  if (id === 'vocabulary') { label(90,54,'Vocabulary table'); for(let x=100;x<=1500;x+=466) line(x,150,2,650); for(let y=150;y<=800;y+=130) line(100,y,1400,2); }
  if (id === 'essay') { label(90,48,'Plan your ideas'); for(let y=150;y<=820;y+=160){box(70,y,1460,135,'#e0e6f1');} }
  if (id === 'presentation') { box(55,45,1490,810,'#dfe5ef'); line(90,760,1420,2) }
  return doc
}
