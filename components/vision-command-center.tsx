"use client";

import { useEffect, useRef, useState } from "react";
import {
  Activity,
  Camera,
  Crosshair,
  Flame,
  LocateFixed,
  Pause,
  Play,
  ScanLine,
  Waypoints,
  ZoomIn,
} from "lucide-react";

type CameraId = "cam01" | "cam02" | "cam03";
type TargetKind = "VEHICLE" | "PEDESTRIAN";
type Point = { x: number; y: number };

type Target = {
  id: string;
  kind: TargetKind;
  confidence: number;
  x: number;
  y: number;
  direction: 1 | -1;
  speed: number;
  path: Point[];
  bounds: { x: number; y: number; width: number; height: number };
};

type Controls = {
  camera: CameraId;
  zoom: number;
  intensity: number;
  paused: boolean;
  detections: boolean;
  tracking: boolean;
  paths: boolean;
  heatmap: boolean;
  mode: "detection" | "tracking";
};

type Inspection = {
  id: string;
  kind: TargetKind;
  confidence: number;
  x: number;
  y: number;
  direction: number;
};

type EventItem = { id: number; time: string; text: string };

const CAMERAS: { id: CameraId; title: string; caption: string; horizon: number; vanishing: number; width: number }[] = [
  { id: "cam01", title: "CAM 01", caption: "STREET VIEW", horizon: 0.39, vanishing: 0.5, width: 1 },
  { id: "cam02", title: "CAM 02", caption: "CROSSING VIEW", horizon: 0.33, vanishing: 0.58, width: 1.18 },
  { id: "cam03", title: "CAM 03", caption: "OVERVIEW", horizon: 0.3, vanishing: 0.47, width: 0.86 },
];

const TARGET_SEED: Omit<Target, "path" | "bounds">[] = [
  { id: "V-104", kind: "VEHICLE", confidence: 98.4, x: 0.14, y: 0.78, direction: 1, speed: 0.046 },
  { id: "V-108", kind: "VEHICLE", confidence: 96.8, x: 0.79, y: 0.69, direction: -1, speed: 0.032 },
  { id: "P-021", kind: "PEDESTRIAN", confidence: 96.2, x: 0.38, y: 0.7, direction: 1, speed: 0.021 },
  { id: "P-026", kind: "PEDESTRIAN", confidence: 94.7, x: 0.63, y: 0.68, direction: -1, speed: 0.016 },
];

const initialTargets = (): Target[] => TARGET_SEED.map((target) => ({ ...target, path: [], bounds: { x: 0, y: 0, width: 0, height: 0 } }));
const timeLabel = () => new Date().toLocaleTimeString("en-GB", { hour12: false });

