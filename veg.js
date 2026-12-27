/* Household Helper: vegetarian and pescatarian meals.
   One tab with every vegetarian meal, or pescatarian (vegetarian plus fish and seafood), grouped by meal,
   each with its recipe, a + Shopping list button and "Put on This week" to plan it for a day.
   Loaded after prep.js; uses all, nutOk, gfText, card helpers, addMealBtn, saveDaySwap and friends. */

let vegMode = "veg"; try{ vegMode = localStorage.getItem("hh-vegmode") || "veg"; }catch{}
const VEG_TYPES = [["dinner", "Dinners"], ["lunch", "Lunches"], ["breakfast", "Breakfasts"], ["snack", "Snacks"]];

// Vegetarian mode shows vegetarian meals; pescatarian adds fish and seafood
const vegOk = r => r.diet === "veg" || (vegMode === "fish" && r.diet === "fish");

function vegCard(r){
  const fish = r.diet === "fish";
  const note = VEG_NOTES[r.id];
  return `<article class="card vegcard">
    <h3>${esc(gfText(r.title))}</h3>
    <div class="meta">
      <span class="chip ${fish ? "frz" : "okchip"}">${fish ? "pescatarian" : "vegetarian"}</span>
      ${r.time ? `<span>${esc(r.time)}</span>` : ""}
      ${perServe(r) != null ? `<span class="cost">${money(perServe(r))}/serve</span>` : ""}
      ${r.ours ? '<span class="chip ours">Ours</span>' : ""}
    </div>
    ${note ? `<p class="tip vegnote">${esc(note)}</p>` : ""}
    <div class="foot">
      <button class="linkbtn" data-open="${esc(r.id)}">Recipe</button>
      ${addMealBtn(r.title, r.id, null, "linkbtn")}
      ${r.type !== "snack" ? `<button class="linkbtn vegplan" data-vegplan="${esc(r.id)}">Put on This week</button>` : ""}
    </div>
  </article>`;
}

function renderVeg(){
  const el = document.getElementById("vegBody"); if (!el) return;
  document.querySelectorAll("[data-vegmode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.vegmode === vegMode));
  document.getElementById("vegIntro").textContent = vegMode === "fish"
    ? "Pescatarian: vegetarian meals plus fish and seafood. No meat or chicken."
    : "Vegetarian: no meat, chicken or fish. Eggs and dairy are included.";
  const list = all().filter(r => vegOk(r) && nutOk(r));
  el.innerHTML = VEG_TYPES.map(([type, label]) => {
    const meals = list.filter(r => r.type === type)
      .sort((a, b) => (a.diet === "fish") - (b.diet === "fish") || gfText(a.title).localeCompare(gfText(b.title)));
    if (!meals.length) return "";
    return `<h3 class="veghead">${label} <span class="tip">${meals.length}</span></h3><div class="grid">${meals.map(vegCard).join("")}</div>`;
  }).join("") || `<p class="empty">No meals here yet.</p>`;
}

// Pick a day this week or next to put a meal on
function openVegPlan(id){
  const r = byId(id); if (!r) return;
  const slot = r.type === "breakfast" ? "breakfast" : r.type === "lunch" ? "lunch" : "dinner";
  const mon = thisMonday();
  const days = Array.from({length: 14}, (_, i) => mon + i * DAY_MS).filter(t => t >= todayUTC);
  document.getElementById("dlgBody").innerHTML = `<h3>Put ${esc(gfText(r.title))} on This week</h3>
    <p class="tip">Choose the day to have it for ${slot}. It swaps out whatever was planned for that day only.</p>
    <div class="swaplist">${days.map(t => {
      const w = Math.floor((t - PLAN_START) / (7 * DAY_MS)); const i = dowOf(t); const d = dayPlan(w, i);
      const now = slot === "breakfast" ? d.breakfast : slot === "lunch" ? d.lunch : d.mode === "leftovers" ? "Leftovers" : (byId(d.dinner) || {}).title || "";
      return `<button class="swapopt" data-vegday="${dkey(t)}" data-id="${esc(r.id)}" data-slot="${slot}"><b>${esc(fmtLong(t))}</b>${now ? ` <span class="tip">· now ${esc(gfText(now))}</span>` : ""}</button>`;
    }).join("")}</div>
    <div class="row"><button class="btn ghost" id="closeDlg">Close</button></div>`;
  document.getElementById("dlg").showModal();
}

document.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.vegmode){ vegMode = d.vegmode; try{ localStorage.setItem("hh-vegmode", vegMode); }catch{} renderVeg(); }
  if (d.vegplan) openVegPlan(d.vegplan);
  if (d.vegday){
    const r = byId(d.id); document.getElementById("dlg").close();
    await saveDaySwap(d.vegday, d.slot, d.slot === "dinner" ? d.id : [r.title, d.id]);
    if (typeof toast === "function") toast(`${gfText(r.title)} is on ${fmtLong(fromKey(d.vegday))} for ${d.slot}.`, 5000);
  }
});

// Redraw when recipes or the diet boxes change
{
  const baseAll = renderAll;
  renderAll = function(){ baseAll(); renderVeg(); };
}
renderVeg();
