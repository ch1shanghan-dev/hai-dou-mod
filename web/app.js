(function () {
  "use strict";
  const D = window.CATALOG_DATA || { items: [] };
  const KEY = "haidou_works_v1";
  const DEFAULT_CITIES = [
    ["piltover","皮城科技","地区",18],["zaun","祖安臭水","地区",18],["bilgewater","比尔吉沃特","地区",14],
    ["kda","K/DA","主题",10],["warden_college","战争学院","组织",10],["demacia","德玛西亚","地区",8],
    ["noxus","诺克萨斯","地区",8],["ionia","艾欧尼亚","地区",8],["freljord","弗雷尔卓德","地区",6],
    ["shadow_isles","暗影岛","地区",5],["shurima","恕瑞玛","地区",5],["targon","巨神峰","地区",4],
    ["bandle_city","班德尔城","地区",3],["void","虚空之地","地区",2],["ixtal","以绪塔尔","地区",2],
    ["purified_prison","净水监狱","彩蛋",1]
  ].map(([id,name,type,weight]) => ({ id,name,type,weight,note:"",image:"",effect:"",egg:id==="purified_prison" }));

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "{}");
      return { effects: s.effects || {}, cities: s.cities || JSON.parse(JSON.stringify(DEFAULT_CITIES)) };
    } catch (e) { return { effects:{}, cities:JSON.parse(JSON.stringify(DEFAULT_CITIES)) }; }
  }
  let S = load(), commit = null, shown = 40;
  const qHex = { q:"", rarity:"all", side:"all" }, qCity = { q:"" };

  function save(){ localStorage.setItem(KEY, JSON.stringify(S)); }
  function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function toast(m){ const t=document.getElementById("toast"); t.textContent=m; t.classList.add("show"); clearTimeout(t._t); t._t=setTimeout(()=>t.classList.remove("show"),1500); }
  function eff(id){ return S.effects[id] || { text:"", status:"" }; }

  function open(kicker,title,html,fn){
    document.getElementById("dkicker").textContent=kicker;
    document.getElementById("dtitle").textContent=title;
    document.getElementById("dbody").innerHTML=html;
    commit=fn;
    document.getElementById("drawer").classList.add("show");
    document.getElementById("mask").classList.add("show");
  }
  function close(){ document.getElementById("drawer").classList.remove("show"); document.getElementById("mask").classList.remove("show"); commit=null; }
  document.getElementById("dx").onclick=close;
  document.getElementById("mask").onclick=close;
  document.getElementById("dcancel").onclick=close;
  document.getElementById("dsave").onclick=()=>{ if(commit)commit(); save(); close(); };

  function filtered(){
    return D.items.filter(x=>{
      if(qHex.rarity!=="all" && x.rarity!==qHex.rarity) return false;
      if(qHex.side!=="all" && x.side!==qHex.side) return false;
      if(qHex.q){ const q=qHex.q.toLowerCase(); if(![x.name,x.id,x.description,x.tag].some(v=>String(v||"").toLowerCase().includes(q))) return false; }
      return true;
    });
  }
  function renderHex(){
    const list=filtered();
    const slice=list.slice(0,shown);
    document.getElementById("hexList").innerHTML = slice.length ? slice.map(x=>{
      const e=eff(x.id);
      return '<div class="row" data-id="'+esc(x.id)+'">'+
        '<span class="rar '+x.rarity+'">'+({silver:"白银",gold:"黄金",prismatic:"棱彩"}[x.rarity]||x.rarity)+'</span>'+
        '<div class="main"><div class="name">'+esc(x.name)+'</div><div class="desc">'+esc(x.description)+'</div></div>'+
        '<span class="meta">'+esc(x.tag||"")+(x.pool?" · "+esc(x.pool):"")+'</span>'+
        '<span class="eff'+(e.text?" set":"")+'">'+(e.text?esc(e.text):(e.status||"点击填写"))+'</span></div>';
    }).join("") + (list.length>shown?'<div class="more"><button class="mini" id="moreBtn">显示更多（还有 '+(list.length-shown)+' 项）</button></div>':'') : '<div class="empty">没有匹配项</div>';
    document.getElementById("hexShown").textContent = list.length+" 项";
    document.getElementById("hexCount").textContent = Object.values(S.effects).filter(e=>e.text).length;
    document.querySelectorAll("#hexList .row").forEach(r=>r.onclick=()=>openHex(r.dataset.id));
    const m=document.getElementById("moreBtn"); if(m) m.onclick=()=>{shown+=60;renderHex();};
  }
  function openHex(id){
    const x=D.items.find(v=>v.id===id); if(!x)return;
    const e=eff(id);
    open(x.rarity+" · "+x.side, x.name,
      '<div class="hint">原版资料只读：名称、稀有度、描述来自原版中文文案，不得改动。</div>'+
      '<div class="fld"><label>原版描述</label><textarea readonly>'+esc(x.description)+'</textarea></div>'+
      '<div class="fld"><label>海斗符文效果</label><textarea id="fText" placeholder="用无名杀技能语言描述这个海克斯的效果">'+esc(e.text)+'</textarea></div>'+
      '<div class="fld"><label>状态</label><select id="fStatus">'+
        ["待填写","设计中","已定稿","已实现","暂不做"].map(s=>'<option'+(e.status===s?" selected":"")+'>'+s+'</option>').join("")+'</select></div>',
      ()=>{ S.effects[id]={ text:document.getElementById("fText").value, status:document.getElementById("fStatus").value }; renderHex(); toast("已保存："+x.name); });
  }

  function renderCity(){
    const list=S.cities.filter(c=>!qCity.q || (c.name+c.id+c.type).toLowerCase().includes(qCity.q.toLowerCase()));
    const total=S.cities.reduce((s,c)=>s+(Number(c.weight)||0),0);
    document.getElementById("cityList").innerHTML = list.length ? list.map(c=>{
      const pct=total?((Number(c.weight)||0)/total*100).toFixed(1):"0.0";
      return '<div class="row" data-id="'+esc(c.id)+'">'+
        '<span class="city-name">'+esc(c.name)+'</span><span class="meta">'+esc(c.type)+'</span>'+
        '<span class="weight">权重 '+esc(c.weight)+' · '+pct+'%</span>'+
        '<span class="eff-city eff'+(c.effect?" set":"")+'">'+(c.effect?esc(c.effect):(c.note||"点击填写"))+'</span></div>';
    }).join("") : '<div class="empty">没有匹配项</div>';
    document.getElementById("cityShown").textContent = list.length+" 个 · 权重合计 "+total;
    document.getElementById("cityCount").textContent = list.length;
    document.querySelectorAll("#cityList .row").forEach(r=>r.onclick=()=>openCity(r.dataset.id));
  }
  function openCity(id){
    const i=S.cities.findIndex(c=>c.id===id), c=S.cities[i]; if(!c)return;
    const built=DEFAULT_CITIES.some(d=>d.id===c.id);
    open(c.type+(c.egg?" · 彩蛋":""), c.name,
      '<div class="fld"><label>名称</label><input id="cName" value="'+esc(c.name)+'"></div>'+
      '<div class="fld"><label>类型</label><input id="cType" value="'+esc(c.type)+'"></div>'+
      '<div class="fld"><label>备注</label><input id="cNote" value="'+esc(c.note||"")+'"></div>'+
      '<div class="fld"><label>随机权重</label><input id="cWeight" type="number" min="0" value="'+esc(c.weight)+'"></div>'+
      '<div class="fld"><label>背景图路径（后续提供）</label><input id="cImage" value="'+esc(c.image||"")+'" placeholder="assets/cities/xxx.webp"></div>'+
      '<div class="fld"><label>城邦效果</label><textarea id="cEffect" placeholder="开始 / 每轮 / 死亡时触发什么">'+esc(c.effect||"")+'</textarea></div>'+
      (c.egg?'<div class="hint">彩蛋：权重请保持极低，触发后等同关闭扩展海克斯逻辑。</div>':'')+
      (built?'':'<div class="fld"><button class="del" id="cDel">删除此城邦</button></div>'),
      ()=>{ c.name=document.getElementById("cName").value||c.name; c.type=document.getElementById("cType").value; c.note=document.getElementById("cNote").value; c.weight=Number(document.getElementById("cWeight").value)||0; c.image=document.getElementById("cImage").value; c.effect=document.getElementById("cEffect").value; renderCity(); toast("已保存："+c.name); });
    const del=document.getElementById("cDel"); if(del) del.onclick=()=>{ S.cities.splice(i,1); save(); renderCity(); close(); toast("已删除"); };
  }
  document.getElementById("btnAddCity").onclick=()=>{
    const c={ id:"custom_"+Date.now(), name:"新城邦", type:"地区", weight:5, note:"", image:"", effect:"" };
    S.cities.push(c); save(); renderCity(); openCity(c.id);
  };

  document.querySelectorAll(".tab").forEach(t=>t.onclick=()=>{
    document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===t));
    document.getElementById("pane-hex").hidden = t.dataset.tab!=="hex";
    document.getElementById("pane-city").hidden = t.dataset.tab!=="city";
  });
  document.getElementById("hexQ").oninput=e=>{qHex.q=e.target.value.trim();shown=40;renderHex();};
  document.getElementById("cityQ").oninput=e=>{qCity.q=e.target.value.trim();renderCity();};
  document.getElementById("hexRarity").onclick=e=>{const b=e.target.closest(".f");if(!b)return;document.querySelectorAll("#hexRarity .f").forEach(x=>x.classList.remove("active"));b.classList.add("active");qHex.rarity=b.dataset.v;shown=40;renderHex();};
  document.getElementById("hexSide").onclick=e=>{const b=e.target.closest(".f");if(!b)return;document.querySelectorAll("#hexSide .f").forEach(x=>x.classList.remove("active"));b.classList.add("active");qHex.side=b.dataset.v;shown=40;renderHex();};

  document.getElementById("btnExport").onclick=()=>{
    const blob=new Blob([JSON.stringify({format:"haidou-works",version:1,...S},null,2)],{type:"application/json"});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="海斗符文-填写结果.json"; a.click(); URL.revokeObjectURL(a.href); toast("已导出");
  };
  document.getElementById("btnImport").onclick=()=>document.getElementById("importFile").click();
  document.getElementById("importFile").onchange=e=>{
    const f=e.target.files[0]; if(!f)return; const r=new FileReader();
    r.onload=()=>{ try{ const d=JSON.parse(r.result); if(d.format!=="haidou-works")throw Error("格式不符"); S={effects:d.effects||{},cities:d.cities||S.cities}; save(); renderHex(); renderCity(); toast("已导入"); }catch(err){alert("导入失败："+err.message);} };
    r.readAsText(f);
  };

  renderHex(); renderCity();
})();
