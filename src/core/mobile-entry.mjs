// Each startup stage has its own animation frame, so WebKit can present and release transient work.
export function mobileEntryPhase(frames){return frames===0?"initial-render":frames===1?"locality-stream":frames===2?"locality-render":"simulation";}
export function deferredEntryReady(frames,elapsed){return frames>=12&&elapsed>=1.5;}
