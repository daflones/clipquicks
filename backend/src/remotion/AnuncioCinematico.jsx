import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  getInputProps,
  interpolate,
  staticFile,
  useCurrentFrame
} from 'remotion';
import {Audio as MediaAudio} from '@remotion/media';
import {
  TransitionSeries,
  blurSlide,
  crossZoom,
  filmBurn,
  linearBlur,
  linearTiming,
  pushCut
} from '@remotion/transitions';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const smooth = Easing.bezier(0.16, 0.72, 0.18, 1);
const sceneOffsets = [0, 88, 176, 264, 352];
const defaultPalette = {fundo: '#090b12', texto: '#f4f0e7', primaria: '#76E4BD', secundaria: '#f05ea8', destaque: '#48e6ff'};

function fontCss() {
  return `@font-face{font-family:Instrument;src:url(${staticFile('fonts/instrument.woff2')}) format('woff2');font-weight:400 780;font-display:swap}`;
}

function levelAt(envelope, frame) {
  if (!Array.isArray(envelope) || !envelope.length) return 0.42;
  const item = envelope[Math.max(0, Math.min(envelope.length - 1, Math.round(frame)))];
  return Math.max(0.08, Math.min(1, item?.rms || 0.35));
}

function Grain() {
  return <AbsoluteFill style={{backgroundImage: `url(${staticFile('grao.png')})`, opacity: 0.055, mixBlendMode: 'screen', pointerEvents: 'none'}} />;
}

function Vignette() {
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 43%, transparent 36%, rgba(0,0,0,.48) 100%),linear-gradient(180deg,rgba(0,0,0,.38),transparent 24%,transparent 68%,rgba(0,0,0,.62))', pointerEvents: 'none'}} />;
}

function LightSweep({frame, color = '#8ff8ff', delay = 0, duration = 46, intensity = 0.42}) {
  const x = interpolate(frame, [delay, delay + duration], [-310, 720], {...clamp, easing: smooth});
  const opacity = interpolate(frame, [delay, delay + 8, delay + duration - 8, delay + duration], [0, intensity, intensity, 0], clamp);
  return (
    <div style={{
      position: 'absolute',
      top: -120,
      bottom: -120,
      width: 190,
      left: x,
      opacity,
      transform: 'rotate(17deg)',
      background: `linear-gradient(90deg,transparent,${color}33 28%,#ffffff8a 50%,${color}2c 70%,transparent)`,
      filter: 'blur(7px)',
      mixBlendMode: 'screen'
    }} />
  );
}

function Kicker({children, palette}) {
  return (
    <div style={{
      color: palette.primaria,
      fontSize: 14,
      letterSpacing: 3.6,
      fontWeight: 680,
      textTransform: 'uppercase',
      fontFamily: 'Instrument, sans-serif'
    }}>{children}</div>
  );
}

function KineticHeadline({children, frame, palette, align = 'left', size, maxWidth = 455}) {
  const length = String(children || '').length;
  const fontSize = size || (length > 30 ? 48 : length > 22 ? 56 : 64);
  const y = interpolate(frame, [0, 14], [38, 0], {...clamp, easing: smooth});
  const opacity = interpolate(frame, [0, 9], [0, 1], clamp);
  const blur = interpolate(frame, [0, 12], [9, 0], clamp);
  return (
    <div style={{
      transform: `translateY(${y}px)`,
      opacity,
      filter: `blur(${blur}px)`,
      color: palette.texto,
      fontFamily: 'Instrument, sans-serif',
      fontWeight: 730,
      fontSize,
      lineHeight: 0.96,
      letterSpacing: -2.8,
      textAlign: align,
      maxWidth,
      textShadow: '0 5px 34px rgba(0,0,0,.66)'
    }}>{children}</div>
  );
}

function MicroCaption({children, frame, palette}) {
  if (!children) return null;
  const opacity = interpolate(frame, [12, 22], [0, 1], clamp);
  return (
    <div style={{
      opacity,
      color: '#f4f0e7d9',
      fontFamily: 'Instrument, sans-serif',
      fontSize: 19,
      lineHeight: 1.24,
      fontWeight: 560,
      maxWidth: 350,
      textShadow: '0 3px 18px rgba(0,0,0,.72)'
    }}>
      <div style={{width: 70, height: 2, background: palette.primaria, marginBottom: 10, borderRadius: 3}} />
      {children}
    </div>
  );
}

