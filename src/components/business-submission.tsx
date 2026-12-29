'use client';

import { FormEvent, useState } from 'react';
import { ShieldCheck, ArrowUpRight } from 'lucide-react';
import Dialog from './dialog';

type Business = { name: string; cat: string; hub: string };
const areas = ['Showground','Mungate','Mverechena','Other Domboshava'];

export default function BusinessSubmission({ business, onClose }: { business: Business | null; onClose: () => void }) {
  const [name,setName]=useState(''),[businessName,setBusinessName]=useState(''),[phone,setPhone]=useState(''),[role,setRole]=useState('owner');
  const [category,setCategory]=useState(business?.cat ?? 'Groceries & retail'),[area,setArea]=useState(business?.hub ?? 'Showground');
  const [landmark,setLandmark]=useState(''),[description,setDescription]=useState('');
  const [otp,setOtp]=useState(''),[sent,setSent]=useState(false),[token,setToken]=useState('');
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
  async function sendCode(e:FormEvent){e.preventDefault();setBusy(true);setMessage('');try{const r=await fetch('/api/auth/phone',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({phone})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Could not send verification code');setSent(true);setMessage('A verification code has been requested. Check your SMS messages.');}catch(err){setMessage(err instanceof Error?err.message:'Could not send code.');}finally{setBusy(false);}}
  async function verify(e:FormEvent){e.preventDefault();setBusy(true);setMessage('');try{const r=await fetch('/api/auth/phone',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({phone,token:otp})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Verification failed');setToken(d.access_token);setMessage('Phone verified. You can now submit the request.');}catch(err){setMessage(err instanceof Error?err.message:'Verification failed.');}finally{setBusy(false);}}
  async function submit(e:FormEvent){e.preventDefault();if(!token)return;setBusy(true);setMessage('');try{const endpoint=business?'/api/business-claims':'/api/business-suggestions';const payload=business?{business_name:business.name,category:business.cat,area:business.hub,claimant_name:name,claimant_phone:phone,claimant_role:role}:{name:businessName,category,area,phone,landmark,description};const r=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${token}`},body:JSON.stringify(payload)});const d=await r.json();if(!r.ok)throw new Error(d.error||'Submission failed');setMessage(business?'Claim submitted for review. No access is granted until an administrator approves it.':'Business suggestion submitted for review. It will not appear publicly until approved.');}catch(err){setMessage(err instanceof Error?err.message:'Submission failed.');}finally{setBusy(false);}}
  return <Dialog title={business?'Claim this listing':'Add a business'} onClose={onClose}><p>{business?`Request to manage ${business.name}. Claims are reviewed before any changes are allowed.`:'Help neighbours discover a local business. New profiles are reviewed before publication.'}</p>
  <form onSubmit={sent&&!token?verify:!sent?sendCode:submit}>
  <label>Your name<input required minLength={2} value={name} onChange={e=>setName(e.target.value)} placeholder="Full name"/></label>
  <label>Phone / WhatsApp<input required type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+263… (international format)" disabled={sent}/></label>
  {business?<label>Your role<select value={role} onChange={e=>setRole(e.target.value)}><option value="owner">Owner</option><option value="manager">Manager</option><option value="authorized_representative">Authorised representative</option></select></label>:<><label>Business name<input required minLength={2} value={businessName} onChange={e=>setBusinessName(e.target.value)} placeholder="Shop or business name"/></label><label>Category<select value={category} onChange={e=>setCategory(e.target.value)}>{['Groceries & retail','Markets & produce','Health & wellness','Agriculture','Hardware & building','Food & drink','Shopping centres','Services','Arts & crafts','Tourism & accommodation','Education & community','Other'].map(x=><option key={x}>{x}</option>)}</select></label><label>Neighbourhood<select value={area} onChange={e=>setArea(e.target.value)}>{areas.map(x=><option key={x}>{x}</option>)}</select></label><label>Landmark / location<input value={landmark} onChange={e=>setLandmark(e.target.value)} placeholder="Nearby centre, road or landmark"/></label><label>Business description<textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3} placeholder="What does this business offer?"/></label></>}
  {sent&&!token&&<label>SMS verification code<input required inputMode="numeric" value={otp} onChange={e=>setOtp(e.target.value)} placeholder="Enter the code"/></label>}
  <div className="notice"><ShieldCheck/> Phone verification is used to authenticate your account, not to certify that you own or operate a business. Claims require separate review.</div>
  <button className="button primary wide" type="submit" disabled={busy||!!message.startsWith('Claim submitted')||!!message.startsWith('Business suggestion submitted')}>{busy?'Please wait…':!sent?'Send verification code':!token?'Verify phone':'Submit for review'} <ArrowUpRight/></button>
  </form>{message&&<p role="status" aria-live="polite" style={{marginTop:14,color:message.includes('submitted')?'#236b49':'#68766c'}}>{message}</p>}</Dialog>;
}
