/* Household Helper: weekend meal prep.
   Pick a prep day (Saturday or Sunday), then 2 or 3 batch-cook meals and an optional snack for the week ahead.
   Each has its recipe and a Swap button. One tap adds the ingredients to the shopping list, and the prep day
   shows on This week. Loaded after stepshop.js; uses all, byId, nutOk, gfText, IDEAS, USES, PRODUCTS, addShop and friends. */

const PREP_DEFAULT = {on: true, day: "sun", meals: 3, snack: true};
let prepCfg = {...PREP_DEFAULT};
let prepPlans = {}; // {"2026-12-07": {meals: [id, id, id], snack: [name, id], done: {...}}} keyed by the Monday of the week it feeds
let prepWeekOff = null, prepMsgText = "";

// Good for cooking ahead: leftover-friendly dinners and lunches, plus the freezer meals
const prepMealChoices = () => {
  const ids = new Set(FREEZER);
  return all().filter(r => (r.type === "dinner" || r.type === "lunch") && (r.left || ids.has(r.id)) && nutOk(r));
};
const prepSnackChoices = () => {
  const recipes = all().filter(r => r.type === "snack" && nutOk(r)).map(r => [r.title, r.id]);
  const ideas = IDEAS.snack.filter(ideaOk).filter(([t]) => /boiled eggs|bliss balls|veg sticks|popcorn|yoghurt/i.test(t)).map(([t]) => [t, ""]);
  return [...recipes, ...ideas];
};

function prepMonday(){
  if (prepWeekOff === null) prepWeekOff = 1; // the coming prep day: this weekend, for next week
  return thisMonday() + prepWeekOff * 7 * DAY_MS;
}
const prepDayFor = mon => mon - (prepCfg.day === "sat" ? 2 : 1) * DAY_MS;

// The saved plan for a week, or a suggestion that changes from week to week
function prepPlanFor(mon){
  const saved = prepPlans[dkey(mon)] || {};
  const meals = prepMealChoices(), snacks = prepSnackChoices();
  const wk = Math.round((mon - PLAN_START) / (7 * DAY_MS));
  const n = Math.max(2, Math.min(3, +prepCfg.meals || 3));
  const out = [];
  for (let i = 0; i < n; i++){
    const s = saved.meals && saved.meals[i];
    if (s && byId(s) && nutOk(byId(s))){ out.push(s); continue; }
    // suggestion: step through the list, skipping ones already chosen
    for (let j = 0; j < meals.length; j++){ const r = meals[(((wk * 3 + i + j) % meals.length) + meals.length) % meals.length]; if (r && !out.includes(r.id)){ out.push(r.id); break; } }
  }
  // A saved snack must still fit Our diet: check the recipe, or the idea with its note ("Bliss balls" can have almond meal)
  const snackOk = ([name, id]) => { const idea = IDEAS.snack.find(x => x[0] === name); return id ? byId(id) && nutOk(byId(id)) : !idea || ideaOk(idea); };
  let snack = saved.snack && snackOk(saved.snack) ? saved.snack : null;
  if (!snack && snacks.length) snack = snacks[((wk % snacks.length) + snacks.length) % snacks.length];
  return {meals: out, snack: prepCfg.snack ? snack : null, done: saved.done || {}, saved: !!prepPlans[dkey(mon)]};
}

