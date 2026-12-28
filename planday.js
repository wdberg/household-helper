/* Household Helper: "Put on This week" for any recipe card.
   Pick a day this week or next; the recipe goes in that day's breakfast, lunch or dinner (for that day only).
   Loaded after prep.js; uses byId, dayPlan, saveDaySwap, gfText and friends. */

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
  if (d.vegplan) openVegPlan(d.vegplan);
  if (d.vegday){
    const r = byId(d.id); document.getElementById("dlg").close();
    await saveDaySwap(d.vegday, d.slot, d.slot === "dinner" ? d.id : [r.title, d.id]);
    if (typeof toast === "function") toast(`${gfText(r.title)} is on ${fmtLong(fromKey(d.vegday))} for ${d.slot}.`, 5000);
  }
});
