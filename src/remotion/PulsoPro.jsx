import React from 'react';
import {
  AbsoluteFill,
  Easing,
  getInputProps,
  interpolate,
  staticFile,
  useCurrentFrame
} from 'remotion';
import {Audio as MediaAudio} from '@remotion/media';
import {TransitionSeries, linearTiming} from '@remotion/transitions';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const smooth = Easing.bezier(0.22, 0.75, 0.24, 1);
const tau = Math.PI * 2;

function fontCss() {
  return `@font-face{font-family:Instrument;src:url(${staticFile('fonts/instrument.woff2')}) format('woff2');font-weight:400 750;font-display:swap}`;
}

function Reveal({children, delay = 0, size = 62, italic = false, color = '#fff3d6'}) {
  const frame = useCurrentFrame();
  const y = interpolate(frame, [delay, delay + 13], [30, 0], {...clamp, easing: smooth});
  const opacity = interpolate(frame, [delay, delay + 9], [0, 1], clamp);
  return (
    <div style={{overflow: 'hidden', paddingBottom: 7, marginBottom: -7}}>
      <div
        style={{
          transform: `translateY(${y}px)`,
          opacity,
          color,
          fontFamily: 'Instrument, sans-serif',
          fontWeight: 700,
          fontStyle: italic ? 'italic' : 'normal',
          fontSize: size,
          letterSpacing: -2.8,
          lineHeight: 1.02
        }}
      >
        {children}
      </div>
    </div>
  );
}

function Grain() {
  return (
    <AbsoluteFill
      style={{
        backgroundImage: `url(${staticFile('grao.png')})`,
        opacity: 0.07,
        mixBlendMode: 'screen',
        pointerEvents: 'none'
      }}
    />
  );
}

function Caption({children, accent = '#76E4BD'}) {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [8, 15], [0, 1], clamp);
  const width = interpolate(frame, [8, 24], [0, 100], {...clamp, easing: smooth});
  return (
    <div
      style={{
        position: 'absolute',
        left: 34,
        right: 34,
        bottom: 92,
        opacity,
        color: '#f6f2e7',
        fontFamily: 'Instrument, sans-serif',
        fontSize: 24,
        fontWeight: 650,
        lineHeight: 1.2,
        textShadow: '0 2px 18px rgba(0,0,0,.55)'
      }}
    >
      <div style={{height: 3, width: `${width}%`, maxWidth: 128, background: accent, marginBottom: 12, borderRadius: 4}} />
      {children}
    </div>
  );
}

function BeatField({phase, intense = false}) {
  return (
    <svg width="540" height="960" style={{position: 'absolute', inset: 0}}>
      {Array.from({length: 25}, (_, j) => {
        const wave = Math.sin(j * 0.49 + phase * tau) * Math.cos(j * 0.24 - phase * 3);
        const n = 1 + Math.round((1 + wave) * (intense ? 5 : 4));
        return Array.from({length: n}, (_, i) => (
          <rect
            key={`${j}-${i}`}
            x={30 + j * 20}
            y={594 - i * 23}
            width={15}
            height={18}
            rx={2}
            fill={i > 6 ? '#f1b665' : j % 3 ? '#db89bb' : '#90d8c7'}
            opacity={0.92 - i * 0.035}
          />
        ));
      })}
    </svg>
  );
}

function projectPoint(r, a, phase, neon, h = 0) {
  const x = r * Math.cos(a);
  const z = r * Math.sin(a);
  const angle = neon ? 0.34 * Math.sin(phase * tau) : 0;
  const u = x * Math.cos(angle) - z * Math.sin(angle);
  const v = x * Math.sin(angle) + z * Math.cos(angle);
  const s = neon ? 1 / (1 - v * 0.23) : 1;
  return [270 + u * 195 * s, 474 + (neon ? v * 84 - h * 84 : v * 195) * s];
}

function outline(r, phase, neon, h = 0) {
  return Array.from({length: 105}, (_, i) => projectPoint(r, (tau * i) / 104, phase, neon, h).join(',')).join(' ');
}

