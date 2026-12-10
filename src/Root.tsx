import React from 'react';
import {Composition} from 'remotion';
import {Showcase, TOTAL_FRAMES, FPS} from './Showcase';
import {FaceLab, FACELAB_SHEETS} from './FaceLab';
import {Episode, timeline, epFps, validateStoryboard} from './episode';
import type {Storyboard} from './episode';
import demo from '../episodes/demo.json';
import bnDemo from '../episodes/bn-demo.json';
import itDemo from '../episodes/it-demo.json';
import itCast from '../episodes/it-cast.json';
import itV6 from '../episodes/it-v6.json';
import itV7 from '../episodes/it-v7.json';
import itV8 from '../episodes/it-v8.json';
import itV9 from '../episodes/it-v9.json';
import itV10 from '../episodes/it-v10.json';
import itV11 from '../episodes/it-v11.json';
import itV12 from '../episodes/it-v12.json';
import itV13 from '../episodes/it-v13.json';
import itV14 from '../episodes/it-v14.json';
import itV15 from '../episodes/it-v15.json';
import nico7 from '../episodes/nico-7-giorni.json';
import nicoPreview from '../episodes/nico-preview.json';

/**
 * Add a video = drop `episodes/<name>.json` (see scripts/storyboard-from-transcript.mjs) and register it here.
 * Props are editable live in Remotion Studio (the storyboard is the composition's `sb` prop).
 */
const EPISODES: Record<string, Storyboard> = {demo: demo as unknown as Storyboard, 'bn-demo': bnDemo as unknown as Storyboard, 'it-demo': itDemo as unknown as Storyboard, 'it-cast': itCast as unknown as Storyboard, 'it-v6': itV6 as unknown as Storyboard, 'it-v7': itV7 as unknown as Storyboard, 'it-v8': itV8 as unknown as Storyboard, 'it-v9': itV9 as unknown as Storyboard, 'it-v10': itV10 as unknown as Storyboard, 'it-v11': itV11 as unknown as Storyboard, 'it-v12': itV12 as unknown as Storyboard, 'it-v13': itV13 as unknown as Storyboard, 'it-v14': itV14 as unknown as Storyboard, 'it-v15': itV15 as unknown as Storyboard, 'nico-7-giorni': nico7 as unknown as Storyboard, 'nico-preview': nicoPreview as unknown as Storyboard};
// surface authoring mistakes in the terminal/Studio the moment the project loads (not 40 minutes into a render)
for (const [id, sb] of Object.entries(EPISODES)) for (const i of validateStoryboard(sb)) console[i.sev === 'error' ? 'error' : 'warn'](`[episode ${id}] beat ${i.beat ?? '-'}: ${i.msg}`);

export const Root: React.FC = () => (
  <>
    <Composition id="FaceLab" component={FaceLab} durationInFrames={FACELAB_SHEETS} fps={30} width={1920} height={1080} />
    <Composition id="Showcase" component={Showcase} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
    {Object.entries(EPISODES).map(([id, sb]) => (
      <Composition
        key={id}
        id={`Episode-${id}`}
        component={Episode}
        defaultProps={{sb}}
        durationInFrames={Math.max(1, timeline(sb).total)}
        fps={epFps(sb)}
        width={1920}
        height={1080}
      />
    ))}
  </>
);
