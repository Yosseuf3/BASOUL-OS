type Item={label:string;value:number;display:string};
export function FinancialSummaryChart({title,subtitle,items}:{title:string;subtitle:string;items:Item[]}){
  const max=Math.max(1,...items.map(i=>Math.abs(i.value)));
  return <section className="panel" style={{marginTop:18,padding:22,borderRadius:18}}>
    <div className="sectionHeading"><div><span className="eyebrow">BASOUL · FINANCIAL SNAPSHOT</span><h2 style={{margin:"4px 0"}}>{title}</h2><div className="muted">{subtitle}</div></div></div>
    <div style={{display:"grid",gap:14,marginTop:18}}>{items.map((item)=>{const negative=item.value<0,zero=Math.abs(item.value)<0.000001;return <div key={item.label} style={{display:"grid",gap:7}}><div style={{display:"flex",justifyContent:"space-between",gap:16,alignItems:"baseline"}}><span style={{fontSize:12,color:"#9fb0c6"}}>{item.label}</span><strong style={{fontSize:13,direction:"ltr",unicodeBidi:"isolate",color:negative?"#fb7185":undefined}}>{item.display}</strong></div><div style={{height:9,borderRadius:999,overflow:"hidden",background:"rgba(148,163,184,.09)",border:"1px solid rgba(56,178,246,.08)"}}><span style={{display:"block",height:"100%",width:zero?"0%":`${Math.max(3,Math.abs(item.value)/max*100)}%`,borderRadius:999,background:negative?"linear-gradient(90deg,#be123c,#fb7185)":"linear-gradient(90deg,#2563eb,#38b2f6,#8b5cf6)",boxShadow:negative?"0 0 18px rgba(251,113,133,.18)":"0 0 18px rgba(56,178,246,.18)"}} /></div></div>})}</div>
  </section>;
}
