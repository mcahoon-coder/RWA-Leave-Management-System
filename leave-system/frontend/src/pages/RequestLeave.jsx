import React, { useState, useEffect } from 'react';
import api, { setToken } from '../api';

export default function RequestLeave(){
  const [form,setForm] = useState({ leave_type_id:1, start_date:'', end_date:'', hours_requested:8, reason:''});
  useEffect(()=>{ const t = localStorage.getItem('token'); if (t) setToken(t); },[]);
  async function submit(e){
    e.preventDefault();
    try{
      const res = await api.post('/leave/request', form);
      alert('Requested: ' + res.data.id);
    } catch (err) { alert(err.response?.data?.error || err.message); }
  }
  return (
    <div style={{maxWidth:600, margin:'2rem auto'}}>
      <h2>Request Leave</h2>
      <form onSubmit={submit}>
        <label>Start<input type="date" value={form.start_date} onChange={e=>setForm({...form,start_date:e.target.value})} /></label>
        <label>End<input type="date" value={form.end_date} onChange={e=>setForm({...form,end_date:e.target.value})} /></label>
        <label>Hours<input type="number" value={form.hours_requested} onChange={e=>setForm({...form,hours_requested:e.target.value})} /></label>
        <label>Reason<textarea value={form.reason} onChange={e=>setForm({...form,reason:e.target.value})}></textarea></label>
        <button type="submit">Submit</button>
      </form>
    </div>
  );
}
