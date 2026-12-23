// Made-up pages whose answers follow from their own sizes. Letter is 816 x 1056 CSS px.

/** A 1x1 pixel PNG, so image cases need no file or network. */
const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAEBQIAX8wfUgAAAABJRU5ErkJggg==';

/** @param {string} body @param {string} [head] */
export const doc = (body, head = '') =>
  `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;font:16px/20px monospace}</style>${head}</head><body>${body}</body></html>`;

export const clean = doc(`
  <main style="width:100%">
    <h1>Harbour Lantern Supper</h1>
    <p>Doors open at six. Bring a jar for the soup.</p>
    <div style="position:relative;overflow:hidden;height:80px">
      <div id="blob" style="position:absolute;right:-60px;top:-20px;width:200px;height:120px;background:#fc6"></div>
      <p>Lanterns provided.</p>
    </div>
  </main>`);

export const clippedWords = doc(`
  <div id="ticket" style="width:200px;height:30px;overflow:hidden">
    <p style="margin:0">first line</p>
    <p style="margin:0">second line</p>
  </div>`);

export const clippedImage = doc(`
  <div style="position:relative;overflow:hidden;width:200px;height:100px">
    <img id="map" alt="" src="${PIXEL}" style="position:absolute;left:150px;top:0;width:100px;height:100px">
  </div>`);

/** One word no line can break: 119 characters of 20px monospace after the address stem. */
export const longAddress = doc(
  `<section><p id="site" style="font:20px monospace">https://example.org/${'lantern'.repeat(17)}</p></section>`,
);

export const wideTable = doc(
  `<table id="prices" style="width:900px;border-collapse:collapse"><tr><td style="padding:0">soup</td></tr></table>`,
);

/** A wide strip clipped by its parent does not widen the page. */
export const clippedStrip = doc(
  `<div style="width:300px;overflow:hidden"><div style="width:2000px;height:20px;background:#333"></div></div><p>short</p>`,
);

/** @param {number} height @param {string} [head] */
export const tall = (height, head) =>
  doc(`<div id="column" style="height:${height}px">menu</div>`, head);

/** Someone reading on a screen can scroll to the second line; paper cannot. */
export const scrollingBox = doc(`
  <div id="log" style="width:200px;height:30px;overflow:auto">
    <p style="margin:0">first line</p>
    <p style="margin:0">second line</p>
  </div>`);

/** Someone reading on a screen can hover for the title; paper cannot. */
export const titledEllipsis = doc(
  `<p id="blurb" title="Lantern supper on the harbour wall" style="width:100px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Lantern supper on the harbour wall</p>`,
);

/** A body that scrolls on screen still prints every sheet. */
export const scrollingBody = tall(1500, '<style>body{overflow:auto}</style>');

/** 1600px reach the paper; the 5000px inside the shut drawer do not. */
export const buriedColumn = doc(`
  <div id="drawer" style="height:100px;overflow:hidden"><div style="height:5000px">closed</div></div>
  <div id="spill" style="height:1500px">open</div>`);

export const forcedBreak = doc('<p>soup</p><p style="break-before:page">bread</p>');

/** Right-to-left pages spill past the left edge. */
export const wideRightToLeft = doc(
  '<div id="menu" style="width:900px">soup</div><p>short</p>',
  '<style>html{direction:rtl}</style>',
);

/** A wrapper that grows with its content hides nothing, so the column inside is what spills. */
export const growingWrapper = doc(
  '<div style="overflow-x:hidden"><div id="column" style="height:1500px">menu</div></div>',
);

/** Pop-up libraries append empty boxes after the content; they print nothing. */
export const emptyBoxAfterColumn = doc(
  '<div id="column" style="height:1500px">menu</div><div id="popups"><div></div></div>',
);