function Disc({phase, neon}) {
  const rings = [1, 0.94, 0.86, 0.75, 0.65, 0.53, 0.41, 0.28, 0.17, 0.08];
  return (
    <svg width="540" height="960" style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="foil" x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#11ffeb" />
          <stop offset="0.42" stopColor="#5529ac" />
          <stop offset="0.77" stopColor="#fa74ee" />
          <stop offset="1" stopColor="#baf9ff" />
        </linearGradient>
        <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="7" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {neon && (
        <>
          <polygon points={outline(1.07, phase, neon, -0.12)} fill="none" stroke="#2dfad7" strokeWidth="12" opacity="0.35" filter="url(#glow)" />
          <polygon points={outline(1, phase, neon, -0.12)} fill="#4b3494" stroke="#50f9ee" strokeWidth="2" />
        </>
      )}
      <polygon points={outline(1, phase, neon)} fill={neon ? 'url(#foil)' : '#1a1b24'} stroke={neon ? '#a9fff9' : '#f4c4ff'} strokeWidth="4" />
      {rings.slice(1).map((r, j) => (
        <polygon key={r} points={outline(r, phase, neon)} fill="none" stroke={neon ? (j % 2 ? '#6d4baf' : '#acf5fa') : '#746784'} strokeWidth={j % 2 ? 1.8 : 2.8} />
      ))}
      <polygon points={outline(0.3, phase, neon)} fill={neon ? '#45268c' : '#ef7282'} />
      <polygon points={outline(0.046, phase, neon)} fill="#f4f0da" />
      {[0, 1, 2].map((j) => {
        const a = phase * tau + j * 0.22;
        return (
          <polyline
            key={j}
            points={Array.from({length: 20}, (_, i) => projectPoint(0.58 + j * 0.13, a + i / 55, phase, neon).join(',')).join(' ')}
            stroke={neon ? '#fff5fe' : '#eee1ba'}
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}

function HookScene() {
  const frame = useCurrentFrame();
  const pulse = interpolate(frame, [0, 70], [0.82, 1.14], {...clamp, easing: smooth});
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 41%, #3b2045 0%, #221a35 46%, #121620 100%)', overflow: 'hidden'}}>
      <div style={{position: 'absolute', width: 620, height: 620, left: -40, top: 130, borderRadius: '50%', border: '1px solid #76e4bd33', transform: `scale(${pulse})`}} />
      <div style={{position: 'absolute', width: 390, height: 390, left: 75, top: 245, borderRadius: '50%', border: '2px solid #f1b66555', transform: `scale(${1.18 - pulse * 0.12})`}} />
      <BeatField phase={frame / 90} />
      <div style={{position: 'absolute', left: 38, top: 62, fontSize: 19, letterSpacing: 4, color: '#d9c7e8', fontFamily: 'Instrument'}}>PULSO&nbsp;&nbsp;/&nbsp;&nbsp;SESSÕES</div>
      <div style={{position: 'absolute', top: 172, left: 35, right: 28}}>
        <Reveal size={70} delay={0}>Som em cor.</Reveal>
        <Reveal size={52} delay={8} italic>Uma sessão eletrônica original.</Reveal>
      </div>
      <Caption>Pulso. Uma sessão eletrônica original.</Caption>
      <Grain />
    </AbsoluteFill>
  );
}

function RhythmScene() {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 101], [1.08, 1], {...clamp, easing: smooth});
  return (
    <AbsoluteFill style={{background: '#29213d', overflow: 'hidden', transform: `scale(${scale})`}}>
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(135deg,#241a36 0%,#29213d 52%,#17323b 100%)'}} />
      <BeatField phase={frame / 85} intense />
      <svg width="540" height="960" style={{position: 'absolute'}}>
        {Array.from({length: 8}, (_, i) => (
          <path
            key={i}
            d={`M-40 ${190 + i * 48} C 120 ${140 + i * 34}, 330 ${250 + i * 24}, 590 ${160 + i * 43}`}
            fill="none"
            stroke={i % 2 ? '#76e4bd' : '#db89bb'}
            strokeWidth={i % 3 === 0 ? 3 : 1.3}
            opacity={0.12 + i * 0.025}
            strokeDasharray="24 18"
            strokeDashoffset={-frame * (2 + i * 0.3)}
          />
        ))}
      </svg>
      <div style={{position: 'absolute', top: 170, left: 35, right: 30}}>
        <Reveal size={67}>Sinta o pulso.</Reveal>
      </div>
      <Caption>Batida por batida, o visual responde à música.</Caption>
      <Grain />
    </AbsoluteFill>
  );
}

function DiscScene({neon}) {
  const frame = useCurrentFrame();
  const phase = (frame % 90) / 90;
  return (
    <AbsoluteFill style={{background: neon ? '#100c24' : '#39213e', overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, background: neon ? 'radial-gradient(circle at 50% 47%,#23366e00,#130d28 52%,#070713 100%)' : 'radial-gradient(circle at 48% 40%,#4c294d,#281d35 62%,#171623 100%)'}} />
      {neon && <div style={{position: 'absolute', left: 58, right: 58, top: 476, height: 2, background: 'linear-gradient(90deg,transparent,#50f9ee,transparent)', boxShadow: '0 0 28px #50f9ee'}} />}
      <Disc phase={phase} neon={neon} />
      <div style={{position: 'absolute', top: 170, left: 35, right: 30}}>
        <Reveal size={67}>Lado A.</Reveal>
      </div>
      <Caption accent={neon ? '#50f9ee' : '#f4c4ff'}>{neon ? 'O disco ganha profundidade, brilho e contorno neon.' : 'O disco em movimento, com o traço original da campanha.'}</Caption>
      <Grain />
    </AbsoluteFill>
  );
}

function EnergyScene() {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 101], [-28, 24], {...clamp, easing: smooth});
  return (
    <AbsoluteFill style={{background: '#1f2331', overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(145deg,#17222c,#1f2331 46%,#3a2038)'}} />
      {Array.from({length: 9}, (_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            width: 170 + i * 18,
            height: 72,
            left: x + (i % 3) * 115 - 70,
            top: 190 + i * 64,
            transform: `rotate(${-12 + i * 2.5}deg)`,
            borderRadius: 18,
            border: '1px solid #ffffff16',
            background: i % 2 ? 'linear-gradient(90deg,#76e4bd20,#db89bb09)' : 'linear-gradient(90deg,#f1b66514,#76e4bd10)',
            boxShadow: '0 14px 42px #00000030'
          }}
        />
      ))}
      <BeatField phase={frame / 78} />
      <div style={{position: 'absolute', top: 166, left: 35, right: 30}}>
        <Reveal size={64}>Aumente o som.</Reveal>
      </div>
      <Caption>Uma peça curta, ritmada e pronta para vertical.</Caption>
      <Grain />
    </AbsoluteFill>
  );
}

function CtaScene() {
  const frame = useCurrentFrame();
  const glow = interpolate(frame, [35, 72], [0.15, 0.8], {...clamp, easing: smooth});
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 38%,#352242 0%,#272038 50%,#11151d 100%)', overflow: 'hidden'}}>
      <div style={{position: 'absolute', width: 360, height: 360, left: 90, top: 250, borderRadius: '50%', background: `radial-gradient(circle,#76e4bd${Math.round(glow * 255).toString(16).padStart(2, '0')} 0%,transparent 64%)`}} />
      <div style={{position: 'absolute', width: 250, height: 250, left: 145, top: 305, borderRadius: '50%', background: '#171821', border: '2px solid #f4c4ff', boxShadow: '0 0 60px #76e4bd30'}}>
        <div style={{position: 'absolute', inset: 73, borderRadius: '50%', background: '#ef7282'}} />
        <div style={{position: 'absolute', inset: 112, borderRadius: '50%', background: '#f4f0da'}} />
      </div>
      <div style={{position: 'absolute', top: 124, left: 35, right: 30}}>
        <Reveal size={67}>Ouça o set.</Reveal>
      </div>
      <div style={{position: 'absolute', left: 72, right: 72, bottom: 166, borderRadius: 999, padding: '17px 24px', background: '#76E4BD', color: '#102922', textAlign: 'center', fontFamily: 'Instrument', fontSize: 25, fontWeight: 700, boxShadow: '0 14px 42px #76e4bd38'}}>
        PULSO / Sessão 01
      </div>
      <Caption>O convite final permanece limpo e legível.</Caption>
      <Grain />
    </AbsoluteFill>
  );
}

function TransitionMatte({children, presentationDirection, presentationProgress, kind}) {
  if (presentationDirection === 'exiting') return <>{children}</>;
  const p = presentationProgress;
  let mask;
  if (kind === 'iris') {
    const r = p * 160;
    mask = `radial-gradient(ellipse at 50% 47%, black ${Math.max(0, r - 10)}%, transparent ${r}%)`;
  } else if (kind === 'mist') {
    const edge = p * 148 - 18;
    mask = `linear-gradient(108deg, black ${edge}%, transparent ${edge + 18}%)`;
  } else if (kind === 'scan') {
    const edge = p * 140 - 15;
    mask = `linear-gradient(180deg, black ${edge}%, transparent ${edge + 15}%)`;
  } else {
    const edge = p * 134 - 13;
    mask = `linear-gradient(153deg, black ${edge}%, transparent ${edge + 11}%)`;
  }
  return (
    <AbsoluteFill style={{maskImage: p >= 0.999 ? 'none' : mask, WebkitMaskImage: p >= 0.999 ? 'none' : mask, opacity: p === 0 ? 0 : 1}}>
      {children}
    </AbsoluteFill>
  );
}

export function PulsoPro() {
  const props = getInputProps();
  const revised = props.heroTreatment === 'neon';
  const musicDipFinal = Boolean(props.musicDipFinal);
  const narration = props.narration || 'generated/pulso-narracao.wav';
  const voiceEnabled = props.voiceEnabled !== false;

  return (
    <AbsoluteFill style={{background: '#101216', color: '#fff3d6', fontFamily: 'Instrument, sans-serif', overflow: 'hidden'}}>
      <style>{fontCss()}</style>
      <MediaAudio
        src={staticFile('music/pulso.wav')}
        volume={(f) => {
          const base = 0.34;
          if (!musicDipFinal) return base;
          const dip = 1 - (1 - Math.pow(10, -9 / 20)) * Math.min(1, Math.max(0, (f - 360) / 12));
          return base * dip;
        }}
      />
      {voiceEnabled && <MediaAudio src={staticFile(narration)} volume={0.95} />}
      <TransitionSeries>
        <TransitionSeries.Sequence name="Gancho" durationInFrames={102}><HookScene /></TransitionSeries.Sequence>
        <TransitionSeries.Transition timing={linearTiming({durationInFrames: 15})} presentation={{component: TransitionMatte, props: {kind: 'mist'}}} />
        <TransitionSeries.Sequence name="Ritmo" durationInFrames={102}><RhythmScene /></TransitionSeries.Sequence>
        <TransitionSeries.Transition timing={linearTiming({durationInFrames: 15})} presentation={{component: TransitionMatte, props: {kind: 'iris'}}} />
        <TransitionSeries.Sequence name="Disco" durationInFrames={102}><DiscScene neon={revised} /></TransitionSeries.Sequence>
        <TransitionSeries.Transition timing={linearTiming({durationInFrames: 15})} presentation={{component: TransitionMatte, props: {kind: 'scan'}}} />
        <TransitionSeries.Sequence name="Energia" durationInFrames={102}><EnergyScene /></TransitionSeries.Sequence>
        <TransitionSeries.Transition timing={linearTiming({durationInFrames: 15})} presentation={{component: TransitionMatte, props: {kind: 'sun'}}} />
        <TransitionSeries.Sequence name="CTA" durationInFrames={102}><CtaScene /></TransitionSeries.Sequence>
      </TransitionSeries>
      <div style={{position: 'absolute', top: 22, right: 26, color: '#ffffff88', font: '600 13px Instrument', letterSpacing: 1.6}}>{revised ? 'REVISÃO B' : 'VERSÃO A'}</div>
    </AbsoluteFill>
  );
}
