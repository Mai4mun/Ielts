import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, BookMarked, BookOpen, Bookmark, Check, ChevronDown, ChevronRight, Clock3, Command, Compass, FilePlus2, FileText, Focus, GraduationCap, Headphones, Home, Layers3, Library, Menu, Moon, PenLine, Search, Settings2, Sparkles, Sun, Timer, Users, X, Mic2, BookCopy, ClipboardList, NotebookPen, PanelRightClose, PanelRightOpen, Presentation, Plus, Trash2, Volume2, WandSparkles } from 'lucide-react'
import BoardWorkspace from './BoardWorkspace'
import { deleteBoard, freshBoard, getBoard, listBoards, saveBoard, templateBoard, templates, type BoardDoc } from './model'

type Route = {path:string; title:string; description:string; icon:string}
const routes:Route[]=[
  {path:'/',title:'Home',description:'Your classroom home for From Batch 107 and IELTS Heaven.',icon:'home'},
  {path:'/smart-board',title:'Smart Board',description:'Open your classroom workspace, templates, and saved board files.',icon:'board'},
  {path:'/introduction',title:'Introduction',description:'The introduction page for Batch 107.',icon:'intro'},
  {path:'/notes',title:'Notes',description:'Browse notes by IELTS skill.',icon:'notes'},
  {path:'/notes/listening',title:'Listening notes',description:'Notes workspace for IELTS Listening.',icon:'listening'},
  {path:'/notes/reading',title:'Reading notes',description:'Notes workspace for IELTS Reading.',icon:'reading'},
  {path:'/notes/writing',title:'Writing notes',description:'Notes workspace for IELTS Writing.',icon:'writing'},
  {path:'/notes/speaking',title:'Speaking notes',description:'Notes workspace for IELTS Speaking.',icon:'speaking'},
  {path:'/grammar',title:'Grammar',description:'Grammar page, ready for future content.',icon:'grammar'},
  {path:'/cambridge',title:'Cambridge',description:'Cambridge resources page.',icon:'books'},
  {path:'/other-books',title:'Other Books',description:'Other books and resources page.',icon:'books'},
  {path:'/mock-test',title:'Mock Test',description:'Mock test workspace.',icon:'test'},
  {path:'/writing/task-1',title:'Writing Task 1',description:'Writing Task 1 page, ready for future content.',icon:'writing'},
  {path:'/writing/task-2',title:'Writing Task 2',description:'Writing Task 2 page, ready for future content.',icon:'writing'},
  {path:'/speaking/introduction',title:'Speaking Introduction',description:'Speaking introduction page, ready for future content.',icon:'speaking'},
  {path:'/speaking/cue-card',title:'Speaking Cue Card',description:'Speaking cue card page, ready for future content.',icon:'speaking'},
  {path:'/speaking/follow-up',title:'Speaking Follow-up',description:'Speaking follow-up page, ready for future content.',icon:'speaking'},
  {path:'/developer',title:'Developer',description:'Developer: Maimun Islam.',icon:'developer'},
]
const cardData=[
  {title:'Introduction',to:'/introduction',icon:GraduationCap,color:'blue',text:'Start here'},
  {title:'Listening',to:'/notes/listening',icon:Headphones,color:'blue',text:'Explore the skill'},
  {title:'Reading',to:'/notes/reading',icon:BookOpen,color:'green',text:'Explore the skill'},
  {title:'Writing',to:'/notes/writing',icon:PenLine,color:'orange',text:'Choose a task',submenu:[['Task 1','/writing/task-1'],['Task 2','/writing/task-2']]},
  {title:'Speaking',to:'/notes/speaking',icon:Mic2,color:'purple',text:'Choose a topic',submenu:[['Introduction','/speaking/introduction'],['Cue Card','/speaking/cue-card'],['Follow-up','/speaking/follow-up']]},
  {title:'Grammar',to:'/grammar',icon:NotebookPen,color:'mint',text:'Grammar workspace'},
  {title:'Notes',to:'/notes',icon:BookMarked,color:'peach',text:'Browse all notes'},
  {title:'Cambridge',to:'/cambridge',icon:Library,color:'lavender',text:'Resource library'},
  {title:'Other Books',to:'/other-books',icon:BookCopy,color:'sky',text:'More resources'},
  {title:'Mock Test',to:'/mock-test',icon:ClipboardList,color:'yellow',text:'Test workspace'},
]
const getIcon=(id:string)=>({home:Home,board:PanelRightOpen,intro:GraduationCap,notes:BookMarked,listening:Headphones,reading:BookOpen,writing:PenLine,speaking:Mic2,grammar:NotebookPen,books:Library,test:ClipboardList,developer:Users}[id]??Compass)
const readLS=<T,>(key:string,fallback:T):T=>{try{const x=localStorage.getItem(key);return x?JSON.parse(x) as T:fallback}catch{return fallback}}