function AmbientProduct({src, frame, zoom = 1.15, x = 0, y = 0, blur = 28, brightness = 0.45}) {
  const drift = interpolate(frame, [0, 102], [-10, 10], {...clamp, easing: smooth});
  return (
    <Img
      src={staticFile(src)}
      style={{
        position: 'absolute',
        inset: -90,
        width: 'calc(100% + 180px)',
        height: 'calc(100% + 180px)',
        objectFit: 'cover',
        transform: `scale(${zoom}) translate(${x + drift}px,${y}px)`,
        filter: `blur(${blur}px) saturate(1.35) brightness(${brightness}) contrast(1.12)`,
        opacity: 0.95
      }}
    />
  );
}

function ProductForeground({src, frame, width = 760, top = 278, left, neon = false, scaleBase = 1, shadow = true}) {
  const scale = interpolate(frame, [0, 102], [scaleBase * 1.045, scaleBase], {...clamp, easing: smooth});
  const y = interpolate(frame, [0, 102], [8, -8], {...clamp, easing: smooth});
  return (
    <div style={{
      position: 'absolute',
      width,
      height: width * 0.5625,
      left: left ?? (540 - width) / 2,
      top,
      transform: `translateY(${y}px) scale(${scale})`,
      filter: neon ? 'saturate(1.22) contrast(1.08)' : 'saturate(1.04) contrast(1.03)',
      boxShadow: shadow ? '0 48px 120px rgba(0,0,0,.52)' : 'none',
      borderRadius: 22,
      overflow: 'hidden'
    }}>
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    </div>
  );
}

function FineWave({frame, offset, envelope, palette, y = 655, height = 145, opacity = 0.8}) {
  const global = frame + offset;
  const level = levelAt(envelope, global);
  const points = Array.from({length: 72}, (_, i) => {
    const x = 28 + i * 6.9;
    const wave = Math.sin(i * 0.36 + global * 0.18) * (14 + level * 52) + Math.sin(i * 0.11 - global * 0.07) * 12;
    return `${x},${height / 2 + wave}`;
  }).join(' ');
  return (
    <svg width="540" height={height} viewBox={`0 0 540 ${height}`} style={{position: 'absolute', left: 0, top: y, opacity, mixBlendMode: 'screen'}}>
      <defs>
        <linearGradient id={`wave-${y}`} x1="0" x2="1">
          <stop stopColor={palette.primaria} stopOpacity="0" />
          <stop offset="0.22" stopColor={palette.primaria} />
          <stop offset="0.56" stopColor={palette.destaque} />
          <stop offset="0.82" stopColor={palette.secundaria} />
          <stop offset="1" stopColor={palette.secundaria} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline points={points} fill="none" stroke={`url(#wave-${y})`} strokeWidth={1.6 + level * 2.2} strokeLinecap="round" />
      <polyline points={points} fill="none" stroke="#ffffff" strokeOpacity={0.11 + level * 0.12} strokeWidth="7" strokeLinecap="round" filter="blur(5px)" />
    </svg>
  );
}

function HeroProductScene({scene, palette, envelope, keyVisual}) {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: palette.fundo, overflow: 'hidden'}}>
      <AmbientProduct src={keyVisual} frame={frame} zoom={1.32} blur={31} brightness={0.42} />
      <ProductForeground src={keyVisual} frame={frame} width={790} top={285} />
      <LightSweep frame={frame} delay={6} duration={52} color={palette.destaque} intensity={0.48} />
      <div style={{position: 'absolute', left: 38, top: 68, right: 38}}>
        <Kicker palette={palette}>{scene.subheadline || 'PULSO / SESSÃO 01'}</Kicker>
        <div style={{height: 24}} />
        <KineticHeadline frame={frame} palette={palette}>{scene.headline}</KineticHeadline>
      </div>
      <div style={{position: 'absolute', left: 38, bottom: 82}}>
        <MicroCaption frame={frame} palette={palette}>{scene.caption}</MicroCaption>
      </div>
      <FineWave frame={frame} offset={sceneOffsets[0]} envelope={envelope} palette={palette} y={704} height={120} opacity={0.42} />
      <Vignette />
      <Grain />
    </AbsoluteFill>
  );
}

