// All attributions shown on screen. Add a line for every outside model.
import { SURVEY_HEIGHTS, SURVEY_ROOFS } from './config.js';

export const CREDITS = [
  { text: '© OpenStreetMap contributors', url: 'https://www.openstreetmap.org/copyright' },
  { text: 'Building data: USC Facilities Planning & Management' },
  // Shown only while some building actually uses the survey (see config.js)
  ...(SURVEY_HEIGHTS.length || SURVEY_ROOFS.length ? [{ text: 'Roof heights: USGS 3DEP LiDAR' }] : []),
];