function Reveal({title='Show answer',children}:{title?:string;children:React.ReactNode}){const [open,setOpen]=useState(false);return <div className="reveal-component"><button onClick={()=>setOpen(v=>!v)} aria-expanded={open}>{open?'Hide':'Show'} {title}</button>{open&&<div>{children}</div>}</div>}

export default function App(){
  const [route,setRoute]=useState(()=>location.hash.slice(1)||'/')
  const [theme,setTheme]=useState<'light'|'dark'>(()=>readLS('fb107-theme','light'))
  const [fontScale,setFontScale]=useState(()=>readLS('fb107-font',1))
  const [drawer,setDrawer]=useState(false),[notesExpanded,setNotesExpanded]=useState(false)
  const [searchOpen,setSearchOpen]=useState(false),[query,setQuery]=useState(''),[searchIndex,setSearchIndex]=useState(0)
  const [splitOpen,setSplitOpen]=useState(false),[ratio,setRatio]=useState(()=>readLS('fb107-ratio',.5)),[dragging,setDragging]=useState(false)
  const [focus,setFocus]=useState(false),[presentation,setPresentation]=useState(false)
  const [doc,setDoc]=useState<BoardDoc|null>(null),[saveState,setSaveState]=useState<'saved'|'saving'|'error'>('saved')
  const [boards,setBoards]=useState<BoardDoc[]>([]),[boardError,setBoardError]=useState('')
  const [timerOpen,setTimerOpen]=useState(false),[timerMode,setTimerMode]=useState<'countdown'|'stopwatch'>('countdown'),[timerValue,setTimerValue]=useState(300),[timerRunning,setTimerRunning]=useState(false),[countdownInput,setCountdownInput]=useState(5)
  const [favorites,setFavorites]=useState<string[]>(()=>readLS('fb107-favorites',[])),[notes,setNotes]=useState(()=>readLS('fb107-teacher-notes','')),[notesOpen,setNotesOpen]=useState(false),[bookmarkOpen,setBookmarkOpen]=useState(false)
  const [recent,setRecent]=useState<string[]>(()=>readLS('fb107-recent',[]))
  const inputRef=useRef<HTMLInputElement>(null),dividerRef=useRef<HTMLDivElement>(null),dragStartRef=useRef({x:0,ratio:.5}),saveTimerRef=useRef<number|undefined>(undefined)
  useEffect(()=>{const onHash=()=>setRoute(location.hash.slice(1)||'/');window.addEventListener('hashchange',onHash);return()=>window.removeEventListener('hashchange',onHash)},[])
  const navigate=useCallback((path:string)=>{if(path!==route){location.hash=path;setRoute(path)}setDrawer(false);setSearchOpen(false);setQuery('');window.scrollTo({top:0,behavior:'smooth'})},[route])
  useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('fb107-theme',JSON.stringify(theme))},[theme])
  useEffect(()=>{document.documentElement.style.setProperty('--classroom-scale',String(fontScale));localStorage.setItem('fb107-font',JSON.stringify(fontScale))},[fontScale])
  useEffect(()=>localStorage.setItem('fb107-ratio',JSON.stringify(ratio)),[ratio])
  useEffect(()=>localStorage.setItem('fb107-favorites',JSON.stringify(favorites)),[favorites])
  useEffect(()=>localStorage.setItem('fb107-teacher-notes',JSON.stringify(notes)),[notes])
  useEffect(()=>localStorage.setItem('fb107-recent',JSON.stringify(recent)),[recent])
  const refreshBoards=useCallback(async()=>{try{setBoards(await listBoards());setBoardError('')}catch(e){setBoardError(e instanceof Error?e.message:'Board storage could not be opened.')}},[])
  useEffect(()=>{refreshBoards()},[refreshBoards,route,doc?.updatedAt])
  useEffect(()=>{if(!doc)return;setSaveState('saving');if(saveTimerRef.current)window.clearTimeout(saveTimerRef.current);saveTimerRef.current=window.setTimeout(()=>{saveBoard(doc).then(()=>{setSaveState('saved');refreshBoards()}).catch(e=>{setSaveState('error');setBoardError(e instanceof Error?e.message:'Board save failed.')})},650);return()=>{if(saveTimerRef.current)window.clearTimeout(saveTimerRef.current)}},[doc,refreshBoards])
  useEffect(()=>{if(!timerRunning)return;const id=window.setInterval(()=>setTimerValue(v=>timerMode==='countdown'?Math.max(0,v-1):v+1),1000);return()=>window.clearInterval(id)},[timerRunning,timerMode])
  useEffect(()=>{if(timerMode==='countdown'&&timerValue===0)setTimerRunning(false)},[timerValue,timerMode])
  useEffect(()=>{if(searchOpen){requestAnimationFrame(()=>inputRef.current?.focus())}},[searchOpen])
  useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setSearchOpen(true);setDrawer(false)}if(e.key==='Escape'){setSearchOpen(false);setQuery('');setDrawer(false);setFocus(false);setPresentation(false);if(document.fullscreenElement)document.exitFullscreen?.();setTimerOpen(false);setNotesOpen(false);setBookmarkOpen(false)}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[])
  const openBoard=useCallback(async(id?:string)=>{setBoardError('');try{if(!id&&doc){setSplitOpen(true);return}if(doc&&doc.id!==id)await saveBoard(doc);let next=id===doc?.id?doc:(id?await getBoard(id):undefined);if(!next){next=freshBoard();await saveBoard(next)}setDoc(next);setSplitOpen(true);setRecent(r=>[next!.id,...r.filter(x=>x!==next!.id)].slice(0,6));if(id)navigate('/smart-board')}catch(e){setBoardError(e instanceof Error?e.message:'Could not open board storage.')}},[navigate,doc])
  const createTemplate=async(id:string)=>{try{if(doc)await saveBoard(doc);const next=templateBoard(id);setDoc(next);setSplitOpen(true);setRecent(r=>[next.id,...r].slice(0,6));navigate('/smart-board')}catch(e){setBoardError(e instanceof Error?e.message:'Could not create a board.')}}
  const closeBoard=()=>setSplitOpen(false)
  const changeRoute=(path:string)=>navigate(path)
  const results=useMemo(()=>{const q=query.trim().toLowerCase();if(!q)return[];return routes.filter(r=>`${r.title} ${r.description} ${r.path}`.toLowerCase().includes(q)).slice(0,8)},[query])
  const chooseSearch=(r:Route)=>{navigate(r.path);setQuery('')}
  const toggleFavorite=()=>setFavorites(f=>f.includes(route)?f.filter(x=>x!==route):[...f,route])
  const isFavorite=favorites.includes(route)
  const splitStart=(e:React.PointerEvent)=>{dragStartRef.current={x:window.innerWidth<=760?e.clientY:e.clientX,ratio};setDragging(true);(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)}
  const splitMove=(e:React.PointerEvent)=>{if(!dragging)return;const vertical=window.innerWidth<=760,rect=dividerRef.current?.parentElement?.getBoundingClientRect(),length=vertical?window.innerHeight:(rect?.width??window.innerWidth),coordinate=vertical?e.clientY:e.clientX;setRatio(Math.min(.76,Math.max(.24,dragStartRef.current.ratio+(coordinate-dragStartRef.current.x)/length)))}
  const splitEnd=()=>setDragging(false)
  const preset=(v:number)=>{setRatio(v);setSplitOpen(true)}
  const cycleRatio=()=>{const choices=[.5,.65,.35];const i=choices.findIndex(x=>Math.abs(x-ratio)<.04);setRatio(choices[(i+1)%choices.length])}
  const focusMode=()=>{const next=!focus;setFocus(next);if(next)document.documentElement.requestFullscreen?.().catch(()=>setFocus(true));else if(document.fullscreenElement)document.exitFullscreen?.()}
  const startBlank=()=>createTemplate('plain')
  const renameBoard=async(b:BoardDoc)=>{const name=window.prompt('Rename board',b.name);if(name?.trim()){const next={...b,name:name.trim(),updatedAt:Date.now()};try{await saveBoard(next);await refreshBoards();if(doc?.id===b.id)setDoc(next)}catch(e){setBoardError(e instanceof Error?e.message:'Could not rename board.')}}}
  const duplicateBoard=async(b:BoardDoc)=>{const next=JSON.parse(JSON.stringify(b)) as BoardDoc;next.id=crypto.randomUUID();next.name=`${b.name} copy`;next.createdAt=Date.now();next.updatedAt=Date.now();try{await saveBoard(next);await refreshBoards()}catch(e){setBoardError(e instanceof Error?e.message:'Could not duplicate board.')}}
  const removeBoard=async(b:BoardDoc)=>{if(!window.confirm(`Permanently delete “${b.name}”?`))return;try{await deleteBoard(b.id);if(doc?.id===b.id){setDoc(null);setSplitOpen(false)}await refreshBoards()}catch(e){setBoardError(e instanceof Error?e.message:'Could not delete board.')}}
  const duration=(s:number)=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`
  const fmtDate=(t:number)=>new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(new Date(t))

  return <div className={`app ${splitOpen?'split-open':''} ${focus?'focus-fallback':''} ${presentation?'presentation-mode':''}`}>
    <header className="topbar">
      <button className="brand" onClick={()=>navigate('/')} aria-label="From Batch 107 home"><span>From</span><span>Batch</span><span>107</span><i className="brand-spark"><Sparkles size={15}/></i></button>
      <div className={`nav-tools ${searchOpen?'searching':''}`}>
        {!searchOpen&&<div className="font-controls"><button onClick={()=>setFontScale(v=>Math.max(.85,+(v-.05).toFixed(2)))} aria-label="Decrease classroom font size">A−</button><button onClick={()=>setFontScale(v=>Math.min(1.45,+(v+.05).toFixed(2)))} aria-label="Increase classroom font size">A+</button></div>}
        <div className={`search-area ${searchOpen?'open':''}`}>
          {searchOpen&&<><input ref={inputRef} value={query} onChange={e=>{setQuery(e.target.value);setSearchIndex(0)}} onKeyDown={e=>{if(e.key==='ArrowDown'&&results.length){e.preventDefault();setSearchIndex(i=>(i+1)%results.length)}if(e.key==='ArrowUp'&&results.length){e.preventDefault();setSearchIndex(i=>(i-1+results.length)%results.length)}if(e.key==='Enter'&&results[searchIndex])chooseSearch(results[searchIndex])}} placeholder="Search pages…" aria-label="Search the website"/><span className="search-shortcut"><Command size={12}/> K</span></>}
          <button className="icon-button" onClick={()=>{setSearchOpen(v=>!v);setQuery('')}} aria-label={searchOpen?'Close search':'Open search'}>{searchOpen?<X size={21}/>:<Search size={21}/>}</button>
          {searchOpen&&query&&<div className="search-results" role="listbox">{results.length?results.map((r,i)=>{const Icon=getIcon(r.icon);return <button key={r.path} className={i===searchIndex?'active':''} onMouseEnter={()=>setSearchIndex(i)} onClick={()=>chooseSearch(r)} role="option"><span className="search-result-icon"><Icon size={17}/></span><span><b>{r.title}</b><small>{r.description}</small></span><ChevronRight size={16}/></button>}):<p>No matching pages found.</p>}</div>}
        </div>
        {!searchOpen&&<><button className={`icon-button ${focus?'active':''}`} onClick={focusMode} aria-label="Toggle focus mode" title="Focus mode"><Focus size={21}/></button><button className="icon-button hamburger" onClick={()=>setDrawer(true)} aria-label="Open navigation menu"><Menu size={24}/></button></>}
      </div>
    </header>
    {focus&&<button className="exit-focus-chip" onClick={focusMode}>Exit focus <X size={15}/></button>}

    <div className={`page-layout ${splitOpen?'split-active':''} ${route==='/smart-board'?'board-route':''}`} style={{'--main-ratio':`${ratio*100}%`,'--mobile-board-height':`${(1-ratio)*100}vh`} as React.CSSProperties}>
      <main className="page-pane" key="persistent-page-pane">
        {route==='/'?<HomePage navigate={navigate} openBoard={()=>openBoard()} />:route==='/smart-board'?<BoardLibrary boards={boards} recent={recent} error={boardError} create={createTemplate} open={openBoard} blank={startBlank} rename={renameBoard} duplicate={duplicateBoard} remove={removeBoard} refresh={refreshBoards} />:<ContentPage route={routes.find(r=>r.path===route)??routes[0]} navigate={navigate} bookmarked={isFavorite} toggleBookmark={toggleFavorite} />}
      </main>
      {splitOpen&&<div className={`split-divider ${dragging?'dragging':''}`} ref={dividerRef} onPointerDown={splitStart} onPointerMove={splitMove} onPointerUp={splitEnd} onPointerCancel={splitEnd} onDoubleClick={cycleRatio} role="separator" aria-label="Resize website and board panes" aria-orientation={window.innerWidth<=760?'horizontal':'vertical'} tabIndex={0} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowUp')setRatio(v=>Math.max(.24,v-.03));if(e.key==='ArrowRight'||e.key==='ArrowDown')setRatio(v=>Math.min(.76,v+.03))}}><span className="divider-handle"><i/><i/><i/></span></div>}
      <aside className={`board-pane ${splitOpen?'open':''}`} aria-hidden={!splitOpen}><BoardWorkspace doc={doc} onChange={setDoc} saveState={saveState} onClose={closeBoard}/></aside>
    </div>

    <footer className="site-footer"><span>Made by <b>Maimun Islam Shehad.</b> All rights reserved.</span><span>{new Date().getFullYear()} <i>✦</i> From Batch 107</span></footer>

    {!focus&&route!=='/smart-board'&&<div className="classroom-dock" aria-label="Classroom tools">
      <button onClick={()=>setTimerOpen(v=>!v)} aria-label="Open classroom timer" title="Classroom timer"><Timer size={19}/></button>
      <button className={isFavorite?'favorited':''} onClick={toggleFavorite} aria-label={isFavorite?'Remove bookmark':'Bookmark this page'} title="Bookmark page"><Bookmark size={18} fill={isFavorite?'currentColor':'none'}/></button>
      <button onClick={()=>setBookmarkOpen(v=>!v)} aria-label="Show bookmarks" title="Bookmarks"><BookMarked size={18}/></button>
      <button onClick={()=>setNotesOpen(v=>!v)} aria-label="Open private teacher notes" title="Teacher notes"><FileText size={18}/></button>
      <button onClick={()=>setPresentation(v=>!v)} aria-label="Toggle presentation mode" title="Presentation mode"><Presentation size={18}/></button>
      <button className={splitOpen?'is-on':''} onClick={()=>splitOpen?setSplitOpen(false):openBoard()} aria-label={splitOpen?'Close Smart Board panel':'Open Smart Board beside page'} title="Open Smart Board"><PanelRightOpen size={18}/></button>
    </div>}

    {splitOpen&&<div className="split-presets"><button onClick={()=>preset(.5)} title="50% page and board">50 / 50</button><button onClick={()=>preset(.65)} title="65% page, 35% board">65 / 35</button><button onClick={()=>preset(.35)} title="35% page, 65% board">35 / 65</button><button onClick={()=>setSplitOpen(false)} title="Collapse board"><PanelRightClose size={15}/></button><button onClick={()=>setRatio(.24)} title="Maximize board"><ArrowRight size={15}/></button></div>}

    {drawer&&<><button className="drawer-scrim" aria-label="Close menu" onClick={()=>setDrawer(false)}/><aside className="nav-drawer" aria-label="Navigation menu"><div className="drawer-head"><div><span>Batch 107</span><small>By Maimun Islam</small></div><div className="drawer-head-actions"><button className="theme-toggle" onClick={()=>setTheme(theme==='light'?'dark':'light')} aria-label="Toggle light and dark theme">{theme==='light'?<Moon size={18}/>:<Sun size={18}/>}<i/></button><button className="icon-button" onClick={()=>setDrawer(false)} aria-label="Close navigation menu"><X size={21}/></button></div></div><nav className="drawer-nav">
        <DrawerLink route="/" active={route==='/'} icon={<Home/>} click={navigate}>Home</DrawerLink><DrawerLink route="/smart-board" active={route==='/smart-board'} icon={<PanelRightOpen/>} click={navigate}>Smart Board</DrawerLink><DrawerLink route="/introduction" active={route==='/introduction'} icon={<GraduationCap/>} click={navigate}>Introduction</DrawerLink>
        <div className="notes-nav-row"><DrawerLink route="/notes" active={route.startsWith('/notes')} icon={<BookMarked/>} click={navigate}>Notes</DrawerLink><button className="notes-expand" onClick={()=>setNotesExpanded(v=>!v)} aria-label={notesExpanded?'Collapse Notes pages':'Expand Notes pages'} aria-expanded={notesExpanded}><ChevronDown className={notesExpanded?'rotated':''}/></button></div>
        {notesExpanded&&<div className="drawer-subnav">{[['Listening','/notes/listening',Headphones],['Reading','/notes/reading',BookOpen],['Writing','/notes/writing',PenLine],['Speaking','/notes/speaking',Mic2]].map(([name,path,Icon])=><DrawerLink key={String(path)} route={String(path)} active={route===path} icon={<Icon/>} click={navigate}>{String(name)}</DrawerLink>)}</div>}
        <div className="drawer-divider"/><DrawerLink route="/grammar" active={route==='/grammar'} icon={<NotebookPen/>} click={navigate}>Grammar</DrawerLink><DrawerLink route="/cambridge" active={route==='/cambridge'} icon={<Library/>} click={navigate}>Cambridge</DrawerLink><DrawerLink route="/mock-test" active={route==='/mock-test'} icon={<ClipboardList/>} click={navigate}>Mock Test</DrawerLink><DrawerLink route="/developer" active={route==='/developer'} icon={<Users/>} click={navigate}>Developer</DrawerLink>
        <div className="drawer-divider"/><DrawerLink route="/other-books" active={route==='/other-books'} icon={<BookCopy/>} click={navigate}>Other Books</DrawerLink>
      </nav><div className="drawer-foot"><span className="drawer-avatar">B</span><div><b>From Batch 107</b><small>IELTS Heaven workspace</small></div><Sparkles size={18}/></div></aside></>}

    {searchOpen&&<button className="search-outside" aria-label="Close search suggestions" onClick={()=>{setSearchOpen(false);setQuery('')}}/>}
    {timerOpen&&<div className="utility-pop timer-pop"><div className="utility-head"><div><Clock3 size={17}/> Classroom timer</div><button onClick={()=>setTimerOpen(false)} aria-label="Close timer"><X size={17}/></button></div><div className="timer-mode"><button className={timerMode==='countdown'?'active':''} onClick={()=>{setTimerMode('countdown');setTimerRunning(false);setTimerValue(countdownInput*60)}}>Countdown</button><button className={timerMode==='stopwatch'?'active':''} onClick={()=>{setTimerMode('stopwatch');setTimerRunning(false);setTimerValue(0)}}>Stopwatch</button></div><strong className="timer-digits">{duration(timerValue)}</strong>{timerMode==='countdown'&&<label className="timer-minutes">Minutes <input type="number" min="1" max="180" value={countdownInput} onChange={e=>{const n=Math.max(1,Math.min(180,+e.target.value));setCountdownInput(n);if(!timerRunning)setTimerValue(n*60)}}/></label>}<div className="timer-actions"><button className="primary-button" onClick={()=>setTimerRunning(v=>!v)}>{timerRunning?'Pause':'Start'}</button><button className="soft-button" onClick={()=>{setTimerRunning(false);setTimerValue(timerMode==='countdown'?countdownInput*60:0)}}>Reset</button></div></div>}
    {bookmarkOpen&&<div className="utility-pop bookmark-pop"><div className="utility-head"><div><Bookmark size={17}/> Bookmarked pages</div><button onClick={()=>setBookmarkOpen(false)} aria-label="Close bookmarks"><X size={17}/></button></div>{favorites.length?favorites.map(path=>{const r=routes.find(x=>x.path===path);return r?<button className="bookmark-entry" key={path} onClick={()=>{navigate(path);setBookmarkOpen(false)}}>{r.title}<ChevronRight size={15}/></button>:null}):<p className="utility-empty">Bookmark pages with the ribbon button to keep them here.</p>}</div>}
    {notesOpen&&<div className="utility-pop notes-pop"><div className="utility-head"><div><FileText size={17}/> Private teacher notes</div><button onClick={()=>setNotesOpen(false)} aria-label="Close notes"><X size={17}/></button></div><small>Saved on this device only</small><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Add a private note for your class…" aria-label="Private teacher notes"/><span className="local-save"><Check size={13}/> Autosaved locally</span></div>}
  </div>
}

function DrawerLink({route,active,icon,click,children}:{route:string;active:boolean;icon:React.ReactNode;click:(x:string)=>void;children:React.ReactNode}){return <button className={`drawer-link ${active?'current':''}`} onClick={()=>click(route)}>{icon}<span>{children}</span>{active&&<i/>}</button>}

function HomePage({navigate,openBoard}:{navigate:(p:string)=>void;openBoard:()=>void}){const [open,setOpen]=useState<string|null>(null);return <div className="home-page">
  <section className="hero"><div className="hero-ornament ornament-one"/><div className="hero-ornament ornament-two"/><div className="hero-chip"><Sparkles size={14}/> YOUR CLASSROOM, IN ONE PLACE</div><h1><span className="hero-ielts">IELTS</span><span className="hero-heaven">Heaven<span className="hero-period">.</span></span></h1><p className="hero-byline"><span className="byline-rule"/>By Maimun Islam<span className="byline-rule"/></p><p className="hero-copy">A clear space to learn, teach and make progress — one skill at a time.</p><div className="hero-actions"><button className="primary-button" onClick={openBoard}><PenLine size={18}/> Open Smart Board <ArrowRight size={17}/></button><button className="hero-link" onClick={()=>navigate('/introduction')}>Explore the workspace <ArrowDownRight size={17}/></button></div><div className="hero-illustration" aria-hidden="true"><div className="hero-orbit orbit-a"/><div className="hero-orbit orbit-b"/><div className="hero-card-float"><BookOpen size={22}/></div><div className="hero-card-float second"><Headphones size={22}/></div><div className="hero-star star-a">✦</div><div className="hero-star star-b">✳</div></div></section>
  <section className="sections-area"><div className="section-heading"><div><span className="eyebrow">PICK UP WHERE YOU ARE</span><h2>Explore your learning space</h2></div><span className="section-count"><span>10</span> destinations</span></div><div className="home-grid">{cardData.map(({title,to,icon:Icon,color,text,submenu})=><article key={title} className={`home-card card-${color} ${open===title?'menu-open':''}`}><button className="home-card-main" onClick={()=>navigate(to)}><span className="card-illustration"><Icon size={38} strokeWidth={1.7}/><i/></span><span className="card-copy"><span className="card-kicker">{title==='Introduction'?'GET STARTED':title==='Listening'||title==='Reading'||title==='Writing'||title==='Speaking'?'IELTS SKILL':'CLASSROOM SPACE'}</span><strong>{title}</strong><small>{text}<ArrowRight size={14}/></small></span></button>{submenu&&<><button className="card-dropdown-trigger" aria-label={`Open ${title} pages`} aria-expanded={open===title} onClick={()=>setOpen(open===title?null:title)}><ChevronDown size={17}/></button>{open===title&&<div className="card-dropdown">{submenu.map(([label,path])=><button key={path} onClick={()=>{setOpen(null);navigate(path)}}>{label}<ArrowRight size={14}/></button>)}</div>}</>}</article>)}</div></section>
  </div>}

function ContentPage({route,navigate,bookmarked,toggleBookmark}:{route:Route;navigate:(p:string)=>void;bookmarked:boolean;toggleBookmark:()=>void}){const Icon=getIcon(route.icon);return <div className="content-page"><div className="breadcrumbs"><button onClick={()=>navigate('/')}>Home</button><ChevronRight size={14}/><span>{route.title}</span></div><div className="page-title-row"><div className={`page-title-icon icon-${route.icon}`}><Icon size={28}/></div><div><span className="eyebrow">FROM BATCH 107</span><h1>{route.title}</h1></div><button className={`bookmark-page ${bookmarked?'saved':''}`} onClick={toggleBookmark} aria-label={bookmarked?'Remove bookmark':'Bookmark page'}><Bookmark size={18} fill={bookmarked?'currentColor':'none'}/></button></div>
    {route.path==='/developer'?<div className="developer-card"><span className="developer-monogram">MI</span><div><span className="eyebrow">DEVELOPER</span><h2>Maimun Islam</h2><p>Made by Maimun Islam Shehad.</p></div></div>:route.path==='/notes'?<div className="notes-index"><p>Choose a skill to open its notes workspace.</p><div>{[['Listening','/notes/listening',Headphones],['Reading','/notes/reading',BookOpen],['Writing','/notes/writing',PenLine],['Speaking','/notes/speaking',Mic2]].map(([name,path,I])=><button key={String(path)} onClick={()=>navigate(String(path))}><I size={20}/><b>{String(name)}</b><ArrowRight size={17}/></button>)}</div></div>:<div className="empty-content"><div className="empty-art"><span/><span/><span/><Sparkles size={25}/></div><h2>This space is ready for you.</h2><p>Content for this page can be added when it is ready.</p><button className="soft-button" onClick={()=>navigate('/smart-board')}><PenLine size={16}/> Open Smart Board</button></div>}
  </div>}

function BoardLibrary({boards,recent,error,create,open,blank,rename,duplicate,remove,refresh}:{boards:BoardDoc[];recent:string[];error:string;create:(id:string)=>void;open:(id?:string)=>void;blank:()=>void;rename:(b:BoardDoc)=>void;duplicate:(b:BoardDoc)=>void;remove:(b:BoardDoc)=>void;refresh:()=>void}){return <div className="library-page"><div className="library-hero"><div><span className="eyebrow">CLASSROOM WORKSPACE</span><h1>Smart Board</h1><p>Make a fresh canvas, pick a layout, or continue where you left off.</p></div><div className="library-hero-art"><div><PenLine size={34}/></div><i/><i/></div></div>{error&&<div className="error-banner" role="alert">{error}<button onClick={refresh}>Retry</button></div>}
  <section className="library-section"><div className="section-heading compact"><div><span className="eyebrow">START A NEW BOARD</span><h2>Choose a starting point</h2></div><button className="primary-button" onClick={blank}><Plus size={17}/> Blank board</button></div><div className="template-grid">{templates.map(t=><button className="template-card" key={t.id} onClick={()=>create(t.id)}><span className={`template-preview preview-${t.id}`}><i/><i/><i/><i/><b>{t.id==='mindmap'?'✳':t.id==='flowchart'?'↘':t.id==='plain'?'＋':''}</b></span><span><b>{t.name}</b><small>{t.detail}</small></span><ArrowRight size={16}/></button>)}</div></section>
  {recent.length>0&&<section className="library-section"><div className="section-heading compact"><div><span className="eyebrow">PICK UP AGAIN</span><h2>Recently opened</h2></div></div><div className="saved-board-row">{recent.map(id=>{const b=boards.find(x=>x.id===id);return b?<button className="recent-board" key={id} onClick={()=>open(b.id)}><span className="recent-thumb"><FileText size={21}/></span><span><b>{b.name}</b><small>Edited {new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(new Date(b.updatedAt))}</small></span><ArrowRight size={16}/></button>:null})}</div></section>}
  <section className="library-section"><div className="section-heading compact"><div><span className="eyebrow">YOUR LIBRARY</span><h2>Saved boards <span className="count-pill">{boards.length}</span></h2></div></div>{boards.length?<div className="saved-board-list">{boards.map(b=><article className="saved-board" key={b.id}><button className="saved-board-open" onClick={()=>open(b.id)}><span className="saved-board-icon"><Layers3 size={19}/></span><span><b>{b.name||'Untitled board'}</b><small>{b.slides.length} {b.slides.length===1?'slide':'slides'} · Updated {new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(new Date(b.updatedAt))}</small></span></button><div className="saved-board-actions"><button onClick={()=>rename(b)}>Rename</button><button onClick={()=>duplicate(b)}>Duplicate</button><button className="danger-action" onClick={()=>remove(b)} aria-label={`Delete ${b.name}`}><Trash2 size={16}/></button></div></article>)}</div>:<div className="empty-library"><BookOpen size={25}/><b>Your saved boards will live here.</b><span>Start with a blank canvas or choose a layout above.</span></div>}</section>
  <p className="storage-note"><span>◉</span> Boards are saved in this browser. Export JSON backups to move your work to another device.</p>
 </div>}
