const express = require('express');
const router = express.Router();
const db = require('../db');
const { authMiddleware, requireRole } = require('../middleware/auth');
const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});

// create leave request
router.post('/request', authMiddleware, async (req, res) => {
  try {
    const { leave_type_id, start_date, end_date, hours_requested, reason } = req.body;
    const user_id = req.user.id;
    const q = await db.query(
      `INSERT INTO leave_requests (user_id, leave_type_id, start_date, end_date, hours_requested, status)
       VALUES ($1,$2,$3,$4,$5,'pending') RETURNING *`,
      [user_id, leave_type_id, start_date, end_date, hours_requested]
    );
    // notify manager(s)
    const mgr = await db.query('SELECT manager_id, email FROM users WHERE id=$1', [user_id]);
    const managerId = mgr.rows[0].manager_id;
    if (managerId) {
      const m = await db.query('SELECT email FROM users WHERE id=$1', [managerId]);
      if (m.rowCount) {
        transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: m.rows[0].email,
          subject: 'New leave request pending',
          text: `A leave request is pending for your review.`
        }).catch(()=>{});
      }
    }
    res.json(q.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// my requests
router.get('/mine', authMiddleware, async (req, res) => {
  try {
    const q = await db.query('SELECT * FROM leave_requests WHERE user_id=$1 ORDER BY created_at DESC', [req.user.id]);
    res.json(q.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// pending for manager
router.get('/pending-for-me', authMiddleware, requireRole('manager'), async (req, res) => {
  try {
    const team = await db.query('SELECT id FROM users WHERE manager_id=$1', [req.user.id]);
    const ids = team.rows.map(r=>r.id);
    if (ids.length === 0) return res.json([]);
    const q = await db.query("SELECT lr.*, u.full_name as requester_name FROM leave_requests lr JOIN users u ON u.id=lr.user_id WHERE lr.user_id = ANY($1) AND lr.status=$2 ORDER BY lr.created_at DESC", [ids, 'pending']);
    res.json(q.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// approve
router.post('/:id/approve', authMiddleware, requireRole('manager'), async (req, res) => {
  try {
    const id = req.params.id;
    const approver_id = req.user.id;
    const { approver_comment } = req.body;
    const reqRow = await db.query('SELECT lr.*, u.manager_id FROM leave_requests lr JOIN users u ON u.id=lr.user_id WHERE lr.id=$1', [id]);
    if (reqRow.rowCount === 0) return res.status(404).json({ error: 'Request not found' });
    const row = reqRow.rows[0];
    if (row.manager_id !== approver_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You are not the manager of this requester' });
    }
    await db.query('UPDATE leave_requests SET status=$1, approver_id=$2, approver_comment=$3, decided_at=now() WHERE id=$4', ['approved', approver_id, approver_comment || null, id]);
    await db.query('INSERT INTO leave_balance_changes (user_id, leave_type_id, change, reason) VALUES ($1,$2,$3,$4)', [row.user_id, row.leave_type_id, -Math.abs(row.hours_requested), 'Approved leave']);
    // notify requester
    const requester = await db.query('SELECT email FROM users WHERE id=$1', [row.user_id]);
    if (requester.rowCount) {
      transporter.sendMail({ from: process.env.EMAIL_USER, to: requester.rows[0].email, subject: 'Your leave was approved', text: 'Your leave has been approved.' }).catch(()=>{});
    }
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// deny
router.post('/:id/deny', authMiddleware, requireRole('manager'), async (req, res) => {
  try {
    const id = req.params.id;
    const approver_id = req.user.id;
    const { approver_comment } = req.body;
    const reqRow = await db.query('SELECT lr.*, u.manager_id FROM leave_requests lr JOIN users u ON u.id=lr.user_id WHERE lr.id=$1', [id]);
    if (reqRow.rowCount === 0) return res.status(404).json({ error: 'Request not found' });
    const row = reqRow.rows[0];
    if (row.manager_id !== approver_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You are not the manager of this requester' });
    }
    await db.query('UPDATE leave_requests SET status=$1, approver_id=$2, approver_comment=$3, decided_at=now() WHERE id=$4', ['denied', approver_id, approver_comment || null, id]);
    const requester = await db.query('SELECT email FROM users WHERE id=$1', [row.user_id]);
    if (requester.rowCount) {
      transporter.sendMail({ from: process.env.EMAIL_USER, to: requester.rows[0].email, subject: 'Your leave was denied', text: 'Your leave has been denied.' }).catch(()=>{});
    }
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
