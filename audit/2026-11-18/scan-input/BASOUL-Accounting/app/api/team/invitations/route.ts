import { NextResponse } from "next/server";
import { getCurrentMembership } from "@/lib/current-membership";

export async function POST(request:Request){
 const{supabase,user,appUserId,membership:m}=await getCurrentMembership();
 if(!user)return NextResponse.redirect(new URL("/login",request.url));
 if(!m||!appUserId)return new NextResponse("Forbidden",{status:403});
 const{data:rr}=await supabase.from("user_roles").select("roles(code)").eq("organization_id",m.organization_id).eq("user_id",appUserId);
 const codes=(rr||[]).flatMap((r:any)=>Array.isArray(r.roles)?r.roles.map((x:any)=>x.code):[r.roles?.code]);
 if(!codes.some((c:string)=>["owner","admin"].includes(c)))return new NextResponse("Forbidden",{status:403});

 const form=await request.formData();
 const email=String(form.get("email")||"").trim().toLowerCase();
 const roleId=String(form.get("role_id")||"");
 if(!email||!roleId)return new NextResponse("Invalid invitation",{status:400});

 const{data:role}=await supabase.from("roles").select("id,code").eq("id",roleId).eq("organization_id",m.organization_id).single();
 if(!role||role.code==="owner")return new NextResponse("Invalid role",{status:400});
 if(role.code==="accountant")return new NextResponse("Accountant invitations are disabled until canonical capability mapping is approved",{status:409});
 if(!["admin","viewer"].includes(role.code))return new NextResponse("Role has no canonical invitation mapping",{status:400});

 const token=crypto.randomUUID()+crypto.randomUUID();
 const expires=new Date(Date.now()+7*24*60*60*1000).toISOString();
 const{data:invite,error}=await supabase.from("organization_invitations").insert({organization_id:m.organization_id,email,role_id:roleId,invited_by:user.id,token,status:"pending",expires_at:expires}).select("id").single();
 if(error||!invite)return new NextResponse(error?.message||"Invitation failed",{status:400});

 const{error:sendError}=await supabase.functions.invoke("send-team-invitation",{body:{invitation_id:invite.id}});
 if(sendError){
  await supabase.from("organization_invitations").update({status:"revoked"}).eq("id",invite.id);
  return new NextResponse(sendError.message,{status:400});
 }
 return NextResponse.redirect(new URL("/team?invited=1",request.url),303);
}