function MacroDetailScene({scene, palette, envelope, keyVisual}) {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 102], [1.82, 1.58], {...clamp, easing: smooth});
  const x = interpolate(frame, [0, 102], [54, -28], {...clamp, easing: smooth});
  return (
    <AbsoluteFill style={{background: '#06070d', overflow: 'hidden'}}>
      <Img src={staticFile(keyVisual)} style={{
        position: 'absolute',
        width: 960,
        height: 540,
        left: -260 + x,
        top: 170,
        objectFit: 'cover',
        transform: `scale(${scale})`,
        transformOrigin: '67% 52%',
        filter: 'saturate(1.26) contrast(1.1) brightness(.82)'
      }} />
      <AbsoluteFill style={{background: 'linear-gradient(90deg,rgba(4,5,10,.88) 0%,rgba(4,5,10,.3) 45%,rgba(4,5,10,.14) 100%),linear-gradient(180deg,rgba(4,5,10,.48),transparent 35%,rgba(4,5,10,.78))'}} />
      <LightSweep frame={frame} delay={18} duration={42} color={palette.secundaria} intensity={0.34} />
      <div style={{position: 'absolute', left: 38, top: 112, right: 42}}>
        <KineticHeadline frame={frame} palette={palette} size={52}>{scene.headline}</KineticHeadline>
      </div>
      <FineWave frame={frame} offset={sceneOffsets[1]} envelope={envelope} palette={palette} y={605} height={165} opacity={0.9} />
      <div style={{position: 'absolute', left: 38, bottom: 82}}>
        <MicroCaption frame={frame} palette={palette}>{scene.caption}</MicroCaption>
      </div>
      <Vignette />
      <Grain />
    </AbsoluteFill>
  );
}

function SonicWavesScene({scene, palette, envelope, keyVisual, treatment}) {
  const frame = useCurrentFrame();
  const global = frame + sceneOffsets[2];
  const level = levelAt(envelope, global);
  const neon = treatment === 'neon' || treatment === 'product-premium';
  const pulse = 1 + level * (neon ? 0.08 : 0.035);
  return (
    <AbsoluteFill style={{background: neon ? '#05061a' : palette.fundo, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 48%,${neon ? '#1a4a8f99' : '#17352e66'} 0%,transparent 42%),radial-gradient(circle at 16% 16%,${palette.secundaria}22,transparent 35%)`}} />
      {neon && <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle at 82% 30%,${palette.secundaria}33,transparent 42%),radial-gradient(circle at 12% 78%,${palette.destaque}2e,transparent 46%)`, mixBlendMode: 'screen'}} />}
      <svg width="540" height="960" style={{position: 'absolute', inset: 0}}>
        {[0, 1, 2, 3, 4].map((ring) => {
          const radius = 108 + ring * 48 + level * (neon ? 40 : 12);
          return <circle key={ring} cx="270" cy="472" r={radius} fill="none" stroke={ring % 2 ? palette.secundaria : palette.destaque} strokeWidth={ring === 0 ? (neon ? 3 : 2.2) : (neon ? 1.8 : 1.1)} strokeOpacity={(neon ? 0.52 : 0.19) - ring * 0.03} strokeDasharray={ring % 2 ? '8 16' : 'none'} transform={`rotate(${global * (ring % 2 ? -0.55 : 0.38)} 270 472)`} style={neon ? {filter: `drop-shadow(0 0 7px ${ring % 2 ? palette.secundaria : palette.destaque})`} : {}} />;
        })}
      </svg>
      <div style={{position: 'absolute', width: 620, height: 349, left: -40, top: 300, transform: `scale(${pulse})`, transformOrigin: 'center', borderRadius: 24, overflow: 'hidden', filter: neon ? 'saturate(1.5) contrast(1.2) brightness(1.06) drop-shadow(0 0 26px rgba(72,230,255,.5)) drop-shadow(0 0 60px rgba(255,60,220,.28))' : 'saturate(1.08) contrast(1.04)'}}>
        <Img src={staticFile(keyVisual)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      <LightSweep frame={frame} delay={4} duration={58} color={neon ? palette.destaque : palette.primaria} intensity={neon ? 0.85 : 0.28} />
      <div style={{position: 'absolute', left: 38, top: 94, right: 38}}>
        <KineticHeadline frame={frame} palette={palette} size={50}>{scene.headline}</KineticHeadline>
      </div>
      <div style={{position: 'absolute', left: 38, bottom: 78}}>
        <MicroCaption frame={frame} palette={palette}>{scene.caption}</MicroCaption>
      </div>
      <Vignette />
      <Grain />
    </AbsoluteFill>
  );
}

