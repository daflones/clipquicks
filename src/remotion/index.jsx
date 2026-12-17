import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {PulsoPro} from './PulsoPro.jsx';
import {BrutoComGuia} from './BrutoComGuia.jsx';
import {AnuncioCinematico} from './AnuncioCinematico.jsx';

const defaultProps = {
  title: 'Pulso',
  heroTreatment: 'flat',
  musicDipFinal: false,
  narration: 'generated/pulso-narracao.wav',
  voiceEnabled: true,
  styleGuide: {
    palette: 'menta-amber',
    rhythm: 'cinematico',
    captionStyle: 'alto-contraste'
  }
};

function Root() {
  return (
    <>
      <Composition
        id="AnuncioCinematico"
        component={AnuncioCinematico}
        durationInFrames={450}
        fps={30}
        width={540}
        height={960}
        defaultProps={defaultProps}
      />
      <Composition
        id="PulsoClipQuick"
        component={PulsoPro}
        durationInFrames={450}
        fps={30}
        width={540}
        height={960}
        defaultProps={defaultProps}
      />
      <Composition
        id="BrutoComGuia"
        component={BrutoComGuia}
        durationInFrames={450}
        fps={30}
        width={540}
        height={960}
        defaultProps={{...defaultProps, sourceVideo: 'imported/bruto.mp4'}}
      />
    </>
  );
}

registerRoot(Root);
