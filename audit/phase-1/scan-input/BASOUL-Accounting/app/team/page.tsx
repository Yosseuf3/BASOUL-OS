import { AppShell } from "@/components/app-shell";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { redirect } from "next/navigation";

export default async function TeamPage(){
 const locale=await getLocale();const ar=locale==="ar";
 const{supabase,user,appUserId,membership:m}=await getCurrentMembership();
 if(!user)redirect("/login");if(!m||!appUserId)redirect("/onboarding");
 const[{data:myRoles},{data:members},{data:roles},{data:invites}]=await Promise.all([
  supabase.from("user_roles").select("roles(code)").eq("organization_id",m.organization_id).eq("user_id",appUserId),
  supabase.from("organization_users").select("user_id,is_active,joined_at,user_roles(role_id,roles(code,name))").eq("organization_id",m.organization_id).order("joined_at"),
  supabase.from("roles").select("id,code,name,is_system").eq("organization_id",m.organization_id).order("name"),
  supabase.from("organization_invitations").select("id,email,status,expires_at,created_at,roles(code,name)").eq("organization_id",m.organization_id).order("created_at",{ascending:false})
 ]);
 const codes=(myRoles||[]).flatMap((r:any)=>Array.isArray(r.roles)?r.roles.map((x:any)=>x.code):[r.roles?.code]).filter(Boolean);if(!codes.some((c:string)=>["owner","admin"].includes(c)))redirect("/dashboard");
 const fieldStyle={display:"grid",gap:7,minWidth:0} as const;
 const inputStyle={width:"100%",minWidth:0} as const;
 return <AppShell><div className="pageHeading"><div><span className="eyebrow">BASOUL · ACCESS CONTROL</span><h1>{ar?"الفريق والصلاحيات":"Team & access"}</h1><p>{ar?"إدارة أعضاء مساحة العمل والأدوار والدعوات من مكان واحد.":"Manage workspace members, roles and invitations from one place."}</p></div></div>
 <section className="panel" style={{marginTop:18}}><div className="sectionHeader"><div><span className="eyebrow">INVITATIONS</span><h2>{ar?"دعوة عضو جديد":"Invite a team member"}</h2><p className="muted">{ar?"أرسل دعوة بدور محدد، مع منع منح دور المالك عبر الدعوات.":"Invite a user with a controlled role; ownership cannot be granted by invitation."}</p></div></div><form action="/api/team/invitations" method="post" style={{display:"grid",gridTemplateColumns:"minmax(220px,1.5fr) minmax(180px,1fr) auto",gap:14,alignItems:"end",marginTop:18}}><label style={fieldStyle}><span>{ar?"البريد الإلكتروني":"Email"}</span><input style={inputStyle} name="email" type="email" placeholder="name@example.com" required/></label><label style={fieldStyle}><span>{ar?"الدور":"Role"}</span><select style={inputStyle} name="role_id" required>{(roles||[]).filter((r:any)=>r.code!=="owner").map((r:any)=><option key={r.id} value={r.id}>{r.name} · {r.code}</option>)}</select></label><button className="primary" style={{minHeight:44,paddingInline:22}} type="submit">{ar?"إنشاء الدعوة":"Create invitation"}</button></form></section>
 <section className="panel" style={{marginTop:18}}><div className="sectionHeader"><div><span className="eyebrow">MEMBERS</span><h2>{ar?"أعضاء الفريق":"Team members"}</h2></div></div><div className="tableWrap"><table className="table"><thead><tr><th>{ar?"المستخدم":"User"}</th><th>{ar?"الدور":"Role"}</th><th>{ar?"الحالة":"Status"}</th><th>{ar?"تاريخ الانضمام":"Joined"}</th></tr></thead><tbody>{(members||[]).map((x:any)=>{const roleNames=(x.user_roles||[]).flatMap((ur:any)=>Array.isArray(ur.roles)?ur.roles:[ur.roles]).filter(Boolean).map((r:any)=>r.name||r.code);const current=x.user_id===appUserId;return <tr key={x.user_id}><td><strong>{current?(ar?"أنت — المستخدم الحالي":"You — current user"):`${ar?"مستخدم":"User"} ${String(x.user_id).slice(0,8)}`}</strong>{current&&<div className="muted">{ar?"عضوية الحساب النشط":"Active account membership"}</div>}</td><td>{roleNames.join(", ")||"—"}</td><td><span className="badge">{x.is_active?(ar?"نشط":"Active"):(ar?"موقوف":"Disabled")}</span></td><td>{new Date(x.joined_at).toLocaleDateString(ar?"ar-SA":"en-US")}</td></tr>})}</tbody></table></div></section>
 <section className="panel" style={{marginTop:18}}><div className="sectionHeader"><div><span className="eyebrow">PENDING ACCESS</span><h2>{ar?"الدعوات":"Invitations"}</h2></div></div><div className="tableWrap"><table className="table"><thead><tr><th>Email</th><th>{ar?"الدور":"Role"}</th><th>{ar?"الحالة":"Status"}</th><th>{ar?"تنتهي":"Expires"}</th></tr></thead><tbody>{(invites||[]).map((x:any)=><tr key={x.id}><td>{x.email}</td><td>{Array.isArray(x.roles)?x.roles[0]?.name:x.roles?.name}</td><td><span className="badge">{x.status}</span></td><td>{new Date(x.expires_at).toLocaleDateString(ar?"ar-SA":"en-US")}</td></tr>)}</tbody></table></div></section>
 <style>{`@media (max-width: 820px){form[action="/api/team/invitations"]{grid-template-columns:1fr!important;}}`}</style></AppShell>
}
