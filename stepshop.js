/* Household Helper: shop the order list item by item.
   Supermarkets don't let other apps fill your trolley, so this makes the next best thing quick:
   it opens one item's search in the supermarket's app or site, and when you come back it ticks that
   item off and shows the next. Loaded after family.js; uses weekBasket, loadTicks, saveTicks,
   familyShopForWeek, searchUrl, storeName and friends. */

const STEP_KEY = "hh-stepshop";
const stepState = () => { try{ return JSON.parse(sessionStorage.getItem(STEP_KEY) || "null"); }catch{ return null; } };
const saveStep = st => { try{ st ? sessionStorage.setItem(STEP_KEY, JSON.stringify(st)) : sessionStorage.removeItem(STEP_KEY); }catch{} };
// Where to see the real order total: Woolworths' trolley page, or the Coles / IGA online shop (their trolley is one tap from there)
function trolleyLink(){
  const st = typeof shopStore === "string" ? shopStore : "woolworths";
  if (st === "coles") return {url: "https://www.coles.com.au/", label: "Open Coles to see my trolley", tip: "Tap the trolley at the top of the Coles app or site."};
  if (st === "iga") return {url: "https://www.igashop.com.au/", label: "Open IGA Shop to see my trolley", tip: "Choose your IGA store, then tap the trolley."};
  return {url: "https://www.woolworths.com.au/shop/cart", label: "Open my Woolworths trolley", tip: ""};
}
const trolleyButton = (cls = "btn ghost") => { const t = trolleyLink(); return `<a class="${cls} trolleybtn" href="${t.url}" target="_blank" rel="noopener"${t.tip ? ` title="${esc(t.tip)}"` : ""}>${esc(t.label)} ↗</a>`; };
const cleanName = n => String(n).replace(/\s*\(.*?\)\s*/g, " ").replace(/^[\d.,/]+\s*(g|kg|ml|l|tbsp|tsp|cups?|x)?\s*/i, "").trim();

// Everything still to buy this week, in aisle order: the order list, then family lists, then our recipes' extras
function stepQueue(){
  const b = weekBasket(weekIdx, true); const ticks = loadTicks(b.start);
  const q = [];
  AISLE_NAMES.forEach(([a]) => b.lines.filter(l => l.aisle === a && !l.keep && !ticks[l.id]).forEach(l => q.push({key: "c:" + l.id, name: l.name, qty: `${l.packs} × ${l.pack}`, kind: "cart", id: l.id})));
  if (typeof familyShopForWeek === "function") familyShopForWeek(b.start).forEach(x => q.push({key: "f:" + x.id, name: x.name, qty: "family list", kind: "family", id: x.id}));
  b.extras.forEach((x, i) => { const key = "x:" + x.name.toLowerCase(); if (!q.some(y => y.key === key)) q.push({key, name: x.name, qty: x.for, kind: "extra"}); });
  const st = stepState() || {};
  return {start: b.start, items: q.filter(it => !(st.skipped || []).includes(it.key) && !(st.got || []).includes(it.key))};
}

// Tick an item off in the app (order list ticks, or the family list item)
async function stepTick(it, start){
  if (it.kind === "cart"){ const t = loadTicks(start); t[it.id] = 1; saveTicks(start, t); }
  if (it.kind === "family" && db){ const x = shopItems.find(i => i.id === it.id); if (x) await db.collection("shop").doc(x.id).set({...x, id: undefined, done: true}); }
}
async function stepUntick(it, start){
  if (it.kind === "cart"){ const t = loadTicks(start); delete t[it.id]; saveTicks(start, t); }
  if (it.kind === "family" && db){ const x = shopItems.find(i => i.id === it.id); if (x) await db.collection("shop").doc(x.id).set({...x, id: undefined, done: false}); }
}