function KineticTypeScene({scene, palette, envelope, keyVisual}) {
  const frame = useCurrentFrame();
  const global = frame + sceneOffsets[3];
  const level = levelAt(envelope, global);
  const impact = interpolate(frame, [0, 6, 11], [0, 1, 0], clamp);
  const strips = [
    {top: 4, bottom: 80, drift: 1},
    {top: 27, bottom: 59, drift: -1},
    {top: 51, bottom: 35, drift: 1},
    {top: 75, bottom: 11, drift: -1}
  ];
  return (
    <AbsoluteFill style={{background: '#05060b', overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle at 72% 42%,${palette.secundaria}20,transparent 40%),linear-gradient(180deg,#05060b,#090b14 52%,#05060b)`}} />
      <div style={{position: 'absolute', width: 760, height: 428, left: -110, top: 332, opacity: 0.94}}>
        {strips.map((strip, slice) => {
          const move = strip.drift * (22 + level * 58) * Math.sin((frame + slice * 11) * 0.095);
          return (
            <div key={slice} style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `url(${staticFile(keyVisual)})`,
              backgroundSize: 'cover',
              clipPath: `inset(${strip.top}% 0 ${strip.bottom}% 0)`,
              transform: `translateX(${move}px) scale(1.035)`,
              filter: 'saturate(1.26) contrast(1.12) brightness(.86)'
            }} />
          );
        })}
      </div>
      <AbsoluteFill style={{background: 'linear-gradient(90deg,rgba(5,6,11,.9) 0%,rgba(5,6,11,.22) 48%,rgba(5,6,11,.66) 100%),linear-gradient(180deg,rgba(5,6,11,.34),transparent 42%,rgba(5,6,11,.82))'}} />
      <div style={{position: 'absolute', left: -28, top: 86, color: 'transparent', WebkitTextStroke: `1px ${palette.primaria}4f`, fontFamily: 'Instrument', fontWeight: 760, fontSize: 132, letterSpacing: -8, opacity: 0.62, transform: `translateX(${-frame * 1.45}px)`, whiteSpace: 'nowrap'}}>PULSO PULSO PULSO</div>
      <div style={{position: 'absolute', left: 38, top: 152, right: 42, transform: `translate(${impact * 4}px,${-impact * 2}px)`}}>
        <KineticHeadline frame={frame} palette={palette} size={68}>{scene.headline}</KineticHeadline>
      </div>
      <div style={{position: 'absolute', right: 30, top: 370, writingMode: 'vertical-rl', color: `${palette.destaque}aa`, fontSize: 12, letterSpacing: 3.5, fontWeight: 680}}>SESSÃO ELETRÔNICA / 15S</div>
      <FineWave frame={frame} offset={sceneOffsets[3]} envelope={envelope} palette={palette} y={690} height={132} opacity={0.76} />
      {scene.caption && <div style={{position: 'absolute', left: 38, bottom: 78}}><MicroCaption frame={frame} palette={palette}>{scene.caption}</MicroCaption></div>}
      <Vignette />
      <Grain />
    </AbsoluteFill>
  );
}

