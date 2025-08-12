import React, { useEffect, useState } from 'react';
import api, { setToken } from '../api';

export default function ManagerPanel(){
  const [pending, setPending] = useState([]);
  useEffect(()=>{ const t = localStorage.getItem('token'); if (t) setToken(t); load(); },[]);

  async function load(){
    try{ const res = await api.get('/leave/pending-for-me'); setPending(res.data); } catch (err) { alert(err.response?.data?.error || err.message); }
  }

  async function act(id, action){
    const comment = prompt('Optional comment');
    try{ await api.post(`/leave/${id}/${action}`, { approver_comment: comment }); load(); } catch (err) { alert(err.response?.data?.error || err.message); }
  }

  return (
    <div style={{maxWidth:900, margin:'2rem auto'}}>
      <h2>Manager — Pending Requests</h2>
      {pending.length===0 && <p>No pending requests for your team.</p>}
      <ul>
        {pending.map(r=>(
          <li key={r.id} style={{marginBottom:12}}>
            <strong>{r.requester_name}</strong> — {r.start_date} to {r.end_date} — {r.hours_requested} hrs
            <div>
              <button onClick={()=>act(r.id,'approve')}>Approve</button>
              <button onClick={()=>act(r.id,'deny')}>Deny</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
