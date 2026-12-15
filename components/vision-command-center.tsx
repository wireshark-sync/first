"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, Camera, Crosshair, Pause, Play, SlidersHorizontal } from "lucide-react";
import styles from "./vision-command-center.module.css";

type Target = { id: string; kind: string; confidence: number; x: number; y: number; velocity: number; speed: number; width: number; height: number; color: string; plate?: string; plateConfidence?: number };
const TARGETS: Target[] = [
  { id: "C-104", kind: "CAR", confidence: 98.6, x: 105, y: 344, velocity: 13, speed: 18, width: 106, height: 44, color: "#8cbbcc", plate: "DL 8C AB 4176", plateConfidence: 97.9 },
  { id: "T-208", kind: "TRUCK", confidence: 96.4, x: 407, y: 292, velocity: 9, speed: 12, width: 116, height: 62, color: "#b3b8ad", plate: "MH 12 KT 2084", plateConfidence: 96.8 },
  { id: "P-301", kind: "PERSON", confidence: 97.2, x: 142, y: 247, velocity: 3, speed: 4.2, width: 24, height: 44, color: "#bac7ca" },
  { id: "P-302", kind: "PERSON", confidence: 98.1, x: 315, y: 249, velocity: -2.5, speed: 3.5, width: 24, height: 44, color: "#8db4b7" },
  { id: "P-303", kind: "PERSON", confidence: 97.5, x: 472, y: 243, velocity: 2.8, speed: 3.9, width: 24, height: 44, color: "#b0a5bb" },
];
const CAMERAS = ["Urban Street", "Crossing", "City Center"];
const stamp = (seconds: number) => `00:${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.floor(seconds) % 60).padStart(2, "0")}`;
const positionAt = (target: Target, time: number, mobile = false) => {
  const loop = mobile ? 620 : 810;
  return ((target.x + target.velocity * time + 85) % loop + loop) % loop - 85;
};

function Vehicle({ truck, color }: { truck: boolean; color: string }) {
  const wheels = truck ? [-36, 40] : [-32, 33];
  return <>
    <ellipse cy="-1" rx={truck ? 60 : 54} ry="4" fill="#06121d" opacity=".5" />
    {truck ? <>
      <rect x="-56" y="-60" width="72" height="46" rx="3" fill={color} />
      <path d="M18 -46 H38 L55 -27 V-12 H18Z" fill="var(--scene-truck-cab, #6f979f)" />
      <path d="M23 -41 H36 L47 -28 H23Z" fill="var(--scene-truck-glass, #233f50)" />
      <path d="M-53 -55 H12 M-53 -50 H12" stroke="#dce2d7" opacity=".4" />
      <path className={styles.dayAccent} d="M-51 -24 H10" stroke="#be9056" strokeWidth="3" />
      <rect x="-55" y="-19" width="112" height="9" rx="2" fill="#536674" />
      <rect x="44" y="-22" width="13" height="5" rx="1" fill="#e9e4c5" stroke="#657c83" strokeWidth=".7" />
      <rect x="49" y="-24" width="7" height="5" rx="1" fill="var(--scene-truck-light, #ecdcb4)" />
    </> : <>
      <path d="M-52 -21 L-43 -25 L-25 -42 H12 L31 -26 L48 -22 Q54 -20 53 -13 L48 -9 H-49 Q-55 -12 -52 -21Z" fill={color} stroke="#b5d6df" strokeWidth=".7" />
      <path d="M-22 -38 H-5 V-26 H-34Z M0 -38 H10 L25 -26 H0Z" fill="#223f52" />
      <path d="M-3 -24 V-12 M-44 -19 H43" stroke="#5d879c" strokeWidth="1" />
      <path d="M1 -22 H8" stroke="#d5e7e8" strokeWidth="2" />
      <rect x="34" y="-16" width="15" height="5" rx="1" fill="#e9e4c5" stroke="#657c83" strokeWidth=".7" />
      <rect x="46" y="-21" width="7" height="4" rx="1" fill="var(--scene-car-light, #f5e4b5)" />
      <rect x="-52" y="-21" width="4" height="4" rx="1" fill="var(--scene-tail-light, #b77e7a)" />
    </>}
    {wheels.map(x => <g key={x} transform={`translate(${x} -10)`} data-wheel-center={`${x},-10`}>
      <path d="M-12 0 A12 12 0 0 1 12 0" fill="#152536" />
      <circle r="10" fill="#0a1420" stroke="#485765" strokeWidth="1" />
      <g data-wheel="true"><circle r="5.5" fill="#8d9da8" /><path d="M-5 0 H5 M0 -5 V5" stroke="#344654" strokeWidth="2" /><circle r="1.8" fill="#d0d9dc" /></g>
    </g>)}
  </>;
}

