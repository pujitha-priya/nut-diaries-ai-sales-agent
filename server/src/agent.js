import { randomUUID } from 'node:crypto';
import { db } from './db.js';

const money = n => `₹${Number(n).toFixed(0)}`;
export function detectIntent(text) {
  const t = text.toLowerCase();
  if (/stop|unsubscribe|do not contact|don't contact|no more message/.test(t)) return 'opt_out';
  if (/human|person|representative|agent please|talk to someone/.test(t)) return 'human_handoff';
  if (/discount|coupon|less price|cheaper|negotiate/.test(t)) return 'discount_objection';
  if (/competitor|compared? to|versus|\bvs\b|other brand/.test(t)) return 'competitor_comparison';
  if (/buy|order|checkout|purchase|add to cart/.test(t)) return 'purchase';
  if (/price|cost|how much|₹|rs\.?/.test(t)) return 'pricing';
  if (/recommend|suggest|which|best for|looking for|need/.test(t)) return 'recommendation';
  if (/ingredient|benefit|nutrition|what is|contains/.test(t)) return 'product_question';
  if (/delivery|shipping|when.*arrive/.test(t)) return 'delivery';
  return 'general';
}
function retrieveProducts(query) {
  const all = db.prepare('SELECT * FROM products WHERE active=1 AND stock>0').all();
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2);
  return all.map(p => ({ ...p, score: words.reduce((s,w) => s + ((p.name+' '+p.category+' '+p.description+' '+p.benefits).toLowerCase().includes(w) ? 1 : 0),0) }))
    .sort((a,b) => b.score-a.score).slice(0,3);
}
async function analyzeWithPython({ userText, products, lead }) {
  const serviceUrl = process.env.AI_SERVICE_URL;
  if (!serviceUrl) return null;
  try {
    const response = await fetch(`${serviceUrl.replace(/\/$/, '')}/v1/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userText,
        products: products.map(({ id, name, category, description, benefits, price, stock }) => ({ id, name, category, description, benefits, price, stock })),
        lead: { name: lead.name, email: lead.email, phone: lead.phone, goal: lead.goal, budget: lead.budget, consent: Boolean(lead.consent), dietary: lead.dietary }
      }),
      signal: AbortSignal.timeout(Number(process.env.AI_SERVICE_TIMEOUT_MS || 2500))
    });
    if (!response.ok) throw new Error(`Python AI service HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    db.prepare('INSERT INTO events (id,type,lead_id,metadata) VALUES (?,?,?,?)').run(randomUUID(), 'ai_service_failure', lead.id, JSON.stringify({ message: error.message }));
    return null;
  }
}
function scoreLead(lead) {
  let score = 10;
  if (lead.email) score += 15;
  if (lead.phone) score += 10;
  if (lead.goal) score += 20;
  if (lead.budget) score += 15;
  if (lead.consent) score += 20;
  if (lead.dietary) score += 10;
  return Math.min(score,100);
}
async function callLLM({history, userText, products, lead}) {
  if (!process.env.OPENAI_API_KEY) return null;
  const base = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  const system = `You are Nut Diaries' friendly e-commerce sales assistant. Help customers choose nuts, seeds and trail mixes. Use ONLY this catalogue for product facts and prices: ${JSON.stringify(products.map(({id,name,price,unit,description,benefits,stock})=>({id,name,price,unit,description,benefits,stock})))}. Never invent discounts, stock, medical claims, delivery promises or competitor facts. If asked for an unapproved discount, politely say listed prices are fixed and offer a suitable lower-priced alternative if present. Ask one concise follow-up at a time. Do not claim an order is placed; use the app checkout action. If customer asks to stop, acknowledge and stop. Escalate complaints, allergies, medical/dietary advice, uncertain facts, and explicit human requests. Keep answer under 120 words. Customer context: ${JSON.stringify({name:lead.name,goal:lead.goal,budget:lead.budget,dietary:lead.dietary})}.`;
  const response = await fetch(`${base}/chat/completions`, {method:'POST', headers:{'Content-Type':'application/json','Authorization':`Bearer ${process.env.OPENAI_API_KEY}`}, body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4o-mini',temperature:0.3,messages:[{role:'system',content:system},...history.slice(-8).map(m=>({role:m.role,content:m.content})),{role:'user',content:userText}] }), signal:AbortSignal.timeout(12000)});
  if (!response.ok) throw new Error(`LLM HTTP ${response.status}`);
  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() || null;
}
function fallbackReply(intent, text, products, lead) {
  const best = products[0];
  if (intent === 'opt_out') return 'Understood. I have recorded your opt-out, and Nut Diaries will not schedule further follow-ups for you.';
  if (intent === 'human_handoff') return 'Absolutely. I have flagged this conversation for a team member. Please share the best email or phone number for a response, if you have not already.';
  if (intent === 'discount_objection') return `I understand wanting the best value. Our catalogue prices are fixed, so I cannot promise an unauthorised discount. ${best ? `A lower-priced option is ${best.name} at ${money(best.price)} per ${best.unit}.` : 'I can help compare pack sizes.'}`;
  if (intent === 'competitor_comparison') return 'I can compare ingredients, pack size and listed price when you share the competitor product details. I do not want to guess or make unsupported claims about another brand.';
  if (intent === 'pricing') return products.length ? `Here are the matching catalogue options: ${products.map(p=>`${p.name} — ${money(p.price)} / ${p.unit}`).join('; ')}. Which one would you like to know more about?` : 'Which product are you checking the price for? I can look it up in our catalogue.';
  if (intent === 'recommendation') return `I can help narrow it down. What is your main goal—everyday snacking, breakfast add-ons, baking, or a particular ingredient? ${best ? `A popular starting point is ${best.name} (${money(best.price)} / ${best.unit}).` : ''}`;
  if (intent === 'product_question') return best ? `${best.name}: ${best.description} Key details: ${best.benefits}. Listed price: ${money(best.price)} per ${best.unit}.` : 'Tell me which product you are interested in and I will check the catalogue.';
  if (intent === 'delivery') return 'Delivery availability and timing depend on the delivery PIN code. Share your PIN code and I can flag the request for confirmation; I will not guess an ETA.';
  if (intent === 'purchase') return 'Great! You can place a demo order using the product cards in the catalogue panel. Choose a product and quantity, then select “Place demo order”. No payment is collected in this assignment demo.';
  return `Welcome to Nut Diaries${lead.name ? `, ${lead.name}` : ''}! I can help you explore nuts, seeds and trail mixes, check catalogue prices, and find an option that fits your needs. What are you shopping for today?`;
}
export async function respond({conversationId, leadId, userText}) {
  const start = Date.now();
  const lead = db.prepare('SELECT * FROM leads WHERE id=?').get(leadId);
  if (!lead) throw new Error('Lead not found');
  const catalogue = db.prepare('SELECT * FROM products WHERE active=1 AND stock>0').all();
  const catalogueMatches = retrieveProducts(userText);
  const pythonAnalysis = await analyzeWithPython({ userText, products: catalogue, lead });
  const intent = pythonAnalysis?.intent || detectIntent(userText);
  const rankedIds = new Map((pythonAnalysis?.retrieval || []).map((item, index) => [item.id, index]));
  const products = pythonAnalysis?.retrieval?.length
    ? catalogue.filter(product => rankedIds.has(product.id)).sort((a, b) => rankedIds.get(a.id) - rankedIds.get(b.id)).slice(0, 3)
    : catalogueMatches;
  const history = db.prepare('SELECT role,content FROM messages WHERE conversation_id=? ORDER BY created_at').all(conversationId);
  db.prepare('INSERT INTO messages (id,conversation_id,role,content,intent) VALUES (?,?,?,?,?)').run(randomUUID(),conversationId,'user',userText,intent);
  if (intent === 'opt_out') {
    db.prepare("UPDATE leads SET opted_out=1,consent=0,status='opted_out',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(leadId);
    db.prepare("UPDATE followups SET status='cancelled' WHERE lead_id=? AND status='scheduled'").run(leadId);
    db.prepare('INSERT INTO events (id,type,lead_id,metadata) VALUES (?,?,?,?)').run(randomUUID(),'opt_out',leadId,'{}');
  }
  let answer, model='rules';
  try {
    if (intent !== 'opt_out') {
      const llm = await callLLM({history,userText,products,lead});
      if (llm) { answer=llm; model=process.env.OPENAI_MODEL||'gpt-4o-mini'; }
    }
  } catch (error) {
    db.prepare('INSERT INTO events (id,type,lead_id,metadata) VALUES (?,?,?,?)').run(randomUUID(),'model_failure',leadId,JSON.stringify({message:error.message}));
  }
  if (!answer) answer = fallbackReply(intent,userText,products,lead);
  const latency = Date.now()-start;
  db.prepare('INSERT INTO messages (id,conversation_id,role,content,intent,latency_ms,model) VALUES (?,?,?,?,?,?,?)').run(randomUUID(),conversationId,'assistant',answer,intent,latency,model);
  const score = pythonAnalysis?.lead?.score ?? scoreLead(lead);
  db.prepare('UPDATE leads SET score=?,qualification=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(score,score>=70?'qualified':score>=40?'warm':'unqualified',leadId);
  db.prepare('INSERT INTO events (id,type,lead_id,metadata) VALUES (?,?,?,?)').run(randomUUID(),'message',leadId,JSON.stringify({intent,model,latency_ms:latency}));
  if (intent === 'human_handoff') db.prepare('INSERT INTO events (id,type,lead_id,metadata) VALUES (?,?,?,?)').run(randomUUID(),'human_handoff',leadId,JSON.stringify({reason:'customer_request'}));
  return {answer,intent,latencyMs:latency,model,aiService:pythonAnalysis ? 'python-ai' : 'node-fallback',products:products.map(({id,name,price,unit,description,stock})=>({id,name,price,unit,description,stock})),leadScore:score};
}
