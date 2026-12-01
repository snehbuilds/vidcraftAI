import React from 'react';
import { Composition } from 'remotion';
import { Video, VideoProps } from './Video';
import { FPS, T } from './theme';
import { TOTAL } from './data';
import { PAGE_NAME, SERIES_TRACKER } from './brand';

export const Root: React.FC = () => (
  <Composition
    id="StoryVideo"
    component={Video}
    durationInFrames={T(TOTAL)}
    fps={FPS}
    width={1080}
    height={1920}
    defaultProps={{
      pageName: PAGE_NAME,
      seriesTracker: SERIES_TRACKER,
    } as VideoProps}
  />
);