export function VisionCommandCenter({ darkTheme = false }: { darkTheme?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const refreshRef = useRef<(() => void) | null>(null);
  const targetsRef = useRef<Target[]>(initialTargets());
  const selectedRef = useRef<string | null>(null);
  const controlsRef = useRef<Controls>({ camera: "cam01", zoom: 1, intensity: 58, paused: false, detections: true, tracking: true, paths: true, heatmap: false, mode: "tracking" });
  const sequenceRef = useRef(0);
  const [camera, setCamera] = useState<CameraId>("cam01");
  const [zoom, setZoom] = useState(1);
  const [intensity, setIntensity] = useState(58);
  const [paused, setPaused] = useState(false);
  const [detections, setDetections] = useState(true);
  const [tracking, setTracking] = useState(true);
  const [paths, setPaths] = useState(true);
  const [heatmap, setHeatmap] = useState(false);
  const [mode, setMode] = useState<"detection" | "tracking">("tracking");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [clock, setClock] = useState(timeLabel);

  const addEvent = (text: string) => {
    setEvents((current) => [{ id: ++sequenceRef.current, time: timeLabel(), text }, ...current].slice(0, 4));
  };

  useEffect(() => {
    controlsRef.current = { camera, zoom, intensity, paused, detections, tracking, paths, heatmap, mode };
  }, [camera, zoom, intensity, paused, detections, tracking, paths, heatmap, mode]);

  useEffect(() => {
    refreshRef.current?.();
  }, [camera, zoom, intensity, paused, detections, tracking, paths, heatmap, mode]);

  useEffect(() => {
    selectedRef.current = selectedId;
    if (!selectedId) {
      setInspection(null);
      return;
    }
    const target = targetsRef.current.find((entry) => entry.id === selectedId);
    if (target) setInspection({ id: target.id, kind: target.kind, confidence: target.confidence, x: target.x, y: target.y, direction: target.direction });
  }, [selectedId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(timeLabel());
      const target = selectedRef.current && targetsRef.current.find((entry) => entry.id === selectedRef.current);
      if (target) setInspection({ id: target.id, kind: target.kind, confidence: target.confidence, x: target.x, y: target.y, direction: target.direction });
    }, 250);
    addEvent("Street feed connected · simulation ready");
    addEvent("Tracking initialized · 4 objects");
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!paused) return;
    addEvent("Live feed paused");
  }, [paused]);

  useEffect(() => {
    if (camera) addEvent(`${CAMERAS.find((entry) => entry.id === camera)?.title} selected`);
  }, [camera]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    let width = 0;
    let height = 0;
    let ratio = 1;
    let frame = 0;
    let previous = 0;
    let visible = !document.hidden;
    let pointer: Point | null = null;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (!width || !height) return;
      ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(performance.now(), true);
    };

    const line = (points: Point[]) => {
      ctx.beginPath();
      points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
      ctx.stroke();
    };

    const drawVehicle = (x: number, y: number, w: number, h: number, flip: boolean) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(flip ? -1 : 1, 1);
      ctx.fillStyle = "rgba(12, 23, 26, .35)";
      ctx.beginPath(); ctx.ellipse(0, h * 0.35, w * 0.58, h * 0.13, 0, 0, Math.PI * 2); ctx.fill();
      const body = ctx.createLinearGradient(0, -h * 0.3, 0, h * 0.34);
      body.addColorStop(0, "#d2d7d1"); body.addColorStop(1, "#798781");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-w * .57, h * .18); ctx.lineTo(-w * .46, -h * .04); ctx.lineTo(-w * .22, -h * .29);
      ctx.lineTo(w * .25, -h * .29); ctx.lineTo(w * .47, -h * .05); ctx.lineTo(w * .58, h * .18);
      ctx.lineTo(w * .53, h * .3); ctx.lineTo(-w * .52, h * .3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(31, 47, 49, .85)"; ctx.lineWidth = Math.max(1, w * .018); ctx.stroke();
      ctx.fillStyle = "#394e53";
      ctx.beginPath(); ctx.moveTo(-w*.19,-h*.25);ctx.lineTo(w*.21,-h*.25);ctx.lineTo(w*.4,-h*.06);ctx.lineTo(-w*.35,-h*.06);ctx.closePath();ctx.fill();
      ctx.fillStyle = "#273436";
      [-w * .35, w * .35].forEach((wheel) => { ctx.beginPath(); ctx.ellipse(wheel, h*.24, w*.105, h*.16, 0, 0, Math.PI*2); ctx.fill(); });
      ctx.fillStyle = "#e5d8b8"; ctx.fillRect(w*.48,h*.06,w*.07,h*.035); ctx.fillRect(-w*.55,h*.06,w*.07,h*.035);
      ctx.restore();
    };

    const drawPedestrian = (x: number, y: number, size: number, phase: number) => {
      ctx.save(); ctx.translate(x, y);
      const stride = Math.sin(phase) * size * .09;
      ctx.fillStyle = "rgba(12, 23, 26, .32)";
      ctx.beginPath(); ctx.ellipse(0, size*.5, size*.28, size*.07, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = "#c2c8c0";
      ctx.beginPath(); ctx.arc(0, -size*.38, size*.105, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#aab4ae"; ctx.lineWidth = Math.max(2, size*.12); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0,-size*.24);ctx.lineTo(0,size*.11);
      ctx.moveTo(0,-size*.15);ctx.lineTo(-size*.2,size*.02+stride);
      ctx.moveTo(0,-size*.15);ctx.lineTo(size*.2,size*.02-stride);
      ctx.moveTo(0,size*.1);ctx.lineTo(-size*.13,size*.43+stride);
      ctx.moveTo(0,size*.1);ctx.lineTo(size*.13,size*.43-stride);ctx.stroke();
      ctx.restore();
    };

    const draw = (time: number, still = false) => {
      if (!width || !height) return;
      const controls = controlsRef.current;
      const view = CAMERAS.find((entry) => entry.id === controls.camera) ?? CAMERAS[0];
      const dt = previous ? Math.min((time - previous) / 1000, .04) : 0;
      previous = time;
      if (!still && !controls.paused && !reducedMotion.matches) {
        targetsRef.current.forEach((target) => {
          target.x += target.direction * target.speed * dt;
          if (target.x > .94) { target.x = .94; target.direction = -1; }
          if (target.x < .06) { target.x = .06; target.direction = 1; }
          target.path.push({ x: target.x, y: target.y });
          if (target.path.length > 34) target.path.shift();
        });
      }

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.scale(controls.zoom, controls.zoom);
      ctx.translate(width * (1 - 1 / controls.zoom) * -.5, height * (1 - 1 / controls.zoom) * -.5);
      const horizon = height * view.horizon;
      const vanishX = width * view.vanishing;
      const sky = ctx.createLinearGradient(0, 0, 0, horizon * 1.5);
      sky.addColorStop(0, view.id === "cam02" ? "#77898d" : "#819195"); sky.addColorStop(1, "#c2c7bd");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, width, horizon * 1.5);
      ctx.fillStyle = "#536367";
      const blocks = view.id === "cam02" ? [[0,.18,.52],[.18,.13,.34],[.72,.12,.4],[.84,.16,.56]] : view.id === "cam03" ? [[0,.14,.38],[.14,.14,.28],[.72,.13,.32],[.85,.15,.43]] : [[0,.2,.6],[.2,.11,.35],[.72,.11,.4],[.83,.17,.62]];
      blocks.forEach(([left, span, heightRatio], i) => {
        const x = width * left, bw = width * span, top = horizon - height * heightRatio;
        ctx.fillStyle = ["#56666a", "#616d6e", "#4f5c5e"][i % 3]; ctx.fillRect(x, top, bw, horizon - top);
        ctx.fillStyle = "rgba(220,211,183,.55)";
        for (let wy = top + 8; wy < horizon - 7; wy += 15) for (let wx = x + 7; wx < x + bw - 4; wx += 14) ctx.fillRect(wx, wy, 4, 6);
      });
      const ground = ctx.createLinearGradient(0,horizon,0,height); ground.addColorStop(0,"#727d77");ground.addColorStop(1,"#3b4848");
      ctx.fillStyle=ground;ctx.fillRect(0,horizon,width,height-horizon);
      const roadHalf = width * (view.id === "cam03" ? .16 : .12);
      ctx.fillStyle="#3d494a";ctx.beginPath();ctx.moveTo(vanishX-roadHalf*.3,horizon);ctx.lineTo(vanishX+roadHalf*.3,horizon);ctx.lineTo(width,height);ctx.lineTo(0,height);ctx.closePath();ctx.fill();
      ctx.strokeStyle="rgba(220,216,198,.34)";ctx.lineWidth=1;
      line([{x:vanishX-roadHalf*.3,y:horizon},{x:0,y:height}]);line([{x:vanishX+roadHalf*.3,y:horizon},{x:width,y:height}]);
      for(let mark=0;mark<5;mark++){const p=(mark+1)/6,y=horizon+(height-horizon)*p,dash=2+p*7;ctx.fillStyle="rgba(225,219,196,.7)";ctx.fillRect(vanishX-dash/2,y,dash,1+p*2);}
      if(controls.heatmap){targetsRef.current.forEach(t=>{const x=t.x*width,y=t.y*height,r=t.kind==="VEHICLE"?55:36,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"rgba(221,145,78,.31)");g.addColorStop(.55,"rgba(224,180,102,.14)");g.addColorStop(1,"rgba(224,180,102,0)");ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);});}

      targetsRef.current.forEach((target, index) => {
        const perspective=.56+target.y*.62, x=target.x*width, y=target.y*height;
        const objectWidth=(target.kind==="VEHICLE"?target.id==="V-104"?54:44:14)*perspective*view.width;
        const objectHeight=target.kind==="VEHICLE"?objectWidth*.48:objectWidth*1.52;
        if(controls.paths&&target.path.length>2){ctx.beginPath();target.path.forEach((pt,i)=>i?ctx.lineTo(pt.x*width,pt.y*height):ctx.moveTo(pt.x*width,pt.y*height));ctx.strokeStyle=target.kind==="VEHICLE"?"rgba(83,211,202,.6)":"rgba(121,188,207,.5)";ctx.lineWidth=1.2;ctx.stroke();}
        if(target.kind==="VEHICLE") drawVehicle(x,y,objectWidth,objectHeight,target.direction<0);
        else drawPedestrian(x,y,objectWidth, time*.004+index);
        const bw=objectWidth*(target.kind==="VEHICLE"?1.5:1.55), bh=objectHeight*(target.kind==="VEHICLE"?1.58:1.3), bx=x-bw/2, by=y-objectHeight*.48;
        target.bounds={x:bx,y:by,width:bw,height:bh};
        if(controls.detections||controls.tracking){
          const selected=selectedRef.current===target.id, stroke=selected?"#ffe1a0":target.kind==="VEHICLE"?"#80e1d9":"#a0d4df";
          ctx.strokeStyle=stroke;ctx.lineWidth=selected?2:1.2;ctx.setLineDash(controls.mode==="tracking"&&controls.tracking?[5,3]:[]);ctx.strokeRect(bx,by,bw,bh);ctx.setLineDash([]);
          const c=Math.min(8,bw*.15);ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(bx,by+c);ctx.lineTo(bx,by);ctx.lineTo(bx+c,by);ctx.moveTo(bx+bw-c,by);ctx.lineTo(bx+bw,by);ctx.lineTo(bx+bw,by+c);ctx.moveTo(bx,by+bh-c);ctx.lineTo(bx,by+bh);ctx.lineTo(bx+c,by+bh);ctx.moveTo(bx+bw-c,by+bh);ctx.lineTo(bx+bw,by+bh);ctx.lineTo(bx+bw,by+bh-c);ctx.stroke();
          const label=`${target.kind} · ${controls.tracking?target.id:`${target.confidence.toFixed(1)}%`}`;ctx.font="8px ui-monospace,Menlo,monospace";const lw=ctx.measureText(label).width+8;ctx.fillStyle=selected?"rgba(88,70,43,.9)":"rgba(19,34,37,.82)";ctx.fillRect(bx,by-14,lw,13);ctx.fillStyle="#eff7f4";ctx.fillText(label,bx+4,by-4.5);
        }
      });
      if(controls.intensity>0){const sweep=(time*(.08+controls.intensity*.002))%(height+30)-15,g=ctx.createLinearGradient(0,sweep-8,0,sweep+8);g.addColorStop(0,"rgba(95,220,213,0)");g.addColorStop(.5,`rgba(94,213,204,${controls.intensity/100*.24})`);g.addColorStop(1,"rgba(95,220,213,0)");ctx.fillStyle=g;ctx.fillRect(0,0,width,height);ctx.strokeStyle=`rgba(183,239,226,${controls.intensity/100*.25})`;ctx.beginPath();ctx.moveTo(0,sweep);ctx.lineTo(width,sweep);ctx.stroke();}
      ctx.restore();
      ctx.fillStyle="rgba(20,33,36,.58)";ctx.fillRect(8,8,122,17);ctx.fillStyle="#e8f1ed";ctx.font="9px ui-monospace,Menlo,monospace";ctx.fillText(`${view.caption} · SIM FEED`,14,20);
      if(controls.paused){ctx.fillStyle="rgba(13,24,27,.42)";ctx.fillRect(0,0,width,height);ctx.fillStyle="#fff";ctx.font="600 12px ui-monospace,Menlo,monospace";ctx.fillText("FEED PAUSED",width/2-39,height/2);}
      if(pointer&&!coarsePointer.matches){ctx.strokeStyle="rgba(239,247,241,.7)";ctx.beginPath();ctx.arc(pointer.x,pointer.y,7,0,Math.PI*2);ctx.stroke();}
      if(!still&&visible&&!reducedMotion.matches&&!controls.paused)frame=window.requestAnimationFrame(next=>draw(next));
      else frame=0;
    };

    refreshRef.current=()=>{
      cancelAnimationFrame(frame);
      frame=0;
      if(!reducedMotion.matches&&visible&&!controlsRef.current.paused)frame=requestAnimationFrame(t=>draw(t));
      else draw(performance.now(),true);
    };

    const onPointerMove=(event:PointerEvent)=>{if(event.pointerType==="mouse"){const r=canvas.getBoundingClientRect();pointer={x:event.clientX-r.left,y:event.clientY-r.top};}};
    const onPointerDown=(event:PointerEvent)=>{
      const r=canvas.getBoundingClientRect();
      const rawX=(event.clientX-r.left)/r.width*width,rawY=(event.clientY-r.top)/r.height*height;
      const scale=controlsRef.current.zoom;
      const x=(rawX-width/2)/scale+width/2,y=(rawY-height/2)/scale+height/2;
      const target=targetsRef.current.find(t=>x>=t.bounds.x-8&&x<=t.bounds.x+t.bounds.width+8&&y>=t.bounds.y-8&&y<=t.bounds.y+t.bounds.height+8);
      if(target){selectedRef.current=target.id;canvas.dispatchEvent(new CustomEvent("vision-select",{detail:target}));}
    };
    const onVisibility=()=>{visible=!document.hidden;if(!visible){cancelAnimationFrame(frame);frame=0;}else if(!reducedMotion.matches&&!controlsRef.current.paused)frame=requestAnimationFrame(t=>draw(t));};
    const onMotion=()=>{cancelAnimationFrame(frame);frame=0;if(reducedMotion.matches)draw(0,true);else if(visible&&!controlsRef.current.paused)frame=requestAnimationFrame(t=>draw(t));};
    const observer=new ResizeObserver(resize);observer.observe(canvas);window.addEventListener("resize",resize,{passive:true});canvas.addEventListener("pointermove",onPointerMove,{passive:true});canvas.addEventListener("pointerdown",onPointerDown);document.addEventListener("visibilitychange",onVisibility);reducedMotion.addEventListener("change",onMotion);resize();if(!reducedMotion.matches&&visible&&!controlsRef.current.paused)frame=requestAnimationFrame(t=>draw(t));
    return()=>{cancelAnimationFrame(frame);refreshRef.current=null;observer.disconnect();window.removeEventListener("resize",resize);canvas.removeEventListener("pointermove",onPointerMove);canvas.removeEventListener("pointerdown",onPointerDown);document.removeEventListener("visibilitychange",onVisibility);reducedMotion.removeEventListener("change",onMotion);ctx.clearRect(0,0,width,height);};
  }, []);

  useEffect(() => {
    const canvas=canvasRef.current;if(!canvas)return;
    const select=(event:Event)=>{const target=(event as CustomEvent<Target>).detail;selectedRef.current=target.id;setSelectedId(target.id);addEvent(`Selected ${target.kind} · ${target.id}`);};
    canvas.addEventListener("vision-select",select);return()=>canvas.removeEventListener("vision-select",select);
  }, []);

  useEffect(() => {
    const timer=window.setInterval(()=>{setClock(timeLabel());const target=targetsRef.current.find(t=>t.id===selectedRef.current);if(target)setInspection({id:target.id,kind:target.kind,confidence:target.confidence,x:target.x,y:target.y,direction:target.direction});},250);
    addEvent("Street feed connected · simulation ready");addEvent("Tracking initialized · 4 objects");return()=>clearInterval(timer);
  }, []);
  useEffect(()=>{if(paused)addEvent("Live feed paused");},[paused]);
  useEffect(()=>{addEvent(`${CAMERAS.find(c=>c.id===camera)?.title} selected`);},[camera]);

  const changeCamera=(next:CameraId)=>setCamera(next);
  const count=targetsRef.current.length;
  const avg=(targetsRef.current.reduce((sum,t)=>sum+t.confidence,0)/count).toFixed(1);
  const vehicles=targetsRef.current.filter(t=>t.kind==="VEHICLE").length;
  const pedestrians=count-vehicles;

  return (
    <aside className="mx-auto w-full max-w-xl md:mx-0" aria-label="Simulated AI vision command center">
      <header className={`mb-2 flex items-end justify-between gap-3 ${darkTheme ? "vision-header-dark" : "vision-header-light"}`}><div><p className="mb-1 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.16em]"><Activity size={12}/> Vision Systems / Live Monitor</p><h2 className="text-base font-semibold tracking-tight sm:text-lg">AI Vision Command Center</h2></div><span className="flex shrink-0 items-center gap-1.5 font-mono text-[9px]"><i className={`h-1.5 w-1.5 rounded-full ${paused?"bg-amber-500":"bg-emerald-600"}`}/>SIMULATED</span></header>
      <div className={`vision-console ${darkTheme ? "vision-dark" : "vision-light"}`} data-theme={darkTheme ? "dark" : "light"}>
        <div className="vision-toolbar"><div className="camera-tabs" role="group" aria-label="Camera view">{CAMERAS.map(c=><button key={c.id} type="button" className={`camera-tab ${camera===c.id?"active":""}`} aria-pressed={camera===c.id} onClick={()=>changeCamera(c.id)}><span>{c.title}</span><small>{c.caption}</small></button>)}</div><button type="button" className="feed-button" aria-pressed={!paused} onClick={()=>setPaused(!paused)}>{paused?<Play size={13}/>:<Pause size={13}/>} {paused?"Resume":"Pause"}</button></div>
        <div className="vision-workspace"><div className="scene-wrap"><canvas ref={canvasRef} className="vision-scene" aria-label="Simulated moving street camera feed. Select a detected object to inspect it."/></div>
          <section className="vision-inspector" aria-label="Selected object inspection"><div className="panel-heading"><span><LocateFixed size={13}/> OBJECT INSPECTION</span><span>{inspection?"SELECTED":"IDLE"}</span></div>{inspection?<dl className="inspection-grid"><div><dt>CLASS</dt><dd>{inspection.kind}</dd></div><div><dt>TRACK ID</dt><dd>{inspection.id}</dd></div><div><dt>CONFIDENCE</dt><dd>{inspection.confidence.toFixed(1)}%</dd></div><div><dt>STATUS</dt><dd>{tracking?"TRACKING":"DETECTED"}</dd></div><div><dt>POSITION</dt><dd>{(inspection.x*100).toFixed(0)}%, {(inspection.y*100).toFixed(0)}%</dd></div><div><dt>DIRECTION</dt><dd>{inspection.direction>0?"EASTBOUND":"WESTBOUND"}</dd></div></dl>:<p className="inspector-empty">Select a tracked target in the camera feed.</p>}</section>
        </div>
        <div className="analytics-strip"><div><small>DETECTED</small><strong>{detections?count:0}</strong></div><div><small>TRACKING</small><strong>{tracking?count:0}</strong></div><div><small>AVG. CONF.</small><strong>{avg}%</strong></div><div><small>PIPELINE</small><strong className="pipeline-ready">{paused?"PAUSED":"READY"}</strong></div></div>
        <div className="distribution-line"><span>CLASS DISTRIBUTION</span><span>{vehicles} VEHICLES <i/> {pedestrians} PEDESTRIANS</span></div>
        <div className="vision-controls"><div className="control-group"><label htmlFor="vision-zoom"><ZoomIn size={12}/> ZOOM <span>{zoom.toFixed(1)}×</span></label><input id="vision-zoom" aria-label="Camera zoom" type="range" min="1" max="1.7" step="0.1" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></div><div className="control-group"><label htmlFor="vision-intensity"><ScanLine size={12}/> SCAN INTENSITY <span>{intensity}%</span></label><input id="vision-intensity" aria-label="Scan intensity" type="range" min="0" max="100" value={intensity} onChange={e=>setIntensity(Number(e.target.value))}/></div></div>
        <div className="toggle-row"><div className="mode-switch" role="group" aria-label="Detection or tracking mode"><button type="button" className={mode==="detection"?"active":""} aria-pressed={mode==="detection"} onClick={()=>setMode("detection")}>Detection</button><button type="button" className={mode==="tracking"?"active":""} aria-pressed={mode==="tracking"} onClick={()=>setMode("tracking")}>Tracking</button></div><button type="button" className={`overlay-toggle ${detections?"on":""}`} aria-pressed={detections} onClick={()=>setDetections(!detections)}><Crosshair size={12}/>DETECT</button><button type="button" className={`overlay-toggle ${tracking?"on":""}`} aria-pressed={tracking} onClick={()=>setTracking(!tracking)}><Waypoints size={12}/>TRACK</button><button type="button" className={`overlay-toggle ${paths?"on":""}`} aria-pressed={paths} onClick={()=>setPaths(!paths)}><LocateFixed size={12}/>PATHS</button><button type="button" className={`overlay-toggle ${heatmap?"on":""}`} aria-pressed={heatmap} onClick={()=>setHeatmap(!heatmap)}><Flame size={12}/>HEAT</button></div>
        <div className="event-stream"><div className="panel-heading"><span><Activity size={12}/> EVENT STREAM</span><span>{clock}</span></div><div className="event-list" aria-live="polite">{events.map(event=><div key={event.id} className="event-item"><time>{event.time}</time><span>{event.text}</span></div>)}</div></div>
        <footer className="console-footer"><span><Camera size={11}/> {camera.toUpperCase()} · {CAMERAS.find(c=>c.id===camera)?.caption}</span><span>SIMULATED · NO MODEL CONNECTED</span></footer>
      </div>
      <style jsx>{`
        .vision-console{overflow:hidden;border:1px solid rgba(30,50,59,.15);border-radius:7px;background:rgba(250,252,252,.85);box-shadow:0 16px 46px rgba(27,48,57,.09);color:#23343a;backdrop-filter:blur(18px)}
        .vision-dark{border-color:rgba(122,161,173,.19);background:rgba(9,18,28,.84);box-shadow:0 18px 48px rgba(0,0,0,.24);color:#d8e2e4}
        .vision-header-light{color:#647378}.vision-header-light h2{color:#172b32}.vision-header-dark{color:#91a7ad}.vision-header-dark h2{color:#e2ecec}.vision-header-dark>span{color:#94a9ae}
        .vision-dark .vision-toolbar,.vision-dark .analytics-strip,.vision-dark .distribution-line,.vision-dark .vision-controls,.vision-dark .event-stream,.vision-dark .console-footer{border-color:rgba(165,195,201,.12)}
        .vision-dark .camera-tab{color:#8e9da2}.vision-dark .camera-tab.active{border-color:rgba(110,207,207,.2);background:rgba(71,170,174,.13);color:#c3e3e1}.vision-dark .feed-button{border-color:rgba(157,192,201,.2);color:#c7d7da}.vision-dark .feed-button:hover{background:rgba(96,177,185,.1)}
        .vision-dark .vision-inspector{border-color:rgba(165,195,201,.13);background:rgba(11,25,35,.76)}.vision-dark .panel-heading{color:#8fa4a8}.vision-dark .inspection-grid dt{color:#748b91}.vision-dark .inspection-grid dd{color:#d4e5e4}.vision-dark .inspector-empty{color:#83979c}
        .vision-dark .analytics-strip>div{border-color:rgba(165,195,201,.12)}.vision-dark .analytics-strip small{color:#819499}.vision-dark .analytics-strip strong{color:#d2e0e1}.vision-dark .pipeline-ready{color:#79b99f!important}.vision-dark .distribution-line{color:#879a9e}.vision-dark .distribution-line i{background:#62aaa4}
        .vision-dark .control-group label{color:#9aaeb0}.vision-dark .control-group label span{color:#dae6e4}.vision-dark .control-group input{accent-color:#69b8b6}.vision-dark .mode-switch{border-color:rgba(165,195,201,.18)}.vision-dark .mode-switch button{color:#9aabad}.vision-dark .mode-switch button.active{background:rgba(71,170,174,.18);color:#c5e5e2}.vision-dark .overlay-toggle{border-color:rgba(165,195,201,.17);color:#8da0a4}.vision-dark .overlay-toggle.on{border-color:rgba(92,185,184,.24);background:rgba(81,153,154,.13);color:#a7d6d2}
        .vision-dark .event-item{color:#b0c1c2}.vision-dark .event-item time{color:#82969a}.vision-dark .console-footer{color:#84989c}
        .vision-toolbar{display:flex;align-items:stretch;justify-content:space-between;gap:7px;border-bottom:1px solid rgba(39,62,70,.11);padding:7px}.camera-tabs{display:grid;min-width:0;flex:1;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px}
        .camera-tab{min-width:0;border:1px solid transparent;border-radius:4px;padding:5px 4px;text-align:left;color:#65757a;transition:background 150ms,border-color 150ms,color 150ms}.camera-tab span,.camera-tab small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.camera-tab span{font:600 9px ui-monospace,Menlo,monospace}.camera-tab small{margin-top:2px;font-size:7px;letter-spacing:.04em}.camera-tab.active{border-color:rgba(55,117,131,.2);background:rgba(61,131,145,.1);color:#254852}
        .feed-button{display:inline-flex;min-width:63px;align-items:center;justify-content:center;gap:5px;border:1px solid rgba(42,65,73,.17);border-radius:4px;padding:0 8px;color:#344a51;font-size:9px}.vision-workspace{display:grid;gap:7px;padding:7px}.scene-wrap{overflow:hidden;border:1px solid rgba(22,40,44,.22);border-radius:4px;background:#455354}.vision-scene{display:block;width:100%;aspect-ratio:1.72/1;cursor:crosshair;touch-action:manipulation}
        .vision-inspector{min-height:60px;border:1px solid rgba(39,62,70,.11);border-radius:4px;background:rgba(255,255,255,.52);padding:6px 8px}.panel-heading{display:flex;justify-content:space-between;color:#627378;font:600 8px ui-monospace,Menlo,monospace;letter-spacing:.04em}.panel-heading span:first-child{display:inline-flex;align-items:center;gap:5px}.inspection-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px 8px;margin-top:6px}.inspection-grid dt{color:#849196;font:7px ui-monospace,Menlo,monospace}.inspection-grid dd{overflow:hidden;margin-top:2px;color:#283f47;font:600 8px ui-monospace,Menlo,monospace;text-overflow:ellipsis;white-space:nowrap}.inspector-empty{margin-top:8px;color:#839095;font-size:9px}
        .analytics-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-block:1px solid rgba(39,62,70,.11)}.analytics-strip>div{min-width:0;border-right:1px solid rgba(39,62,70,.1);padding:7px 8px}.analytics-strip>div:last-child{border:0}.analytics-strip small,.analytics-strip strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.analytics-strip small{color:#829095;font:7px ui-monospace,Menlo,monospace}.analytics-strip strong{margin-top:3px;color:#34494e;font:600 11px ui-monospace,Menlo,monospace}.pipeline-ready{color:#47816d!important;font-size:9px!important}
        .distribution-line{display:flex;justify-content:space-between;gap:8px;padding:6px 8px;color:#738287;font:7px ui-monospace,Menlo,monospace}.distribution-line span:last-child{display:inline-flex;align-items:center;gap:5px}.distribution-line i{width:3px;height:3px;border-radius:50%;background:#62aaa4}.vision-controls{display:grid;grid-template-columns:1fr 1fr;gap:8px;border-top:1px solid rgba(39,62,70,.1);padding:7px 8px}.control-group label{display:flex;align-items:center;gap:4px;color:#67777c;font:7px ui-monospace,Menlo,monospace}.control-group label span{margin-left:auto;color:#324a51}.control-group input{display:block;width:100%;height:12px;margin:4px 0 0;accent-color:#55959b}
        .toggle-row{display:flex;flex-wrap:wrap;align-items:center;gap:4px;border-top:1px solid rgba(39,62,70,.1);padding:6px 8px}.mode-switch{display:flex;gap:2px;margin-right:auto;border:1px solid rgba(39,62,70,.13);border-radius:4px;padding:2px}.mode-switch button{border-radius:2px;padding:4px 6px;color:#66777c;font-size:8px}.mode-switch button.active{background:rgba(61,131,145,.12);color:#294d56}.overlay-toggle{display:inline-flex;align-items:center;gap:3px;border:1px solid rgba(39,62,70,.12);border-radius:3px;padding:4px 5px;color:#78878b;font:7px ui-monospace,Menlo,monospace}.overlay-toggle.on{border-color:rgba(62,133,141,.19);background:rgba(81,153,154,.075);color:#346d70}
        .event-stream{border-top:1px solid rgba(39,62,70,.1);padding:6px 8px 4px}.event-list{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;margin-top:5px}.event-item{display:flex;min-width:0;gap:5px;color:#64757a;font-size:7px}.event-item time{flex:0 0 auto;color:#95a0a2;font:7px ui-monospace,Menlo,monospace}.event-item span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.console-footer{display:flex;justify-content:space-between;gap:8px;border-top:1px solid rgba(39,62,70,.1);padding:6px 8px;color:#829094;font:7px ui-monospace,Menlo,monospace}.console-footer span:first-child{display:inline-flex;align-items:center;gap:4px}
        @media(max-width:767px){.vision-scene{aspect-ratio:1.78/1}.event-list{grid-template-columns:1fr}.console-footer{font-size:6px}}@media(prefers-reduced-motion:reduce){.camera-tab{transition:none}}
      `}</style>
    </aside>
  );
}