function Person({ color }: { color: string }) {
  return <>
    <ellipse cy="1" rx="12" ry="2.5" fill="#102332" opacity=".4" />
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path data-leg="back" d="M0 -19 L-3 -10 L-5 -1 L-1 -1" stroke="#516779" strokeWidth="4" />
      <path data-arm="back" d="M0 -32 L5 -23 L8 -19" stroke="#879aa7" strokeWidth="3" />
      <path d="M0 -33 L0 -19" stroke={color} strokeWidth="8" />
      <path data-leg="front" d="M0 -19 L3 -10 L5 -1 L9 -1" stroke="#273e54" strokeWidth="4" />
      <path data-arm="front" d="M0 -32 L-4 -24 L-7 -20" stroke={color} strokeWidth="3.5" />
      <path d="M0 -35 V-39" stroke="#d1b6a0" strokeWidth="4" />
    </g>
    <circle cy="-41" r="5" fill="#d1b6a0" /><path d="M-5 -42 Q-5 -49 1 -47 Q6 -46 5 -42" fill="#273648" />
  </>;
}

function City({ camera }: { camera: number }) {
  return <g aria-hidden="true">
    <defs>
      <linearGradient id="vision-sky" x2="0" y2="1"><stop stopColor="var(--scene-sky-top, #122a40)" /><stop offset="1" stopColor="var(--scene-sky-bottom, #496375)" /></linearGradient>
      <linearGradient id="vision-road" x2="0" y2="1"><stop stopColor="var(--scene-road-top, #253b4b)" /><stop offset="1" stopColor="var(--scene-road-bottom, #172b3c)" /></linearGradient>
      <pattern id="vision-windows" width="19" height="24" patternUnits="userSpaceOnUse"><rect x="7" y="7" width="7" height="10" rx="1" fill="var(--scene-window, #96b4bb)" opacity=".38" /><path d="M10.5 7 V17" stroke="var(--scene-window-frame, #243d50)" strokeWidth="1" /></pattern>
      <pattern id="vision-paving" width="32" height="12" patternUnits="userSpaceOnUse"><path d="M0 0 H32 M0 0 V12" stroke="var(--scene-paving, #90a4ad)" strokeOpacity=".13" /></pattern>
      <linearGradient id="vision-heat" x2="0" y2="1"><stop stopColor="var(--heat-cool, #55bcbc)" stopOpacity="0" /><stop offset=".3" stopColor="var(--heat-yellow, #58bcb6)" stopOpacity=".25" /><stop offset=".5" stopColor="var(--heat-hot, #e1b56e)" stopOpacity=".6" /><stop offset=".7" stopColor="var(--heat-yellow, #58bcb6)" stopOpacity=".25" /><stop offset="1" stopColor="var(--heat-cool, #55bcbc)" stopOpacity="0" /></linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#vision-sky)" />
    <g className={styles.sun}><circle cx="486" cy="38" r="24" fill="#fff0c7" /><path d="M0 210 L640 112 V220 H0Z" fill="#fff1c6" opacity=".08" /></g>
    {[20, 105, 210, 315, 425, 540, 610].map((x, i) => <rect key={x} x={x} y={65 + i % 3 * 15} width="62" height="150" fill="var(--scene-distant, #304a5b)" opacity=".65" />)}
    {(camera === 2 ? [[12, 98, 115], [143, 68, 104], [398, 78, 110], [525, 112, 100]] : camera === 1 ? [[8, 94, 118], [140, 58, 104], [265, 103, 140], [437, 70, 183]] : [[8, 66, 118], [139, 106, 105], [260, 48, 145], [420, 89, 94], [530, 57, 102]]).map(([x, top, w], i) => <g key={x}>
      <rect x={x + w} y={top + 8} width="12" height={220 - top - 8} fill="var(--scene-building-side, #23394b)" />
      <rect x={x} y={top} width={w} height={220 - top} fill={["var(--scene-facade-one, #395365)", "var(--scene-facade-two, #435b69)", "var(--scene-facade-three, #344e61)"][i % 3]} stroke="var(--scene-building-edge, #6d8592)" strokeOpacity=".25" />
      <rect x={x + 5} y={top + 6} width={w - 10} height={184 - top} fill="url(#vision-windows)" />
      <path d={`M${x - 2} ${top} h${w + 4} M${x} 189 h${w}`} stroke="var(--scene-cornice, #82969f)" strokeOpacity=".6" strokeWidth="3" />
      <rect x={x + 12} y="197" width={w - 24} height="22" fill="var(--scene-storefront, #172f40)" />
      <path d={`M${x + w / 2} 197 V219`} stroke="var(--scene-storefront-frame, #6b8797)" />
    </g>)}
    {camera === 2 && <g><rect x="266" y="190" width="115" height="30" fill="var(--scene-plaza, #3c5b65)" /><ellipse cx="324" cy="208" rx="46" ry="9" fill="var(--scene-fountain-edge, #688c96)" /><ellipse cx="324" cy="205" rx="39" ry="6" fill="var(--scene-water, #3b7383)" /><path d="M324 205 V171 M313 183 Q324 157 335 183" stroke="var(--scene-water-highlight, #8fbac3)" fill="none" strokeWidth="3" /></g>}
    <rect y="220" width="640" height="37" fill="var(--scene-sidewalk, #617381)" />
    <rect y="221" width="640" height="35" fill="url(#vision-paving)" />
    <path d="M0 257 H640" stroke="var(--scene-curb, #9babb1)" strokeWidth="3" />
    <rect y="260" width="640" height="100" fill="url(#vision-road)" />
    <path className={styles.laneMarks} d="M0 278 H640 M0 337 H640" stroke="var(--scene-road-mark, #a7bac0)" strokeOpacity=".3" strokeWidth="2" strokeDasharray="26 23" />
    <rect y="300" width="640" height="9" fill="var(--scene-divider, #627975)" /><path d="M0 300 H640 M0 309 H640" stroke="var(--scene-divider-edge, #adc0b2)" strokeOpacity=".6" />
    {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${i * 44} 305 h18`} stroke="var(--scene-divider-mark, #9aab9b)" strokeWidth="3" />)}
    {camera === 1 && <g fill="var(--scene-crosswalk, #c2cbd0)" opacity=".65">{Array.from({ length: 7 }, (_, i) => <rect key={i} x="282" y={262 + i * 14} width="64" height="6" />)}</g>}
    {[74, 253, 567].map((x, i) => <g key={x} transform={`translate(${x} 227)`}>
      <ellipse cy="4" rx="22" ry="4" fill="var(--scene-tree-shadow, #293e4c)" opacity=".5" /><path d="M0 0 V-42 M0 -21 L-11 -35" stroke="var(--scene-trunk, #6c7c7b)" strokeWidth="5" />
      <ellipse cx="-9" cy="-48" rx="18" ry="24" fill="var(--scene-foliage-shadow, #2a5758)" /><ellipse cx="9" cy="-51" rx="19" ry="27" fill={i === 1 ? "var(--scene-foliage-alt, #416b65)" : "var(--scene-foliage-mid, #355f5c)"} /><ellipse cx="1" cy="-65" rx="17" ry="19" fill="var(--scene-foliage-top, #46716b)" />
    </g>)}
    {[30, 381, 612].map(x => <g key={x}><path d={`M${x} 236 V151 Q${x} 143 ${x + 8} 143 H${x + 23}`} fill="none" stroke="var(--scene-lamp-post, #9cadb3)" strokeWidth="2.5" /><rect x={x + 13} y="142" width="17" height="3" rx="1" fill="var(--scene-lamp, #d9d9ba)" /><path d={`M${x + 14} 146 l-12 47 h40 l-12 -47`} fill="var(--scene-lamp-light, #dcd9ae)" opacity=".035" /></g>)}
  </g>;
}

export function VisionCommandCenter({ darkTheme = true }: { darkTheme?: boolean }) {
  const [camera, setCamera] = useState(0);
  const [paused, setPaused] = useState(false);
  const [detection, setDetection] = useState(true);
  const [tracking, setTracking] = useState(true);
  const [lpr, setLpr] = useState(true);
  const [boxes, setBoxes] = useState(true);
  const [paths, setPaths] = useState(false);
  const [heatmap, setHeatmap] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [intensity, setIntensity] = useState(25);
  const [selected, setSelected] = useState<string | null>(null);
  const [advanced, setAdvanced] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [telemetry, setTelemetry] = useState({ time: 0, positions: TARGETS.map(t => t.x) });
  const [events, setEvents] = useState([{ time: "00:00:00", text: "[DETECT] Scene initialized" }]);
  const root = useRef<HTMLElement>(null);
  const scene = useRef<SVGSVGElement>(null);
  const elapsed = useRef(0);
  const clock = useRef({ paused, detection, tracking, mobile, lpr });
  useEffect(() => { clock.current = { paused, detection, tracking, mobile, lpr }; }, [paused, detection, tracking, mobile, lpr]);

  useEffect(() => {
    const media = matchMedia("(max-width: 600px)");
    const sync = () => setMobile(media.matches);
    sync(); media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const svg = scene.current;
    if (!svg || !root.current) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const groups = TARGETS.map(target => svg.querySelector<SVGGElement>(`[data-target="${target.id}"]`)!);
    const parts = groups.map(group => ({
      wheels: Array.from(group.querySelectorAll<SVGGElement>("[data-wheel]")),
      legs: Array.from(group.querySelectorAll<SVGPathElement>("[data-leg]")),
      arms: Array.from(group.querySelectorAll<SVGPathElement>("[data-arm]")),
      trail: group.querySelector<SVGPathElement>("[data-trail]"),
    }));
    const scan = svg.querySelector<SVGLineElement>("[data-scan]");
    let frame = 0, previous = 0, lastTelemetry = 0, lastEvent = 0, eventIndex = 0, inView = true;
    const render = () => {
      const time = elapsed.current;
      groups.forEach((group, i) => {
        const target = TARGETS[i];
        group.setAttribute("transform", `translate(${positionAt(target, time, clock.current.mobile).toFixed(3)} ${target.y})`);
        parts[i].wheels.forEach(wheel => wheel.setAttribute("transform", `rotate(${time * target.velocity / 10 * 180 / Math.PI})`));
        const stride = Math.sin(time * 2.8 + i) * 4;
        parts[i].legs.forEach((leg, j) => {
          const offset = j ? stride : -stride;
          leg.setAttribute("d", `M0 -19 L${offset * .4} -10 L${offset} -1 l4 0`);
        });
        parts[i].arms.forEach((arm, j) => {
          const offset = j ? -stride : stride;
          arm.setAttribute("d", `M0 -32 L${offset * .6} -25 L${offset * 1.1} -19`);
        });
        parts[i].trail?.setAttribute("d", `M${-Math.sign(target.velocity) * Math.min(62, time * Math.abs(target.velocity))} -2 H0`);
      });
      scan?.setAttribute("y1", String(35 + (time * 17) % 325));
      scan?.setAttribute("y2", String(35 + (time * 17) % 325));
    };
    const tick = (now: number) => {
      const dt = previous ? Math.min((now - previous) / 1000, .05) : 0;
      previous = now;
      if (!clock.current.paused && !motion.matches) {
        elapsed.current += dt;
        render();
        if (elapsed.current - lastTelemetry > .5) {
          lastTelemetry = elapsed.current;
          setTelemetry({ time: elapsed.current, positions: TARGETS.map(t => positionAt(t, elapsed.current, clock.current.mobile)) });
        }
        if (elapsed.current - lastEvent > 3.5) {
          lastEvent = elapsed.current;
          const active = clock.current.mobile ? [TARGETS[0], TARGETS[2], TARGETS[3]] : TARGETS;
          const target = active[eventIndex++ % active.length];
          const text = !clock.current.detection ? "[SYSTEM] Detection disabled" : clock.current.lpr && target.plate && eventIndex % 3 === 1 ? `[PLATE] ${target.id} plate localized` : clock.current.lpr && target.plate && eventIndex % 3 === 2 ? `[OCR] ${target.plate} recognized` : clock.current.tracking ? `[TRACK] ${target.id} updated` : `[DETECT] ${target.kind} · ${target.confidence}%`;
          setEvents(current => [{ time: stamp(elapsed.current), text }, ...current].slice(0, 2));
        }
      }
      if (!document.hidden && inView && !motion.matches && !clock.current.paused) frame = requestAnimationFrame(tick);
      else frame = 0;
    };
    const start = () => {
      cancelAnimationFrame(frame); previous = 0; frame = 0;
      if (!document.hidden && inView && !motion.matches && !clock.current.paused) frame = requestAnimationFrame(tick);
    };
    const onMotion = () => { setReduced(motion.matches); start(); };
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; start(); });
    observer.observe(root.current);
    const onControl = () => start();
    svg.addEventListener("vision-clock", onControl);
    document.addEventListener("visibilitychange", start);
    motion.addEventListener("change", onMotion);
    setReduced(motion.matches); render(); start();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); svg.removeEventListener("vision-clock", onControl); document.removeEventListener("visibilitychange", start); motion.removeEventListener("change", onMotion); };
  }, []);

  useEffect(() => {
    clock.current = { paused, detection, tracking, mobile, lpr };
  }, [paused, detection, tracking, mobile, lpr]);

  useEffect(() => { scene.current?.dispatchEvent(new Event("vision-clock")); }, [paused]);
  useEffect(() => { if (mobile && (selected === "T-208" || selected === "P-303")) setSelected(null); }, [mobile, selected]);

  const visibleTargets = mobile ? TARGETS.filter((_, i) => i !== 1 && i !== 4) : TARGETS;
  const current = TARGETS.find(t => t.id === selected);
  const count = detection ? visibleTargets.length : 0;
  const confidence = (visibleTargets.reduce((sum, t) => sum + t.confidence, 0) / visibleTargets.length).toFixed(1);
  const status = !detection ? "Detection off" : !tracking ? "Untracked" : paused ? "Paused" : reduced ? "Static preview" : "Tracking";
  const toggles = [
    { name: "Detection", value: detection, set: setDetection, hint: "Enable simulated detections and confidence analytics" },
    { name: "Tracking", value: tracking, set: setTracking, hint: "Associate detections with persistent IDs and movement paths" },
    { name: "LPR / Plate OCR", value: lpr, set: setLpr, hint: "Localize vehicle plates and show simulated OCR recognition" },
    { name: "Bounding Boxes", value: boxes, set: setBoxes, hint: "Show or hide detection outlines" },
    { name: "Paths", value: paths, set: setPaths, hint: "Show recent movement trails while detection and tracking are enabled" },
    { name: "Heatmap", value: heatmap, set: setHeatmap, hint: "Show simulated activity density along traffic lanes and the sidewalk" },
  ];

  return <aside ref={root} className={styles.center} data-theme={darkTheme ? "dark" : "light"} aria-label="Simulated AI vision command center">
    <header className={styles.heading}><div><p><Activity size={13} /> INTERACTIVE VISION LAB</p><h2>AI Vision Command Center</h2></div><span className={styles.badge}>SIMULATED</span></header>
    <div className={styles.console}>
      <div className={styles.toolbar}>
        <div className={styles.cameras} role="group" aria-label="Camera view">{CAMERAS.map((name, i) => <button type="button" key={name} aria-pressed={camera === i} onClick={() => setCamera(i)}><span>CAM 0{i + 1}</span><small>{name}</small></button>)}</div>
        <button type="button" className={styles.pause} onClick={() => setPaused(!paused)} aria-label={paused ? "Resume simulation" : "Pause simulation"}>{paused ? <Play size={15} /> : <Pause size={15} />}<span>{paused ? "Resume" : "Pause"}</span></button>
      </div>
      <div className={styles.viewport}>
        <div className={styles.feedLabel}><Camera size={12} /> CAM 0{camera + 1} / {CAMERAS[camera]}<span>{paused ? "PAUSED" : reduced ? "STATIC" : "SIM FEED"}</span></div>
        <svg ref={scene} viewBox={mobile ? "0 0 450 360" : "0 0 640 360"} className={styles.scene} aria-label="Interactive simulated city. Select a car, delivery truck, or pedestrian to inspect." role="group">
          <g transform={`translate(${mobile ? 225 : 320} 210) scale(${zoom}) translate(-${mobile ? 225 : 320} -210)`}>
            <City camera={camera} />
            <g className={styles.heatmap} opacity={heatmap ? 1 : 0} aria-hidden="true" data-heatmap={heatmap}>
              <rect x="0" y="260" width="640" height="36" fill="url(#vision-heat)" className={styles.desktopTarget} />
              <rect x="0" y="316" width="640" height="36" fill="url(#vision-heat)" />
              {[90, 190, 290, 390, 490].map((x, i) => <rect key={x} x={x} y="226" width={camera === 1 && i === 2 ? 95 : 70} height="30" rx="14" fill="url(#vision-heat)" opacity={i === 2 ? 1 : .55} />)}
              {camera === 1 && <rect x="282" y="255" width="64" height="100" fill="#caa565" opacity=".18" />}
            </g>
            {[2, 3, 4, 1, 0].map(i => { const target = TARGETS[i]; return <g key={target.id} data-target={target.id} transform={`translate(${target.x} ${target.y})`} className={`${styles.target} ${i === 1 || i === 4 ? styles.desktopTarget : ""}`} role="button" tabIndex={0} aria-label={`Inspect ${target.kind.toLowerCase()} ${target.id}`} aria-pressed={selected === target.id} onClick={() => setSelected(target.id)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(target.id); } }}>
              <title>{`${target.kind} · ${target.id} — click to inspect`}</title>
              <path data-trail="true" d="M0 -2 H0" stroke="#81c9cb" strokeWidth="2" strokeDasharray="3 4" opacity={paths && tracking && detection ? .65 : 0} pointerEvents="none" />
              {i < 2 ? <Vehicle truck={i === 1} color={darkTheme ? target.color : ["#477f9f", "#e5e5dc", "#c48255", "#408e91", "#6486ad"][i]} /> : <Person color={darkTheme ? target.color : ["#477f9f", "#e5e5dc", "#c48255", "#408e91", "#6486ad"][i]} />}
              <rect className={styles.hitArea} x={i < 2 ? -target.width / 2 - 8 : -32} y={-target.height - 8} width={i < 2 ? target.width + 16 : 64} height={target.height + 13} rx="3" fill="transparent" />
              <g className={styles.detection} visibility={detection && boxes ? "visible" : "hidden"} pointerEvents="none" data-box={target.id}>
                <rect x={-target.width / 2 - 6} y={-target.height - 6} width={target.width + 12} height={target.height + 10} rx="2" fill="none" stroke="currentColor" strokeWidth="1" />
                <g transform={`translate(${-target.width / 2 - 6} ${-target.height - 24})`}>
                  <rect width={mobile ? 128 : i < 2 ? 177 : 154} height="18" rx="2" fill="#102735" fillOpacity=".94" />
                  <text x="5" y="12.5" fill="#b7e1df" fontSize="11" fontFamily="ui-monospace,monospace">{target.kind} {tracking ? target.id : ""}{!mobile && ` · ${target.confidence}%`}</text>
                </g>
              </g>
              {target.plate && <g className={styles.plateDetection} visibility={detection && boxes && lpr ? "visible" : "hidden"} pointerEvents="none" data-plate-box={target.id}>
                <rect x={i === 1 ? 37 : 31} y={i === 1 ? -25 : -18} width="18" height="7" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" />
                <g transform={`translate(${i === 1 ? 37 : 31} ${i === 1 ? -39 : -32})`}><rect width="76" height="12" rx="2" fill="#26352d" fillOpacity=".95" /><text x="4" y="8.5" fill="#d8e7a4" fontSize="8" fontFamily="ui-monospace,monospace">LP · {target.plateConfidence}%</text></g>
              </g>}
            </g>; })}
            <line data-scan="true" x1="0" x2="640" y1="35" y2="35" stroke="#92d2d4" strokeWidth="2" opacity={intensity / 100 * .55} pointerEvents="none" />
          </g>
        </svg>
        <div className={styles.sceneCaption}><span><Crosshair size={12} /> {selected ? `${selected} selected` : "Click an object to inspect"}</span><span>{heatmap ? "ACTIVITY DENSITY · SIMULATED" : "ILLUSTRATED CITY / NO CAMERA ACCESS"}</span></div>
      </div>
      <div className={styles.toggles}>{toggles.map((toggle, i) => <button type="button" key={toggle.name} className={i > 2 ? styles.extraToggle : ""} aria-pressed={toggle.value} title={toggle.hint} onClick={() => toggle.set(!toggle.value)}><i />{toggle.name}</button>)}<button type="button" aria-label="Camera controls" title="Zoom and scan intensity" aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}><SlidersHorizontal size={14} /></button></div>
      <section className={styles.inspector} data-selected={!!current} aria-label="Object inspection">
        {current ? <><dl className={styles.details}>
          <div><dt>Class / ID</dt><dd>{current.kind} / {detection && tracking ? current.id : "—"}</dd></div>
          <div><dt>Confidence</dt><dd>{detection ? `${current.confidence}%` : "—"}</dd></div>
          <div><dt>Direction</dt><dd>{current.velocity > 0 ? "Right / East" : "Left / West"}</dd></div>
          <div><dt>Speed / Status</dt><dd>{current.speed} km/h · {status}</dd></div>
          {current.plate && <><div><dt>Plate detected</dt><dd>{detection && lpr ? "Yes" : "No"}</dd></div><div><dt>Plate / OCR</dt><dd>{detection && lpr ? `${current.plate} · ${current.plateConfidence}%` : "—"}</dd></div></>}
        </dl><button type="button" onClick={() => setSelected(null)} aria-label="Clear selected object">×</button></> : <p>Click an object to inspect</p>}
      </section>
      {detection && lpr && <section className={styles.ocrPanel} aria-label="License plate OCR"><span className={styles.ocrIcon}>LP</span><div><small>LICENSE PLATE · OCR</small><strong>{telemetry.time < 1.2 && !paused ? "Reading…" : (visibleTargets.find(t => t.plate)?.plate ?? "—")}</strong></div><em>{telemetry.time < 1.2 && !paused ? "SCANNING" : "✓ CONFIRMED"}</em></section>}
      <div className={styles.analytics} aria-label="Live analytics"><span>Objects <strong>{count}</strong></span><span>Vehicles <strong>{detection ? mobile ? 1 : 2 : 0}</strong></span><span>People <strong>{detection ? mobile ? 2 : 3 : 0}</strong></span><span>Confidence <strong>{detection ? `${confidence}%` : "—"}</strong></span><span>Plates <strong>{detection && lpr ? mobile ? 1 : 2 : 0}</strong></span></div>
      <div className={styles.adjustments}>

        {advanced && <div className={styles.sliders}><label>Zoom <output>{zoom.toFixed(1)}×</output><input aria-label="Camera zoom" type="range" min="1" max="1.5" step="0.1" value={zoom} onChange={e => setZoom(+e.target.value)} /></label><label>Scan intensity <output>{intensity}%</output><input aria-label="Scan intensity" type="range" min="0" max="100" value={intensity} onChange={e => setIntensity(+e.target.value)} /></label><div className={styles.mobileToggles}>{toggles.slice(3).map(toggle => <button type="button" key={toggle.name} aria-pressed={toggle.value} onClick={() => toggle.set(!toggle.value)}>{toggle.name}</button>)}</div></div>}
      </div>
      <section className={styles.events} aria-label="Simulated event stream"><div className={styles.panelTitle}><span>EVENT STREAM</span><span>{stamp(telemetry.time)} / {paused ? "PAUSED" : reduced ? "REDUCED MOTION" : "SIMULATION TIME"}</span></div><div className={styles.eventRows}>{events.map(event => <p key={`${event.time}-${event.text}`}><time>{event.time}</time>{event.text}</p>)}</div></section>
      <footer className={styles.footer}>SIMULATED DATA · NO MODEL CONNECTED<a href="#projects">Explore the project work</a></footer>
    </div>
  </aside>;
}
