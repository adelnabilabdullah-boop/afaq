import { auth, SUPER_ADMIN_EMAIL } from "../config/firebase.js?v=34";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const KEY = "afaq_design_preferences_v1";
const presets = {
  emerald: { accent: "#0b766e", accent2: "#155e75", ink: "#12232c", paper: "#f2f5f6" },
  blue: { accent: "#2457a6", accent2: "#183d70", ink: "#15243a", paper: "#f2f5fa" },
  violet: { accent: "#6941a5", accent2: "#493078", ink: "#261d36", paper: "#f6f3fa" },
  graphite: { accent: "#34434a", accent2: "#1e3038", ink: "#182329", paper: "#f1f3f4" }
};
const defaults = { theme: "emerald", density: "comfortable", tiles: "auto", banner: "large", dock: "full" };
let settings = read();
function read(){ try{return {...defaults,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch(_){return {...defaults}} }
function apply(){
  const p=presets[settings.theme]||presets.emerald;
  let style=document.getElementById("afaqAdminDesignOverrides");
  if(!style){style=document.createElement("style");style.id="afaqAdminDesignOverrides";document.head.appendChild(style)}
  style.textContent=`:root{--afaq-accent:${p.accent};--afaq-accent-2:${p.accent2};--afaq-ink:${p.ink};--afaq-paper:${p.paper}} .btn-primary,.btn-gold,.btn-success{background:${p.accent}!important;border-color:${p.accent}!important}.home-block-title:before{background:${p.accent}!important}.nav-item.active{color:${p.accent}!important;background:${p.accent}16!important} ${settings.density==="compact"?`.home-tile-btn{min-height:88px!important;padding:10px!important}.home-tile-icon{width:40px!important;height:40px!important;min-width:40px!important}.home-block{margin-bottom:20px!important}.main-content{padding-top:14px!important}`:""} ${settings.tiles==="3"?`.home-tiles-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}`:settings.tiles==="4"?`.home-tiles-grid{grid-template-columns:repeat(4,minmax(0,1fr))!important}`:""} ${settings.banner==="short"?`.afaq-banner-slide{min-height:190px!important}`:settings.banner==="tall"?`.afaq-banner-slide{min-height:clamp(280px,36vw,410px)!important}`:""} ${settings.dock==="pill"?`.bottom-nav{left:12px!important;right:12px!important;width:auto!important;bottom:10px!important;border:1px solid #e2e9ea!important;border-radius:19px!important;padding-bottom:8px!important}`:""}`;
  document.documentElement.dataset.afaqDesign=settings.theme;
}
function ensurePanel(){
  if(document.getElementById("afaqDesignPanel"))return;
  const panel=document.createElement("div");panel.id="afaqDesignPanel";panel.className="afaq-design-panel";
  panel.innerHTML=`<div class="afaq-design-box" role="dialog" aria-modal="true" aria-labelledby="afaqDesignTitle"><h2 id="afaqDesignTitle">🎨 تحكم في مظهر آفاق</h2><div class="afaq-design-note">إعدادات شكلية للمعاينة على هذا المتصفح فقط. لا تغيّر بيانات الموقع أو وظائفه، ولا تُعمّم الإعدادات على الزوار الآخرين.</div>
  <div class="afaq-design-field"><label for="afaqThemeChoice">هوية الألوان</label><select id="afaqThemeChoice"><option value="emerald">زمردي عصري</option><option value="blue">أزرق احترافي</option><option value="violet">بنفسجي أنيق</option><option value="graphite">فحمي هادئ</option></select></div>
  <div class="afaq-design-field"><label for="afaqDensityChoice">كثافة الواجهة</label><select id="afaqDensityChoice"><option value="comfortable">مريحة ومساحات واسعة</option><option value="compact">مضغوطة</option></select></div>
  <div class="afaq-design-field"><label for="afaqTilesChoice">عدد أعمدة الأقسام السريعة</label><select id="afaqTilesChoice"><option value="auto">تلقائي حسب الشاشة</option><option value="2">عمودان</option><option value="3">ثلاثة أعمدة</option><option value="4">أربعة أعمدة</option></select></div>
  <div class="afaq-design-field"><label for="afaqBannerChoice">ارتفاع البنر الرئيسي</label><select id="afaqBannerChoice"><option value="large">كبير</option><option value="short">قصير</option><option value="tall">بارز</option></select></div>
  <div class="afaq-design-field"><label for="afaqDockChoice">شكل شريط التنقل السفلي</label><select id="afaqDockChoice"><option value="full">شريط كامل بعرض الشاشة</option><option value="pill">شريط عائم</option></select></div>
  <div class="afaq-design-actions"><button class="afaq-design-reset" id="afaqDesignReset">استعادة الافتراضي</button><button class="afaq-design-save" id="afaqDesignSave">حفظ المعاينة</button></div></div>`;
  panel.addEventListener("click",e=>{if(e.target===panel)panel.classList.remove("open")});document.body.appendChild(panel);
  const fields={theme:"afaqThemeChoice",density:"afaqDensityChoice",tiles:"afaqTilesChoice",banner:"afaqBannerChoice",dock:"afaqDockChoice"};
  Object.entries(fields).forEach(([key,id])=>{const el=document.getElementById(id);el.value=settings[key];el.addEventListener("change",()=>{settings[key]=el.value;apply()})});
  document.getElementById("afaqDesignSave").addEventListener("click",()=>{localStorage.setItem(KEY,JSON.stringify(settings));apply();panel.classList.remove("open");window.AfaqUX?.showToast?.("تم حفظ إعدادات المعاينة على هذا الجهاز")});
  document.getElementById("afaqDesignReset").addEventListener("click",()=>{settings={...defaults};Object.entries(fields).forEach(([k,id])=>document.getElementById(id).value=settings[k]);localStorage.removeItem(KEY);apply()});
}
function addButton(){
  if(document.getElementById("btnAfaqDesignAdmin"))return;
  const actions=document.querySelector(".top-actions");if(!actions)return;
  const btn=document.createElement("button");btn.id="btnAfaqDesignAdmin";btn.type="button";btn.className="icon-btn";btn.textContent="🎨 التصميم";btn.title="إعدادات مظهر آفاق";
  btn.addEventListener("click",()=>{ensurePanel();document.getElementById("afaqDesignPanel").classList.add("open")});actions.appendChild(btn);
}
onAuthStateChanged(auth,user=>{
  const isSuper=!!user?.email&&user.email.toLowerCase().trim()===String(SUPER_ADMIN_EMAIL||"").toLowerCase().trim();
  if(isSuper){addButton();apply()}else document.getElementById("btnAfaqDesignAdmin")?.remove();
});
window.addEventListener("storage",e=>{if(e.key===KEY){settings=read();apply()}});
