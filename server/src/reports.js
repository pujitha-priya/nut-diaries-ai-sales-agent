import { randomUUID } from 'node:crypto';
import { db } from './db.js';
export function buildReport(date = new Date().toISOString().slice(0,10)) {
  const start = `${date} 00:00:00`, end = `${date} 23:59:59`;
  const leads = db.prepare('SELECT COUNT(*) n FROM leads WHERE created_at BETWEEN ? AND ?').get(start,end).n;
  const orders = db.prepare('SELECT COUNT(*) n, COALESCE(SUM(amount),0) revenue FROM orders WHERE created_at BETWEEN ? AND ?').get(start,end);
  const messages = db.prepare('SELECT COUNT(*) n, COALESCE(AVG(latency_ms),0) latency FROM messages WHERE created_at BETWEEN ? AND ?').get(start,end);
  const objections = db.prepare("SELECT COUNT(*) n FROM messages WHERE intent IN ('discount_objection','competitor_comparison') AND created_at BETWEEN ? AND ?").get(start,end).n;
  const handoffs = db.prepare("SELECT COUNT(*) n FROM events WHERE type='human_handoff' AND created_at BETWEEN ? AND ?").get(start,end).n;
  const optouts = db.prepare("SELECT COUNT(*) n FROM events WHERE type='opt_out' AND created_at BETWEEN ? AND ?").get(start,end).n;
  const topProducts = db.prepare(`SELECT p.name, COUNT(o.id) orders, COALESCE(SUM(o.amount),0) revenue FROM products p LEFT JOIN orders o ON p.id=o.product_id AND o.created_at BETWEEN ? AND ? GROUP BY p.id ORDER BY orders DESC,revenue DESC LIMIT 3`).all(start,end);
  const lost = db.prepare("SELECT intent,COUNT(*) count FROM messages WHERE role='user' AND intent IN ('discount_objection','competitor_comparison') AND created_at BETWEEN ? AND ? GROUP BY intent").all(start,end);
  const insights=[];
  if (leads>0 && orders.n===0) insights.push('Leads were created but no demo orders were placed today. Review product discovery and checkout friction.');
  if (objections>0) insights.push(`${objections} price or competitor objections were detected. Review pack-size positioning and ensure comparison data is available.`);
  if (handoffs>0) insights.push(`${handoffs} conversations required human attention. Review these before the next sales shift.`);
  if (optouts>0) insights.push(`${optouts} opt-outs were recorded. Confirm all scheduled follow-ups remain cancelled.`);
  if (!insights.length) insights.push('No major exception detected in the available demo data. Continue monitoring lead quality and product demand.');
  const report={date,summary:{newLeads:leads,orders:orders.n,revenue:Number(orders.revenue),messages:messages.n,averageLatencyMs:Math.round(messages.latency),objections,humanHandoffs:handoffs,optOuts:optouts},topProducts,objectionBreakdown:lost,insights,recommendations:['Prioritise qualified leads with explicit contact consent.','Review unanswered or escalated questions for knowledge-base gaps.','Compare product-level demand before changing inventory or promotions.'],note:'Synthetic/demo data only. Revenue reflects simulated orders, not collected payments.'};
  db.prepare('INSERT INTO reports (id,report_date,content) VALUES (?,?,?)').run(randomUUID(),date,JSON.stringify(report));
  return report;
}