function renderPrep(){
  const el = document.getElementById("prepBody"); if (!el) return;
  document.getElementById("prepOn").checked = !!prepCfg.on;
  document.querySelectorAll("[data-prepday]").forEach(b => b.setAttribute("aria-pressed", b.dataset.prepday === prepCfg.day));
  document.querySelectorAll("[data-prepmeals]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.prepmeals === +prepCfg.meals));
  document.getElementById("prepSnack").checked = !!prepCfg.snack;
  const mon = prepMonday(); const pd = prepDayFor(mon);
  document.getElementById("prepLabel").textContent = `Prep on ${fmtLong(pd)}`;
  document.getElementById("prepSub").textContent = `For the week of ${fmt(mon)} – ${fmt(mon + 4 * DAY_MS)}`;
  document.getElementById("prepToday").hidden = prepWeekOff === 1;
  const plan = prepPlanFor(mon);
  const card = (kind, idx, title, id, done) => {
    const r = id ? byId(id) : null;
    return `<article class="prepcard${done ? " done" : ""}">
      <div class="pc-top"><span class="mlab">${kind === "snack" ? "Snack" : `Meal ${idx + 1}`}</span>${r && r.time ? `<span class="tip">${esc(r.time)}</span>` : ""}</div>
      <b>${esc(gfText(title))}</b>
      <div class="pc-tags">${r && r.left && kind !== "snack" ? '<span class="chip">keeps for leftovers</span>' : ""}${r && FREEZER.includes(r.id) ? '<span class="chip frz">freezes well</span>' : ""}${r ? "" : dietFlag(title)}</div>
      <div class="row">
        ${r ? `<button class="linkbtn" data-open="${esc(r.id)}">Recipe</button>` : ""}
        <button class="swapbtn prepedit" data-prepswap="${kind}" data-idx="${idx}">⇄ Swap</button>
        ${addMealBtn(title, id, prepDayFor(prepMonday()))}
        <label class="prepdone"><input type="checkbox" data-prepdone="${kind}-${idx}"${done ? " checked" : ""}> Cooked &amp; packed</label>
      </div></article>`;
  };
  el.innerHTML = `<div class="prepgrid">
      ${plan.meals.map((id, i) => card("meal", i, (byId(id) || {}).title || "Choose a meal", id, plan.done[`meal-${i}`])).join("")}
      ${plan.snack ? card("snack", 0, plan.snack[0], plan.snack[1], plan.done["snack-0"]) : ""}
    </div>
    ${plan.saved ? "" : '<p class="tip">These are suggestions. Swap any of them, or keep them as they are.</p>'}
    <div class="row prepedit" style="margin-top:12px"><button class="btn" id="prepShop">Add prep ingredients to the shopping list</button><span class="tip" id="prepMsg">${prepMsgText}</span></div>
    <details class="sub-d"><summary>Meal prep tips</summary>
      <ul class="steps">
        <li>Start with whatever takes longest in the oven, then do stovetop dishes while it cooks.</li>
        <li>Cool food quickly and get it into the fridge within 2 hours. Most cooked meals keep 3–4 days in the fridge; freeze anything for later in the week.</li>
        <li>Label containers with the meal and the date.</li>
        <li>To put a prepped meal on a night, use <strong>Swap dinner</strong> or <strong>Swap lunch</strong> on This week.</li>
      </ul></details>`;
}

// Add a prep meal or snack to the This week day card for the prep day
function prepRowHtml(t){
  if (!prepCfg.on) return "";
  const mon = t + (prepCfg.day === "sat" ? 2 : 1) * DAY_MS;
  if (dowOf(mon) !== 0 || prepDayFor(mon) !== t) return "";
  const plan = prepPlanFor(mon);
  const names = plan.meals.map(id => gfText((byId(id) || {}).title || "")).filter(Boolean).concat(plan.snack ? [gfText(plan.snack[0])] : []);
  return `<div class="mrow"><span class="mlab">Meal prep</span><div class="dinner"><span>${esc(names.join(" · "))}</span><button class="linkbtn" data-view="prep">Prep plan</button></div></div>`;
}

async function savePrep(mon, changes){
  const key = dkey(mon); const plan = prepPlanFor(mon);
  const cur = {meals: plan.meals, snack: plan.snack, done: plan.done, ...(prepPlans[key] || {}), ...changes};
  prepPlans = {...prepPlans, [key]: cur};
  renderPrep(); if (typeof renderWeek === "function") renderWeek();
  if (db) try{ await db.doc("prep/" + key).set(cur); }catch{}
}
async function savePrepCfg(changes){
  prepCfg = {...prepCfg, ...changes};
  renderPrep(); if (typeof renderWeek === "function") renderWeek();
  if (db) try{ await db.doc("settings/prep").set(prepCfg); }catch{}
}

function openPrepSwap(kind, idx){
  const mon = prepMonday(); const plan = prepPlanFor(mon);
  const curTitle = kind === "snack" ? (plan.snack || [""])[0] : (byId(plan.meals[idx]) || {}).title || "";
  const choices = kind === "snack" ? prepSnackChoices() : prepMealChoices().filter(r => r.id === plan.meals[idx] || !plan.meals.includes(r.id)).map(r => [r.title, r.id]);
  document.getElementById("dlgBody").innerHTML = `<h3>Swap ${kind === "snack" ? "the snack" : `meal ${+idx + 1}`}</h3>
    <p class="tip">${kind === "snack" ? "Snacks that keep well for the week." : "Meals that keep well in the fridge or freezer."}${curTitle ? ` Now: <strong>${esc(gfText(curTitle))}</strong>` : ""}</p>
    <div class="swaplist">${choices.map(([title, id]) => `<button class="swapopt${gfText(title) === gfText(curTitle) ? " cur" : ""}" data-preppick="${kind}" data-idx="${idx}" data-id="${esc(id)}" data-name="${esc(title)}">${esc(gfText(title))}</button>`).join("")}</div>
    ${kind === "snack" ? `<form class="padd" data-prepown="1"><input name="own" maxlength="80" placeholder="Or type your own, e.g. Cheese & crackers" aria-label="Your own snack"><button class="btn" type="submit">Use</button></form>` : ""}
    <div class="row"><button class="btn ghost" id="closeDlg">Close</button></div>`;
  document.getElementById("dlg").showModal();
}

document.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (b.id === "prepPrev"){ prepWeekOff--; prepMsgText = ""; renderPrep(); }
  if (b.id === "prepNext"){ prepWeekOff++; prepMsgText = ""; renderPrep(); }
  if (b.id === "prepToday"){ prepWeekOff = null; prepMsgText = ""; renderPrep(); }
  if (d.prepday) savePrepCfg({day: d.prepday});
  if (d.prepmeals) savePrepCfg({meals: +d.prepmeals});
  if (d.prepswap) openPrepSwap(d.prepswap, +d.idx);
  if (d.preppick){
    document.getElementById("dlg").close();
    const mon = prepMonday(); const plan = prepPlanFor(mon);
    if (d.preppick === "snack") await savePrep(mon, {snack: [d.name, d.id]});
    else { const meals = plan.meals.slice(); meals[+d.idx] = d.id; await savePrep(mon, {meals}); }
  }
  if (b.id === "prepShop"){
    const msg = document.getElementById("prepMsg");
    if (!db){ msg.textContent = "This browser can't save."; return; }
    const mon = prepMonday(); const plan = prepPlanFor(mon);
    const shopWeek = dkey(mondayOf(prepDayFor(mon))); // you shop before the prep day
    const have = new Set(shopItems.filter(x => x.week === shopWeek).map(x => x.name.toLowerCase()));
    const lines = [];
    const ingOf = r => USES[r.id] ? Object.keys(USES[r.id]).map(p => PRODUCTS[p][0]) : (Array.isArray(r.ingredients) ? r.ingredients : String(r.ingredients || "").split("\n")).map(x => x.trim()).filter(Boolean).map(dietLine);
    plan.meals.forEach(id => { const r = byId(id); if (r) ingOf(r).forEach(x => lines.push(`${gfText(x)} (prep: ${gfText(r.title)})`)); });
    if (plan.snack){ const r = plan.snack[1] && byId(plan.snack[1]); (r ? ingOf(r) : [plan.snack[0]]).forEach(x => lines.push(`${gfText(x)} (prep snack)`)); }
    const add = [...new Set(lines)].filter(x => !have.has(x.toLowerCase()));
    b.disabled = true;
    for (const x of add) await addShop(x, "all", shopWeek);
    b.disabled = false;
    prepMsgText = add.length ? `Added ${add.length} item${add.length > 1 ? "s" : ""} to Everyone's shopping list for the week of ${esc(fmt(mondayOf(prepDayFor(mon))))}. Built-in recipes count each pack once; tick off anything already in the cupboard.` : "Everything is already on the shopping list.";
    const m2 = document.getElementById("prepMsg"); if (m2) m2.innerHTML = prepMsgText;
  }
});
document.addEventListener("change", async e => {
  const c = e.target;
  if (c.id === "prepOn") savePrepCfg({on: c.checked});
  if (c.id === "prepSnack") savePrepCfg({snack: c.checked});
  if (c.dataset && c.dataset.prepdone){ const mon = prepMonday(); const plan = prepPlanFor(mon); await savePrep(mon, {done: {...plan.done, [c.dataset.prepdone]: c.checked}}); }
});
document.addEventListener("submit", async e => {
  if (!e.target.dataset.prepown) return;
  e.preventDefault();
  const v = String(new FormData(e.target).get("own") || "").trim().slice(0, 80); if (!v) return;
  document.getElementById("dlg").close();
  await savePrep(prepMonday(), {snack: [v, ""]});
});

(() => {
  renderPrep();
  document.addEventListener("hh-newday", e => { if (e.detail.weeks) prepWeekOff = null; renderPrep(); });
  if (!db) return;
  db.doc("settings/prep").onSnapshot(s => { prepCfg = {...PREP_DEFAULT, ...(s.exists ? s.data() : {})}; renderPrep(); if (typeof renderWeek === "function") renderWeek(); });
  db.collection("prep").onSnapshot(s => { prepPlans = {}; s.docs.forEach(x => prepPlans[x.id] = x.data()); renderPrep(); if (typeof renderWeek === "function") renderWeek(); });
})();
