/* Household Helper: colour picker.
   Choose a colour scheme (or your own colour) and Auto, Light or Dark. Saved on this phone only,
   so each person can have their own. The schemes and hhApplyTheme are in the page's <head>. */

function saveThemePrefs(changes){
  const t = {...hhThemePrefs(), ...changes};
  try{ localStorage.setItem("hh-theme", JSON.stringify(t)); }catch{}
  hhApplyTheme();
  renderColourPicker();
}

function renderColourPicker(){
  const el = document.getElementById("colourBody"); if (!el) return;
  const t = hhThemePrefs(); const cur = t.scheme || "garden"; const mode = t.mode || "auto";
  const dot = sc => `<span class="sw" aria-hidden="true"><i style="background:${sc.light.accent}"></i><i style="background:${sc.light.soft}"></i><i style="background:${sc.dark.accent}"></i></span>`;
  el.innerHTML = `
    <div class="mlab">Light or dark</div>
    <div class="filters seg">${[["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]].map(([k, l]) => `<button data-thememode="${k}" aria-pressed="${k === mode}">${l}</button>`).join("")}</div>
    <p class="tip">Auto follows your phone's setting.</p>
    <div class="mlab" style="margin-top:12px">Colour scheme</div>
    <div class="swatches">${Object.entries(HH_SCHEMES).map(([k, sc]) => `<button class="swatch" data-scheme="${k}" aria-pressed="${k === cur}">${dot(sc)}${esc(sc.name)}</button>`).join("")}</div>
    <div class="mlab" style="margin-top:12px">Or your own colour</div>
    <div class="owncolour">
      <input type="color" id="ownColour" value="${/^#[0-9a-f]{6}$/i.test(t.custom || "") ? t.custom : "#2f7a45"}" aria-label="Pick your own colour">
      <button class="btn ${cur === "custom" ? "" : "ghost"} sm" id="useOwnColour">${cur === "custom" ? "✓ Using your colour" : "Use this colour"}</button>
    </div>
    <p class="tip">Saved on this phone only, so everyone in the family can choose their own.</p>
    <div class="row"><button class="btn ghost" id="themeReset">Back to the original</button><button class="btn" id="closeDlg">Done</button></div>`;
}

function openColourPicker(){
  document.getElementById("dlgBody").innerHTML = `<h3>Colours</h3><div id="colourBody"></div>`;
  renderColourPicker();
  document.getElementById("dlg").showModal();
}

document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "colourBtn") openColourPicker();
  if (b.dataset.thememode) saveThemePrefs({mode: b.dataset.thememode});
  if (b.dataset.scheme) saveThemePrefs({scheme: b.dataset.scheme});
  if (b.id === "useOwnColour") saveThemePrefs({scheme: "custom", custom: document.getElementById("ownColour").value});
  if (b.id === "themeReset") saveThemePrefs({scheme: "garden", mode: "auto", custom: undefined});
});
// Dragging the colour wheel previews it straight away
document.addEventListener("input", e => { if (e.target.id === "ownColour") saveThemePrefs({scheme: "custom", custom: e.target.value}); });
