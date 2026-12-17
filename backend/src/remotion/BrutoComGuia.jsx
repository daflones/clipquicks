import React from 'react';
import {AbsoluteFill, Easing, Html5Video, getInputProps, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Audio as MediaAudio} from '@remotion/media';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const smooth = Easing.bezier(0.16, 0.72, 0.18, 1);
const defaultPalette = {fundo: '#090b12', texto: '#f4f0e7', primaria: '#76E4BD', secundaria: '#f05ea8', destaque: '#48e6ff'};
const cuts = [0, 87, 174, 261, 348, 450];

function fontCss() {
  return `@font-face{font-family:Instrument;src:url(${staticFile('fonts/instrument.woff2')}) format('woff2');font-weight:400 780;font-display:swap}`;
}

function activeSceneIndex(frame) {
  for (let i = 0; i < cuts.length - 1; i += 1) {
    if (frame >= cuts[i] && frame < cuts[i + 1]) return i;
  }
  return 4;
}

function cinematicCamera(frame) {
  const index = activeSceneIndex(frame);
  const local = frame - cuts[index];
  const duration = cuts[index + 1] - cuts[index];
  const direction = index % 2 ? -1 : 1;
  const scale = interpolate(local, [0, duration], [1.06 + index * 0.006, 1.13 + index * 0.006], {...clamp, easing: smooth});
  const x = direction * interpolate(local, [0, duration], [7, -7], {...clamp, easing: smooth});
  const y = interpolate(local, [0, duration], [index % 2 ? -4 : 5, index % 2 ? 5 : -4], {...clamp, easing: smooth});
  return {scale, x, y, index, local, duration};
}

function Headline({scene, frame, palette}) {
  const index = activeSceneIndex(frame);
  const local = frame - cuts[index];
  const opacity = interpolate(local, [7, 15, 67, 82], [0, 1, 1, 0], clamp);
  const y = interpolate(local, [7, 18], [24, 0], {...clamp, easing: smooth});
  if (!scene?.headline || index === 4) return null;
  return (
    <div style={{
      position: 'absolute',
      left: 38,
      top: 98,
      right: 42,
      opacity,
      transform: `translateY(${y}px)`,
      color: palette.texto,
      fontFamily: 'Instrument, sans-serif',
      fontWeight: 730,
      fontSize: String(scene.headline).length > 28 ? 44 : 54,
      lineHeight: 0.98,
      letterSpacing: -2.4,
      maxWidth: 440,
      textShadow: '0 5px 30px rgba(0,0,0,.78)'
    }}>{scene.headline}</div>
  );
}

function VoiceCaptions({segments, palette}) {
  const frame = useCurrentFrame();
  if (!Array.isArray(segments) || !segments.length) return null;
  const time = frame / 30;
  const active = segments.find((segment) => time >= segment.start - 0.04 && time <= segment.end + 0.18);
  if (!active) return null;
  const opacity = interpolate(time - active.start, [0, 0.15], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 42, right: 42, bottom: 34, display: 'flex', justifyContent: 'center', opacity}}>
      <div style={{
        maxWidth: 468,
        padding: '9px 15px 10px',
        borderRadius: 13,
        background: 'rgba(5,7,12,.6)',
        border: `1px solid ${palette.primaria}2e`,
        color: '#fffaf0',
        fontFamily: 'Instrument',
        fontWeight: 650,
        fontSize: 18,
        lineHeight: 1.22,
        textAlign: 'center',
        textShadow: '0 2px 12px rgba(0,0,0,.8)'
      }}>{active.text.trim()}</div>
    </div>
  );
}

function CutFlash({frame, palette}) {
  const opacity = cuts.slice(1, -1).reduce((acc, cut) => {
    const flash = interpolate(frame, [cut - 2, cut, cut + 4], [0, 0.28, 0], clamp);
    return Math.max(acc, flash);
  }, 0);
  return <AbsoluteFill style={{background: `linear-gradient(100deg,transparent,${palette.destaque}66,#ffffff99,transparent)`, opacity, mixBlendMode: 'screen'}} />;
}