function renderStep(note){
  let el = document.getElementById("stepSheet");
  const st = stepState();
  if (!st || !st.active){ if (el) el.remove(); return; }
  if (!el){ el = document.createElement("div"); el.id = "stepSheet"; el.className = "stepsheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Shop item by item"); document.body.appendChild(el); }
  const {items} = stepQueue(); const doneN = (st.got || []).length;
  const total = doneN + (st.skipped || []).length + items.length;
  if (!items.length){
    el.innerHTML = `<div class="ss-top"><b>All done!</b><button class="xbtn" data-step="close" aria-label="Close">✕</button></div>
      <p>You've been through the whole list${doneN ? `: ${doneN} item${doneN > 1 ? "s" : ""} ticked off` : ""}${(st.skipped || []).length ? `, ${st.skipped.length} skipped` : ""}. Head to the ${esc(storeName())} trolley to check out.</p>
      <div class="row">${trolleyButton("btn")}${(st.skipped || []).length ? '<button class="btn ghost" data-step="again">Go through skipped items</button>' : ""}<button class="btn ghost" data-step="close">Finish</button></div>
      ${trolleyLink().tip ? `<p class="tip">${esc(trolleyLink().tip)}</p>` : ""}`;
    return;
  }
  const it = items[0];
  el.innerHTML = `<div class="ss-top"><span class="tip">Shopping at ${esc(storeName())} · item ${doneN + (st.skipped || []).length + 1} of ${total}</span><button class="xbtn" data-step="close" aria-label="Stop">✕</button></div>
    <div class="ss-bar"><span style="width:${Math.round((doneN + (st.skipped || []).length) / Math.max(1, total) * 100)}%"></span></div>
    ${note ? `<div class="ss-note">${note}</div>` : ""}
    <div class="ss-item"><b>${esc(it.name)}</b><small>${esc(it.qty)}</small></div>
    <div class="row">
      <a class="btn ci-link ss-find" href="${searchUrl(cleanName(it.name))}" data-name="${esc(cleanName(it.name))}" data-stepfind="${esc(it.key)}" target="_blank" rel="noopener">Find at ${esc(storeName())} ↗</a>
      <button class="btn ghost" data-step="got">Already got it ✓</button>
      <button class="btn ghost" data-step="skip">Skip</button>
    </div>
    <p class="tip">Add it to your trolley there, then come back here. It ticks off and the next item shows. ${trolleyButton("linkbtn")}</p>`;
}

async function stepAdvance(key, how){
  const st = stepState(); if (!st) return;
  const {items, start} = stepQueue(); const it = items.find(x => x.key === key);
  if (!it) return renderStep();
  if (how === "got"){ await stepTick(it, start); st.got = [...(st.got || []), key]; }
  else st.skipped = [...(st.skipped || []), key];
  st.pending = null; st.last = how === "got" ? key : null; st.lastName = it.name; saveStep(st);
  if (typeof renderCosts === "function") renderCosts();
  renderStep(how === "got" ? `✓ Ticked off ${esc(it.name)}. <button class="linkbtn" data-step="undo">Undo</button>` : "");
}

document.addEventListener("click", async e => {
  const a = e.target.closest("[data-stepfind]");
  if (a){ const st = stepState(); if (st){ st.pending = a.dataset.stepfind; st.away = false; saveStep(st); } return; } // the link itself opens the search
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "stepShop"){
    saveStep({active: true, got: [], skipped: [], pending: null});
    const {items} = stepQueue();
    if (!items.length){ saveStep(null); const m = document.getElementById("cartMsg"); if (m) m.textContent = "Everything on this week's list is already ticked."; return; }
    renderStep();
  }
  const s = b.dataset.step; if (!s) return;
  const st = stepState(); const cur = stepQueue().items[0];
  if (s === "got" && cur) stepAdvance(cur.key, "got");
  if (s === "skip" && cur) stepAdvance(cur.key, "skip");
  if (s === "again" && st){ st.skipped = []; saveStep(st); renderStep(); }
  if (s === "undo" && st && st.last){
    const key = st.last; st.got = (st.got || []).filter(k => k !== key); st.last = null; saveStep(st);
    const it = stepQueue().items.find(x => x.key === key) || {key, kind: key.startsWith("c:") ? "cart" : key.startsWith("f:") ? "family" : "extra", id: key.slice(2)};
    await stepUntick(it, weekBasket(weekIdx).start);
    if (typeof renderCosts === "function") renderCosts();
    renderStep(`Put ${esc(st.lastName || "it")} back on the list.`);
  }
  if (s === "close"){ saveStep(null); renderStep(); }
});

// Coming back from the supermarket: tick the item you went to find and show the next one.
// Only if you actually left the app after tapping Find, so a stray tap doesn't tick anything.
function stepAway(){ const st = stepState(); if (st && st.pending && !st.away){ st.away = true; saveStep(st); } }
function stepReturn(){
  const st = stepState();
  if (!st || !st.active) return;
  if (st.pending && st.away) stepAdvance(st.pending, "got"); else renderStep();
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") stepAway(); else setTimeout(stepReturn, 300); });
window.addEventListener("blur", stepAway);
window.addEventListener("pagehide", stepAway);
window.addEventListener("pageshow", () => setTimeout(stepReturn, 300)); // also if the phone reloaded the app meanwhile
