// סולם אחד לכל תצוגות הניתוח: מחשוך למואר, 10 מדרגות, בלי שחור מלא.
(function (root) {
  'use strict';
  const DL = root.DL || (root.DL = {});
  const RAMP = ['#2F211A', '#3F2D22', '#543B2B', '#8E3A6E', '#C438A6', '#F037B0', '#DA6F8C', '#C69C6A', '#E3C983', '#F8EC8C'];
  const RGB = RAMP.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const step = t => Math.max(0, Math.min(RAMP.length - 1, Math.floor(t * RAMP.length)));
  DL.colors = { ramp: RAMP, ink: RAMP[0], hex: t => RAMP[step(t)], rgb: t => RGB[step(t)] };
})(window);