function EndCardScene({scene, palette, keyVisual}) {
  const frame = useCurrentFrame();
  const breathe = interpolate(frame, [0, 70], [1, 1.035], {...clamp, easing: smooth});
  const glow = interpolate(frame, [8, 64], [0.22, 0.58], {...clamp, easing: smooth});
  return (
    <AbsoluteFill style={{background: palette.fundo, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 31%,${palette.destaque}${Math.round(glow * 255).toString(16).padStart(2, '0')} 0%,transparent 42%),linear-gradient(180deg,#0a0d16,#05060a)`}} />
      <div style={{position: 'absolute', width: 560, height: 315, left: -10, top: 138, transform: `scale(${breathe})`, borderRadius: 23, overflow: 'hidden', border: '1px solid rgba(255,255,255,.08)', filter: 'saturate(1.15) contrast(1.06) drop-shadow(0 38px 70px rgba(0,0,0,.55))'}}>
        <Img src={staticFile(keyVisual)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      <div style={{position: 'absolute', left: 48, right: 48, top: 526, textAlign: 'center'}}>
        <Kicker palette={palette}>{scene.subheadline || 'SESSÃO 01'}</Kicker>
        <div style={{height: 18}} />
        <KineticHeadline frame={frame} palette={palette} align="center" size={54} maxWidth={450}>{scene.headline}</KineticHeadline>
      </div>
      <div style={{
        position: 'absolute',
        left: 102,
        right: 102,
        bottom: 112,
        borderRadius: 999,
        padding: '17px 24px',
        background: palette.primaria,
        color: '#07120f',
        textAlign: 'center',
        fontFamily: 'Instrument',
        fontSize: 23,
        fontWeight: 740,
        boxShadow: `0 18px 54px ${palette.primaria}36`
      }}>Ouça agora</div>
      <Vignette />
      <Grain />
    </AbsoluteFill>
  );
}

function SceneSwitch({scene, index, palette, envelope, keyVisual, treatment}) {
  if (scene.layout === 'macro-detail') return <MacroDetailScene scene={scene} palette={palette} envelope={envelope} keyVisual={keyVisual} />;
  if (scene.layout === 'sonic-waves') return <SonicWavesScene scene={scene} palette={palette} envelope={envelope} keyVisual={keyVisual} treatment={treatment} />;
  if (scene.layout === 'kinetic-type') return <KineticTypeScene scene={scene} palette={palette} envelope={envelope} keyVisual={keyVisual} />;
  if (scene.layout === 'end-card') return <EndCardScene scene={scene} palette={palette} keyVisual={keyVisual} />;
  return <HeroProductScene scene={scene} palette={palette} envelope={envelope} keyVisual={keyVisual} />;
}

function presentationFor(name) {
  if (name === 'crossZoom') return crossZoom({strength: 0.23});
  if (name === 'dreamyZoom') return filmBurn({seed: 7});
  if (name === 'blurSlide') return blurSlide({direction: 'from-right', blur: 8});
  if (name === 'filmBurn') return filmBurn({seed: 7});
  if (name === 'pushCut') return pushCut({cutProgress: 0.66, outgoingScale: 1.05, incomingStartScale: 1.1, incomingEndScale: 1, flashColor: '#bdfcff', flashOpacity: 0.1, flashFrames: 4});
  return linearBlur({intensity: 15});
}

function VoiceCaptions({segments, palette}) {
  const frame = useCurrentFrame();
  if (!Array.isArray(segments) || !segments.length) return null;
  const time = frame / 30;
  const active = segments.find((segment) => time >= segment.start - 0.04 && time <= segment.end + 0.18);
  if (!active) return null;
  const local = time - active.start;
  const opacity = interpolate(local, [0, 0.15], [0, 1], clamp);
  return (
    <div style={{
      position: 'absolute',
      left: 42,
      right: 42,
      bottom: 28,
      display: 'flex',
      justifyContent: 'center',
      opacity,
      pointerEvents: 'none'
    }}>
      <div style={{
        maxWidth: 470,
        padding: '9px 15px 10px',
        borderRadius: 13,
        background: 'rgba(5,7,12,.58)',
        border: `1px solid ${palette.primaria}2e`,
        color: '#fffaf0',
        fontFamily: 'Instrument',
        fontWeight: 650,
        fontSize: 18,
        lineHeight: 1.22,
        textAlign: 'center',
        textShadow: '0 2px 12px rgba(0,0,0,.8)',
        boxShadow: '0 8px 34px rgba(0,0,0,.32)'
      }}>{active.text.trim()}</div>
    </div>
  );
}

function voiceActiveAt(segments, time) {
  return Array.isArray(segments) && segments.some((segment) => time >= segment.start - 0.08 && time <= segment.end + 0.18);
}

function duckAmountAt(segments, time, ramp = 0.35) {
  if (!Array.isArray(segments) || !segments.length) return 0;
  let amount = 0;
  for (const segment of segments) {
    const start = Number(segment.start || 0) - 0.1;
    const end = Number(segment.end || 0) + 0.3;
    if (time < start - ramp || time > end + ramp) continue;
    const fadeIn = Math.min(1, Math.max(0, (time - (start - ramp)) / ramp));
    const fadeOut = Math.min(1, Math.max(0, ((end + ramp) - time) / ramp));
    amount = Math.max(amount, Math.min(fadeIn, fadeOut));
  }
  return Math.min(1, amount);
}

export function AnuncioCinematico() {
  const props = getInputProps();
  const plan = props.creativePlan || {};
  const palette = {...defaultPalette, ...(plan.paleta || {})};
  const scenes = Array.isArray(plan.cenas) && plan.cenas.length >= 5 ? plan.cenas.slice(0, 5) : [];
  const keyVisual = props.keyVisual || 'art/headphones-neon.webp';
  const narration = props.narration || 'generated/pulso-narracao.mp3';
  const voiceEnabled = props.voiceEnabled !== false;
  const segments = props.voiceSegments || [];
  const envelope = props.audioEnvelope || [];
  const music = props.music || 'music/pulso.wav';
  const sfx = props.sfx || null;
  const musicDipFinal = Boolean(props.musicDipFinal);
  const safeScenes = scenes.length === 5 ? scenes : [
    {layout: 'hero-product', headline: 'O som tem textura.', subheadline: 'PULSO / SESSÃO 01', caption: 'Uma sessão eletrônica original.', transition: 'linearBlur'},
    {layout: 'macro-detail', headline: 'Cada batida vira luz.', caption: '', transition: 'crossZoom'},
    {layout: 'sonic-waves', headline: 'Profundidade que se escuta.', caption: '', transition: 'dreamyZoom'},
    {layout: 'kinetic-type', headline: 'Aumente o volume.', caption: '', transition: 'blurSlide'},
    {layout: 'end-card', headline: 'Pulso. Ouça agora.', subheadline: 'Sessão 01', transition: 'pushCut'}
  ];

  return (
    <AbsoluteFill style={{background: palette.fundo, color: palette.texto, fontFamily: 'Instrument, sans-serif', overflow: 'hidden'}}>
      <style>{fontCss()}</style>
      <MediaAudio
        src={staticFile(music)}
        volume={(frame) => {
          const time = frame / 30;
          const duck = voiceEnabled ? duckAmountAt(segments, time) : 0;
          let base = 0.3 - (0.3 - 0.19) * duck;
          if (musicDipFinal) {
            base *= 1 - (1 - Math.pow(10, -9 / 20)) * Math.min(1, Math.max(0, (frame - 360) / 12));
          }
          return base;
        }}
      />
      {voiceEnabled && <MediaAudio src={staticFile(narration)} volume={1.0} />}
      {sfx && <MediaAudio src={staticFile(sfx)} volume={1.0} />}
      <TransitionSeries>
        {safeScenes.map((scene, index) => (
          <React.Fragment key={scene.id || index}>
            <TransitionSeries.Sequence name={scene.papel || `cena-${index + 1}`} durationInFrames={98}>
              <SceneSwitch scene={scene} index={index} palette={palette} envelope={envelope} keyVisual={keyVisual} treatment={props.heroTreatment} />
            </TransitionSeries.Sequence>
            {index < safeScenes.length - 1 && (
              <TransitionSeries.Transition
                timing={linearTiming({durationInFrames: 10})}
                presentation={presentationFor(safeScenes[index + 1].transition)}
                motionBlur={{shutterAngle: 180, samples: 4}}
              />
            )}
          </React.Fragment>
        ))}
      </TransitionSeries>
      {props.captionsEnabled !== false && <VoiceCaptions segments={segments} palette={palette} />}
    </AbsoluteFill>
  );
}