function AudioLine({frame, envelope, palette}) {
  const item = Array.isArray(envelope) && envelope.length ? envelope[Math.min(envelope.length - 1, frame)] : {rms: 0.35};
  const level = Math.max(0.08, item.rms || 0.35);
  const points = Array.from({length: 58}, (_, i) => {
    const x = 30 + i * 8.3;
    const wave = Math.sin(i * 0.38 + frame * 0.17) * (7 + level * 28);
    return `${x},${34 + wave}`;
  }).join(' ');
  return (
    <svg width="540" height="68" viewBox="0 0 540 68" style={{position: 'absolute', left: 0, bottom: 82, opacity: 0.5, mixBlendMode: 'screen'}}>
      <polyline points={points} fill="none" stroke={palette.primaria} strokeWidth={1.5 + level * 2} strokeLinecap="round" />
    </svg>
  );
}

function voiceActiveAt(segments, time) {
  return Array.isArray(segments) && segments.some((segment) => time >= segment.start - 0.08 && time <= segment.end + 0.18);
}

export function BrutoComGuia() {
  const props = getInputProps();
  const frame = useCurrentFrame();
  const camera = cinematicCamera(frame);
  const palette = {...defaultPalette, ...(props.creativePlan?.paleta || {})};
  const scenes = props.creativePlan?.cenas || [];
  const scene = scenes[Math.min(camera.index, Math.max(0, scenes.length - 1))];
  const videoSrc = props.sourceVideo || 'imported/bruto.mp4';
  const narration = props.narration || 'generated/pulso-narracao.mp3';
  const musicDipFinal = Boolean(props.musicDipFinal);
  const segments = props.voiceSegments || [];

  return (
    <AbsoluteFill style={{background: palette.fundo, overflow: 'hidden', fontFamily: 'Instrument, sans-serif'}}>
      <style>{fontCss()}</style>
      <AbsoluteFill style={{transform: `scale(${camera.scale}) translate(${camera.x}px,${camera.y}px)`, transformOrigin: 'center'}}>
        <Html5Video src={staticFile(videoSrc)} volume={0.72} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'saturate(1.08) contrast(1.08) brightness(.94)'}} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg,rgba(4,6,10,.5),transparent 24%,transparent 58%,rgba(4,6,10,.76))'}} />
      <AbsoluteFill style={{background: `radial-gradient(circle at 78% 18%,${palette.destaque}22,transparent 34%),radial-gradient(circle at 12% 78%,${palette.secundaria}18,transparent 42%)`, mixBlendMode: 'screen'}} />
      <AbsoluteFill style={{boxShadow: 'inset 0 0 120px rgba(0,0,0,.62)'}} />
      <CutFlash frame={frame} palette={palette} />
      <div style={{position: 'absolute', left: 38, top: 48, right: 38, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#fff5df', fontSize: 13, letterSpacing: 3, fontWeight: 680, textShadow: '0 2px 14px rgba(0,0,0,.65)'}}>
        <span>{String(props.styleGuide?.identidadeCliente || props.title || 'CLIPQUICK').toUpperCase()}</span>
        <span style={{color: palette.primaria}}>CORTE IA</span>
      </div>
      <Headline scene={scene} frame={frame} palette={palette} />
      <AudioLine frame={frame} envelope={props.audioEnvelope} palette={palette} />
      <AbsoluteFill style={{backgroundImage: `url(${staticFile('grao.png')})`, opacity: 0.055, mixBlendMode: 'screen'}} />
      <MediaAudio
        src={staticFile('music/pulso.wav')}
        volume={(f) => {
          const time = f / 30;
          let base = voiceActiveAt(segments, time) ? 0.1 : 0.16;
          if (musicDipFinal) base *= 1 - (1 - Math.pow(10, -9 / 20)) * Math.min(1, Math.max(0, (f - 360) / 12));
          return base;
        }}
      />
      {props.voiceEnabled !== false && <MediaAudio src={staticFile(narration)} volume={1.0} />}
      {props.captionsEnabled !== false && <VoiceCaptions segments={segments} palette={palette} />}
    </AbsoluteFill>
  );
}
