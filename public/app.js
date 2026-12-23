import { icon } from './icons.js';
import { currencies, types, assetTypes, categories, isDebt, emptyLedger, demoLedger, ago, localDate, convert, rate, balanceMap, netImpact, assetValueAt, assetTotalAt } from './ledger.js';
import { dueTypes, dueFrequencies, dueIsPaid, nextDueDate, recordDuePayment, paymentHighlights, transactionHighlight } from './ledger.js';
import { isLoan, isInstallment, contributionSchedule, repaymentSchedule, loanDues } from './ledger.js';
import { relationships, reminderTypes, reminderLeadDays, defaultReminderDays, daysUntil, validDocumentLink } from './ledger.js';
import { remindersCalendar } from './calendar.js';

const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const toast = document.querySelector('#toast');
const routes = { overview:['Overview','overview'], accounts:['Accounts','bank'], activity:['Transactions','activity'], dues:['Dues','calendar'], reminders:['Documents','file'], settings:['Settings','settings'] };
const ui = {page:'overview',period:90,search:'',documentSearch:'',filter:'all',demo:true,sync:'Connecting…'};
let ledger = demoLedger();
let revision = 0;
let connected = false;
let profile=null;
let loading=true;
let noticeTimer;

const safe = value => String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const money = (amount,code=ledger.base,compact=false) => new Intl.NumberFormat('en-US',{
  style:'currency',currency:code,currencyDisplay:'narrowSymbol',notation:compact?'compact':'standard',
  ...(compact?{maximumFractionDigits:1}:{})
}).format(Math.abs(amount)<0.000001?0:amount);
const dateLabel = (date,options={month:'short',day:'numeric'}) => new Date(date+'T12:00:00').toLocaleDateString('en-US',options);
const aprLabel = value => new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:5}).format(value/100)+' APR';
const options = (items,selected) => items.map(([value,label])=>`<option value="${safe(value)}" ${value===selected?'selected':''}>${safe(label)}</option>`).join('');
const currencyOptions = selected => options(Object.entries(currencies).map(([code,[,name]])=>[code,code+' · '+name]),selected);
const badge = (name,color='blue')=>`<span class="badge-icon ${color}">${icon(name)}</span>`;
const action = (id,label,style='',image='',data='')=>`<button type="button" class="btn ${style}" data-action="${id}" ${data}>${image?icon(image):''}${label}</button>`;
const brand = '<div class="brand"><img src="/mark.svg" alt=""><div class="brand-text"><strong>Borderless</strong><small>Personal finance</small></div></div>';
const txList = () => [...ledger.transactions].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
function nav(mobile=false) {
  return Object.entries(routes).map(([id,[name,image]])=>`<button type="button" data-action="navigate" data-page="${id}" aria-label="${name}" ${ui.page===id?'aria-current="page" class="active"':''}>${icon(image)}<span>${mobile?({overview:'Home',activity:'Activity',reminders:'Docs'}[id]??name):name}</span></button>`).join('');
}
function render() {
  if(loading) {app.innerHTML='<main class="profile-gate">'+brand+'<p>Loading your private profile…</p></main>'; return;}
  if(!profile) {app.innerHTML='<main class="profile-gate">'+brand+'<h1>Your own private ledger</h1><p>Sign in to keep your accounts, transactions, documents, and preferences separate from everyone else.</p><a class="btn primary" href="/signin-with-chatgpt?return_to=%2F" target="_top">Sign in with ChatGPT</a><p>Use the login options offered on the ChatGPT sign-in screen.</p></main>'; return;}
  const title = routes[ui.page][0];
  const content = ({overview,accounts,activity,dues,reminders,settings})[ui.page]();
  app.innerHTML = `<div class="layout"><aside class="sidebar">${brand}<div><p class="menu-label">Workspace</p><nav class="nav" aria-label="Main navigation">${nav()}</nav></div>
    <div class="sidebar-foot"><button class="base-note" data-action="navigate" data-page="settings" aria-label="Currency settings">${icon('globe')}<span><strong>${ledger.base} base currency</strong><small>${safe(ui.sync)}</small></span></button></div></aside>
    <div class="main-shell"><header class="topbar">${brand}<div class="crumb">Workspace ${icon('breadcrumb')} <strong>${title}</strong></div>
    <div class="top-actions"><label class="select-shell">${icon('globe')}${icon('chevron','chev')}<select data-change="base" aria-label="Base currency">${options(Object.keys(currencies).map(code=>[code,code]),ledger.base)}</select></label><button type="button" class="avatar" data-action="navigate" data-page="settings" aria-label="Open your profile" title="${safe(profile.name)}">${safe(profile.name.slice(0,2).toUpperCase())}</button></div></header>
    <main id="main">${content}</main></div><nav class="mobile-nav" aria-label="Main navigation">${nav(true)}</nav></div>`;
}
function header(eyebrow,title,sub,actions='') {
  return `<div class="page-head"><div><p class="eyebrow">${icon('globe')} ${eyebrow}</p><h1>${title}</h1><p class="lead">${sub}</p></div>${actions?`<div class="heading-actions">${actions}</div>`:''}</div>`;
}
function demoBanner() {
  if(!ui.demo) return '';
  return `<div class="demo-banner"><span class="demo-message">${icon('info')} You’re viewing sample data.</span>${action('start','Start my ledger','subtle')}</div>`;
}
function metric(name,amount,image,color,detail) {
  return `<article class="metric"><div class="metric-top">${badge(image,color)}${name}</div><div class="value">${money(amount)}</div><small>${detail}</small></article>`;
}
function overview() {
  const balances = balanceMap(ledger);
  const holdings = ledger.assets ?? [];
  const holdingsTotal = assetTotalAt(ledger);
  let assets=holdingsTotal, debts=0;
  for(const account of ledger.accounts) {
    const value=convert(ledger,balances.get(account.id),account.currency);
    if(value<0) debts -= value;
    else assets += value;
  }
  const currencyCount = new Set([...ledger.accounts,...holdings].map(entry=>entry.currency)).size;
  return header('Global money dashboard','Your financial overview','See your money in one place, wherever life takes you.',
    action('asset','Add asset','','plus')+action('account','Add account','','bank')+action('transaction','Add transaction','primary','plus'))+demoBanner()+`
    <section class="metrics" aria-label="Balance summary">
      ${metric('Net worth',assets-debts,'trend','blue','Assets less liabilities')}
      ${metric('Total assets',assets,'wallet','green',currencyCount?`Across ${currencyCount} ${currencyCount===1?'currency':'currencies'}`:'Positive balances')}
      ${metric('Total liabilities',debts,'card','orange','Cards, loans and overdrafts')}
    </section>
    <div class="planning-grid">${upcomingDues(balances)}${spendingHighlights()}</div>
    <div class="dashboard"><div class="stack">${chart(assets-debts,holdingsTotal)}
      <section class="panel"><div class="panel-head"><div><h2>Recent transactions</h2><p>Your latest activity across accounts</p></div>${action('navigate','View all','subtle','','data-page="activity"')}</div>
      ${txList().slice(0,5).map(tx=>transactionRow(tx)).join('')||'<p class="empty">Your transactions will appear here.</p>'}</section>
    </div><div class="stack">${reminderOverview()}${pinnedDocuments()}${currencyPanel(balances)}
      <section class="panel"><div class="panel-head"><div><h2>Accounts</h2><p>Balances in their original currencies</p></div>${action('navigate','View all','subtle','','data-page="accounts"')}</div>
      ${ledger.accounts.slice(0,5).map(a=>accountRow(a,balances)).join('')||'<p class="empty">Add a bank account, credit card or loan to get started.</p>'}</section>
      ${holdings.length?`<section class="panel"><div class="panel-head"><div><h2>Other assets</h2><p>${money(holdingsTotal)} ${ledger.base} total</p></div>${action('holdings','View all','subtle')}</div>
      ${holdings.slice(0,4).map(assetRow).join('')}</section>`:''}
    </div></div>`;
}
function openDues(balances) {
  const manual=(ledger.dues ?? []).filter(due=>!dueIsPaid(due));
  return [...manual,...loanDues(ledger,balances)].sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name));
}
function dueRow(due, expanded=false) {
  const paid=dueIsPaid(due);
  const today=localDate();
  const overdue=!paid&&due.date<today;
  const status=paid?'Paid '+dateLabel(due.paidOn):overdue?'Overdue · '+dateLabel(due.date):due.date===today?'Due today':'Due '+dateLabel(due.date);
  const fromSchedule=due.loanId!==undefined;
  const id=`data-id="${safe(fromSchedule?due.loanId:due.id)}"`;
  const details=fromSchedule?' · From repayment schedule':expanded?' · '+dueFrequencies[due.frequency]:'';
  const controls=fromSchedule?
    action('schedule',expanded?'View schedule':'','subtle','calendar',id+` aria-label="View repayment schedule for ${safe(due.name)}"`):
    expanded?action('due','Edit','subtle','',id)+(paid?'':action('pay-due','Mark paid','','',id)):
    action('due','','subtle','pencil',id+` aria-label="Edit ${safe(due.name)}"`);
  return `<div class="due-row">
    ${badge(dueTypes[due.type].icon,overdue?'orange':'blue')}
    <div class="info"><strong>${safe(due.name)}</strong><small><span class="${overdue?'overdue':''}">${status}</span> · ${dueTypes[due.type].label}${details}</small></div>
    <div class="side-value"><strong>${money(due.amount,due.currency)} ${due.currency}</strong></div>
    ${expanded?`<div class="due-actions">${controls}</div>`:controls}
    </div>`;
}
function upcomingDues(balances) {
  const dueSoon=openDues(balances).filter(due=>due.date<=ago(-30));
  const dueTotal=dueSoon.reduce((sum,due)=>sum+convert(ledger,due.amount,due.currency),0);
  return `<section class="panel planning-panel"><div class="panel-head"><div><h2>Upcoming dues</h2><p>Overdue and due in the next 30 days</p></div>
    ${action('due','Add due','subtle','plus')}</div>
    ${dueSoon.length?`<p class="due-total"><strong>${money(dueTotal)} ${ledger.base}</strong> <span class="muted small">· ${dueSoon.length} unpaid</span></p>
      <div>${dueSoon.slice(0,5).map(due=>dueRow(due)).join('')}</div>`:'<p class="empty">No dues in the next 30 days.</p>'}
    ${action('navigate','Manage dues','subtle','','data-page="dues"')}</section>`;
}
function dues() {
  const open=openDues();
  const paid=(ledger.dues ?? []).filter(dueIsPaid).sort((a,b)=>b.paidOn.localeCompare(a.paidOn));
  return header('Workspace','Dues','Track upcoming bills, installments, and renewals in their original currencies.',
    action('due','Add due','primary','plus'))+demoBanner()+`<div class="stack">
    <section class="panel"><div class="panel-head"><div><h2>Unpaid dues</h2><p>Includes the next installment from each active repayment schedule.</p></div></div>
    ${open.map(due=>dueRow(due,true)).join('')||'<p class="empty">No unpaid dues. Add a bill or renewal to track it here.</p>'}</section>
    ${paid.length?`<section class="panel"><div class="panel-head"><h2>Paid one-time dues</h2></div>${paid.map(due=>dueRow(due,true)).join('')}</section>`:''}</div>`;
}
function memberOptions() {
  const people=ledger.people ?? [];
  const self=people.find(person=>person.id==='self');
  return [['self',self?.name??'You'],['household','Household'],...people.filter(person=>person.id!=='self').map(person=>[person.id,person.name])];
}
const memberName = id => memberOptions().find(([key])=>key===id)?.[1] ?? 'Household';
function documentRow(item) {
  const days=item.date?daysUntil(item.date):Infinity;
  const label=days<0?(item.type==='other'?'Overdue':'Expired'):days===0?'Due today':`In ${days} ${days===1?'day':'days'}`;
  return `<div class="due-row reminder-row">${badge(item.pinned?'pin':'file',days<=7?'orange':'blue')}
    <div class="info"><strong>${safe(item.name)}</strong>
    <small>${safe(memberName(item.memberId))} · ${reminderTypes[item.type]}</small></div>
    ${item.date?`<div class="side-value"><strong class="${days<=7?'overdue':''}">${label}</strong><small>${dateLabel(item.date,{month:'short',day:'numeric',year:'numeric'})}</small></div>`:''}
    ${action('document-view','View','subtle','',`data-id="${safe(item.id)}" aria-label="View ${safe(item.name)}"`)}</div>`;
}
function reminderOverview() {
  const soon=(ledger.reminders ?? []).filter(item=>item.date&&daysUntil(item.date)<=Math.max(...item.leadDays))
    .sort((a,b)=>a.date.localeCompare(b.date));
  return `<section class="panel"><div class="panel-head"><div><h2>Expiry reminders</h2><p>Documents and renewals that need attention</p></div>
    ${action('navigate','View all','subtle','','data-page="reminders"')}</div>
    ${soon.length?soon.slice(0,4).map(documentRow).join(''):'<p class="empty">No reminders in their alert window.</p>'}</section>`;
}
function pinnedDocuments() {
  const pinned=(ledger.reminders ?? []).filter(item=>item.pinned);
  if(!pinned.length) return '';
  return `<section class="panel"><div class="panel-head"><h2>Pinned documents</h2>${action('navigate','View all','subtle','','data-page="reminders"')}</div>
    ${pinned.slice(0,4).map(documentRow).join('')}</section>`;
}
function documentRows() {
  const query=ui.documentSearch.trim().toLowerCase();
  const items=[...(ledger.reminders ?? [])].filter(item=>[item.name,item.reference,item.issuer,memberName(item.memberId),reminderTypes[item.type]]
    .some(value=>value?.toLowerCase().includes(query)))
    .sort((a,b)=>Number(Boolean(b.pinned))-Number(Boolean(a.pinned))||a.name.localeCompare(b.name));
  return items.map(documentRow).join('')||(query?'<p class="empty">No documents match your search.</p>':'<p class="empty">Add your first document or reminder.</p>');
}
function reminders() {
  const members=new Map(ledger.people?.map(person=>[person.id,person]));
  const profiles=memberOptions().filter(([id])=>id!=='household');
  return header('Workspace','Documents & reminders','Keep document references, saved links, and expiry dates for yourself and your family.',
    action('person','Add family member','','plus')+action('reminder','Add document','primary','plus'))+demoBanner()+`
    <div class="planning-grid">
    <section class="panel"><div class="filters"><input type="search" data-document-search aria-label="Search documents"
      placeholder="Search by name, person, issuer, or reference" value="${safe(ui.documentSearch)}"></div>
    <div id="document-list">${documentRows()}</div></section>
    <div class="stack"><section class="panel"><div class="panel-head"><div><h2>Family profiles</h2><p>Assign each document to the right person.</p></div></div>
    ${profiles.map(([id,name])=>`<div class="due-row"><div class="info"><strong>${safe(name)}</strong><small>${relationships[members.get(id)?.relationship??'self']}</small></div>
    ${action('person','Edit','subtle','pencil',`data-id="${safe(id)}" aria-label="Edit profile for ${safe(name)}"`)}</div>`).join('')}</section>
    <section class="panel"><div class="panel-head"><div><h2>Calendar alerts</h2><p>Import expiry alerts into your phone or laptop calendar. Export again when you change a reminder.</p></div></div>
    ${action('reminder-calendar','Download calendar','','download')}</section></div></div>`;
}
function recentHighlight(tx,account) {
  if(tx.date<ago(29)||tx.date>localDate()) return;
  return transactionHighlight(tx,account?.type);
}
function spendingHighlights() {
  const accountsById=new Map(ledger.accounts.map(account=>[account.id,account]));
  const totals={late:0,card:0,dividend:0};
  const entries=[];
  for(const tx of txList()) {
    const account=accountsById.get(tx.account);
    const key=recentHighlight(tx,account);
    if(!key) continue;
    totals[key]+=convert(ledger,tx.amount,account.currency);
    entries.push({tx,account,key});
  }
  return `<section class="panel planning-panel"><div class="panel-head"><div><h2>Avoidable expenses</h2><p>Paid charges in the last 30 days · ${ledger.base}</p></div>
    ${action('highlights','View transactions','subtle')}</div>
    <div class="highlight-totals">
    <div><small>Late charges</small><strong class="overdue">${money(totals.late)}</strong></div>
    <div><small>Card interest</small><strong class="overdue">${money(totals.card)}</strong></div>
    <div><small>Chitty dividends received</small><strong class="credit-text">${money(totals.dividend)}</strong></div>
    </div>
    ${entries.slice(0,3).map(({tx,account,key})=>`<div class="due-row">
    ${badge(key==='dividend'?'income':'card',key==='dividend'?'green':'orange')}
    <div class="info"><strong>${safe(tx.name)}</strong><small>${dateLabel(tx.date)} · ${paymentHighlights[key]}</small></div>
    <div class="side-value"><strong class="${key==='dividend'?'credit-text':'overdue'}">${key==='dividend'?'+':''}${money(tx.amount,account.currency)} ${account.currency}</strong></div>
    </div>`).join('')||'<p class="empty">No matching transactions in this period.</p>'}</section>`;
}
function chart(total,holdingsTotal) {
  const periods = [[30,'1M'],[90,'3M'],[180,'6M'],[365,'1Y']];
  const bars = `<div class="segment" aria-label="Chart period">${periods.map(([days,name])=>`<button data-action="period" data-days="${days}" aria-pressed="${days===ui.period}">${name}</button>`).join('')}</div>`;
  const heading = `<div class="panel-head"><div><h2>Net worth over time</h2><p>Combined balances in ${ledger.base}</p></div>${bars}</div>`;
  if(!ledger.accounts.length&&!ledger.assets?.length) return `<section class="panel">${heading}<p class="empty">Add an account or asset to see your net worth.</p></section>`;
  const byId = new Map(ledger.accounts.map(a=>[a.id,a]));
  const first = ago(ui.period);
  const today = localDate();
  const relevant = txList().filter(tx=>tx.date>first && tx.date<=today).map(tx=>[tx.date,netImpact(ledger,tx,byId)]);
  let value = total-holdingsTotal-relevant.reduce((sum,[,delta])=>sum+delta,0);
  const opening = value+assetTotalAt(ledger,first);
  const ordered = relevant.reverse();
  const points = [opening];
  let j=0;
  const intervals = 36;
  for(let i=1;i<=intervals;i++) {
    const date = ago(Math.round(ui.period*(intervals-i)/intervals));
    while(j<ordered.length && ordered[j][0]<=date) value += ordered[j++][1];
    points.push(value+assetTotalAt(ledger,date));
  }
  const rawMin=Math.min(...points), rawMax=Math.max(...points);
  const spread=Math.max(rawMax-rawMin,Math.abs(total)*.04,4);
  const stepScale=10**Math.floor(Math.log10(spread/3));
  const step=Math.ceil(spread/3/stepScale)*stepScale;
  const high=Math.ceil((rawMax+step*.12)/step)*step;
  const low=Math.min(high-4*step,Math.floor((rawMin-step*.12)/step)*step);
  const ticks=Array.from({length:5},(_,i)=>high-(high-low)*i/4);
  const xy=points.map((p,i)=>[i*(600/intervals),5+(high-p)/(high-low)*150]);
  const line=xy.map(([x,y],i)=>`${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const delta=total-opening;
  const change = Math.abs(delta)<.005?'0%':Math.abs(opening)<.005?(delta>0?'+':'−')+money(Math.abs(delta)):`${delta>0?'+':'−'}${(Math.abs(delta/opening)*100).toFixed(1)}%`;
  return `<section class="panel graph">${heading}<div class="graph-summary"><strong>${money(total)}</strong><span class="change ${delta<-.005?'down':''}">${icon('trend')}${change}</span><span class="small muted">this period</span></div>
    <div class="chart-frame"><div class="axis-y" aria-hidden="true">${ticks.map(t=>`<span>${money(t,ledger.base,true)}</span>`).join('')}</div>
    <svg class="chart" viewBox="0 0 600 161" preserveAspectRatio="none" role="img" aria-label="Net worth changed from ${money(opening)} to ${money(total)} over ${ui.period} days">
    <defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop offset="0%" class="chart-area-stop" stop-opacity=".20"/><stop offset="100%" class="chart-area-stop" stop-opacity=".02"/></linearGradient></defs>
    ${ticks.map((_,i)=>`<path d="M0 ${5+i*37.5}H600" class="chart-grid" stroke-dasharray="3 4"/>`).join('')}
    <path d="${line} L600 155 L0 155Z" fill="url(#area)"/><path d="${line}" class="chart-line" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round" fill="none"/>
    <circle cx="598" cy="${xy.at(-1)[1]}" r="4" class="chart-point" stroke="white" stroke-width="1.5"/>
    </svg><div class="axis-x" aria-hidden="true">${[1,.75,.5,.25,0].map(x=>`<span>${dateLabel(ago(Math.round(ui.period*x)))}</span>`).join('')}</div></div></section>`;
}
function currencyPanel(balances) {
  const totals = new Map();
  for(const a of ledger.accounts) totals.set(a.currency,(totals.get(a.currency)??0)+balances.get(a.id));
  for(const asset of ledger.assets ?? []) totals.set(asset.currency,(totals.get(asset.currency)??0)+assetValueAt(asset));
  return `<section class="panel"><div class="panel-head"><div><h2>Currency balances</h2><p>Net balances and asset values by currency</p></div>${badge('globe')}</div>
    <div class="currency-list">${[...totals].sort((a,b)=>Math.abs(convert(ledger,b[1],b[0]))-Math.abs(convert(ledger,a[1],a[0]))).map(([code,amount])=>`
    <div class="currency-row"><span class="flag" aria-hidden="true">${currencies[code][0]}</span><div class="info"><strong>${code}</strong><small>${currencies[code][1]}</small></div>
    <div class="side-value"><strong>${money(amount,code)}</strong><small>${code===ledger.base?'Base currency':'≈ '+money(convert(ledger,amount,code))+' '+ledger.base}</small></div></div>`).join('')||'<p class="empty">Add an account or asset to see currency balances.</p>'}</div>
    <div class="rate-button">${action('rates','Exchange rates','subtle','transfer')}</div></section>`;
}
function accountRow(a,balances) {
  const t=types[a.type];
  return `<div class="account-row">${badge(t.icon,t.color)}<div class="info"><strong>${safe(a.name)}</strong><small>${t.label} · ${a.currency}</small></div><div class="side-value"><strong>${money(balances.get(a.id),a.currency)}</strong></div></div>`;
}
function assetRow(asset) {
  const type=assetTypes[asset.type];
  return `<div class="account-row">${badge(type.icon,type.color)}<div class="info"><strong>${safe(asset.name)}</strong><small>${type.label} · ${asset.currency}</small></div><div class="side-value"><strong>${money(assetValueAt(asset),asset.currency)}</strong></div></div>`;
}
function transactionRow(tx,edit=false) {
  const a=ledger.accounts.find(x=>x.id===tx.account);
  const to=ledger.accounts.find(x=>x.id===tx.to);
  const image=({Housing:'home',Dining:'coffee',Groceries:'shop',Shopping:'shop'})[tx.category]||tx.kind;
  const amount=money(tx.kind==='expense'?-tx.amount:tx.amount,a.currency);
  return `<div class="tx">${badge(image,tx.kind==='income'?'green':tx.kind==='transfer'?'purple':tx.category==='Dining'?'orange':'blue')}
    <div class="info"><strong>${safe(tx.name)}</strong><small>${dateLabel(tx.date,{month:'short',day:'numeric',...(edit?{year:'numeric'}:{})})} · ${safe(a.name)}${to?' to '+safe(to.name):' · '+safe(tx.category)}</small></div>
    <div class="side-value"><span class="tx-amount ${tx.kind==='income'?'positive':''}">${tx.kind==='income'?'+':''}${amount} ${a.currency}</span>
    ${to&&to.currency!==a.currency?`<small>${money(tx.received,to.currency)} ${to.currency} received</small>`:''}</div>
    ${edit?action('transaction','','subtle','pencil',`aria-label="Edit ${safe(tx.name)}" data-id="${safe(tx.id)}"`):''}</div>`;
}
function accounts() {
  const balances=balanceMap(ledger);
  const holdings=ledger.assets ?? [];
  return header('Workspace','Accounts','Manage bank accounts, cards, loans, claimed and unclaimed chitties, and other assets.',
    action('asset','Add asset','','plus')+action('account','Add account','primary','plus'))+demoBanner()+`
    <div class="account-grid">${ledger.accounts.map(a=>{
      const t=types[a.type], value=balances.get(a.id);
      const detail = a.limit&&(isDebt(a.type)||a.type==='unclaimed_chit')?(a.type==='card'?'Credit limit ':a.type==='unclaimed_chit'?'Scheme value ':'Original principal ')+money(a.limit,a.currency):'';
      const interest = a.type==='card'?(a.apr===undefined?'APR not set':aprLabel(a.apr)):'';
      const id=`data-id="${safe(a.id)}"`;
      return `<section class="panel account-card"><div class="panel-head"><div><h2>${safe(a.name)}</h2><p>${t.label} · ${a.currency}</p></div>${badge(t.icon,t.color)}</div><div class="value">${money(value,a.currency)}</div>
      <p class="details">${[detail,interest].filter(Boolean).join(' · ')||'≈ '+money(convert(ledger,value,a.currency))+' '+ledger.base}</p>
      <div class="panel-actions">${action('account','Edit','','pencil',id)}${action('transaction','Add activity','subtle','plus',`data-account="${safe(a.id)}"`)}</div>
      ${accountDetails(a)}${isInstallment(a.type)?`<div class="repayment-action">${action('schedule',a.type==='unclaimed_chit'?'Contribution schedule':'Repayment schedule','','calendar',id)}</div>`:''}</section>`;
    }).join('')||'<section class="panel"><h2>No accounts yet</h2><p class="empty">Add your first account to track its balance and transactions.</p></section>'}</div>
    <section class="holdings" aria-labelledby="holdings-heading">
    <div class="panel-head"><div><h2 id="holdings-heading">Other assets</h2><p>Property, gold, stocks, and anything else you own</p></div>
    ${holdings.length?`<strong class="holdings-total">${money(assetTotalAt(ledger))} ${ledger.base}</strong>`:''}</div>
    ${holdings.length?`<div class="account-grid">${holdings.map(assetCard).join('')}</div>`:`<div class="panel holdings-empty"><p class="muted">Add an asset to include its value in your net worth.</p>${action('asset','Add asset','','plus')}</div>`}</section>`;
}
function assetCard(asset) {
  const type=assetTypes[asset.type];
  const latest=asset.valuations.at(-1);
  return `<article class="panel account-card"><div class="panel-head"><div><h3>${safe(asset.name)}</h3><p>${type.label} · ${asset.currency}</p></div>${badge(type.icon,type.color)}</div>
    <div class="value">${money(assetValueAt(asset),asset.currency)}</div>
    <p class="details">Valued ${dateLabel(latest.date,{month:'short',day:'numeric',year:'numeric'})}</p>
    ${action('asset','Update value','','pencil',`data-id="${safe(asset.id)}" aria-label="Update value of ${safe(asset.name)}"`)}</article>`;
}
function matches(tx) {
  const account=ledger.accounts.find(a=>a.id===tx.account);
  const filtered=ui.filter==='highlights'?recentHighlight(tx,account):ui.filter==='all'||tx.kind===ui.filter;
  return filtered&&[tx.name,tx.category,tx.date,account?.name,ledger.accounts.find(a=>a.id===tx.to)?.name].some(x=>x?.toLowerCase().includes(ui.search.toLowerCase()));
}
function activityRows() {
  return txList().filter(matches).map(tx=>transactionRow(tx,true)).join('')||'<p class="empty">No matching transactions.</p>';
}
function activity() {
  return header('Workspace','Transactions','Log income, spending and transfers between your accounts.',
    action('transaction','Add transaction','primary','plus'))+demoBanner()+`<section class="panel">
    <div class="filters"><input type="search" data-search placeholder="Search transactions" aria-label="Search transactions" value="${safe(ui.search)}"><select data-change="filter" aria-label="Transaction filter">${options([['all','All types'],['income','Income'],['expense','Expenses'],['transfer','Transfers'],['highlights','Charges and dividends · 30 days']],ui.filter)}</select>${action('export','Export CSV','','download')}</div>
    <div id="activity-list">${activityRows()}</div></section>`;
}
function settings() {
  return header('Workspace','Settings','Manage your profile and currency preferences.')+demoBanner()+`<div class="stack settings"><section class="panel profile-panel"><h2>Your profile</h2><p><strong>${safe(profile.name)}</strong><br>${safe(profile.email)}</p><p>Your accounts, transactions, assets, documents, family records, and settings belong to this signed-in profile. Family members listed under Documents are records within your ledger.</p><a class="btn" href="/signout-with-chatgpt?return_to=%2F" target="_top">Sign out / switch account</a><p>Sign in with a different ChatGPT account to open a separate ledger. Login options are offered on the ChatGPT sign-in screen.</p></section><section class="panel"><h2>Currency preferences</h2><p>Individual accounts and transactions stay in their original currencies.</p>
    <label class="field">Base currency<select data-change="base">${currencyOptions(ledger.base)}</select></label>
    ${action('rates','Edit exchange rates','','transfer')}</section>
    <section class="panel"><h2>Your ledger</h2><p>${safe(ui.sync)}. Enter account balances and activity manually.</p>${action('export','Export transactions','','download')}</section></div>`;
}
function notice(message) {
  toast.textContent=message;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>{toast.textContent='';},4200);
}
async function save(next,force=false) {
  if(!ui.demo || force) {
    if(!connected) throw new Error('The ledger could not connect. Reload and try again.');
    const result = await fetch('/api/ledger',{
      method:'PUT',headers:{'Content-Type':'application/json','X-Borderless-User':profile.id},body:JSON.stringify({revision,ledger:next})
    });
    if(result.status===401||result.status===412) {clearSession(); throw new Error('Your signed-in account changed. Reload to open its ledger.');}
    if(result.status===409) throw new Error('The ledger changed on another device. Reload before saving again.');
    if(!result.ok) throw new Error('The changes could not be saved. Try again.');
    revision=(await result.json()).revision;
  }
  ledger=next;
  if(force) ui.demo=false;
  render();
}
function modal(title,body,submit,label='Save',extra='',after) {
  dialog.classList.remove('schedule-dialog');
  dialog.innerHTML=`<form><div class="dialog-title"><h2 id="dialog-title">${title}</h2>${action('close','','','close','aria-label="Close dialog"')}</div>
    ${body}<p class="form-error" role="alert" hidden></p><div class="dialog-actions">${extra}${action('close','Cancel')}<button class="btn primary" type="submit">${label}</button></div></form>`;
  dialog.setAttribute('aria-labelledby','dialog-title');
  if(!dialog.open) dialog.showModal();
  const form=dialog.querySelector('form');
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const error=form.querySelector('.form-error');
    const buttons=[...form.querySelectorAll('button')];
    buttons.forEach(button=>button.disabled=true);
    error.hidden=true;
    try {
      await submit(new FormData(form));
      dialog.close();
      after?.();
    } catch(problem) {
      error.textContent=problem.message||'The changes could not be saved.';
      error.hidden=false;
    } finally {
      buttons.forEach(button=>button.disabled=false);
    }
  });
  return form;
}
const deleteAction=(label,type,id)=>action('delete','Delete','danger','',`data-label="${safe(label)}" data-kind="${type}" data-id="${safe(id)}"`);
function accountForm(id) {
  const a=ledger.accounts.find(x=>x.id===id);
  const hasActivity=a&&ledger.transactions.some(tx=>tx.account===a.id||tx.to===a.id);
  const current=a?balanceMap(ledger).get(a.id):0;
  const terms=a?.repayment, details=a?.details??{};
  const textField=(key,label,kind='text',max=100)=>`<label class="field">${label}<input name="${key}" type="${kind}" maxlength="${max}" value="${safe(details[key]??'')}"></label>`;
  const form=modal(a?'Edit account':'Add account',`<div class="form-grid">
    <label class="field full">Account name<input name="name" required maxlength="100" value="${safe(a?.name??'')}" placeholder="e.g. Home loan or KSFE chitty" autofocus></label>
    <label class="field">Account type<select name="type">${options(Object.entries(types).map(([key,t])=>[key,t.label]),a?.type??'bank')}</select></label>
    <label class="field">Currency<select name="currency" ${hasActivity?'disabled':''}>${currencyOptions(a?.currency??ledger.base)}</select></label>
    <label class="field"><span data-balance-label></span><input type="number" name="balance" step="any" required max="1000000000000" value="${a?Number((isDebt(a.type)?-current:current).toFixed(8)):''}" placeholder="0.00"></label>
    <label class="field" data-limit-wrap><span data-limit-label></span><input type="number" name="limit" step="any" min="0.000001" max="1000000000000" value="${a?.limit??''}" placeholder="Optional"></label>
    <label class="field" data-card-apr>Annual interest rate (APR %)<input type="number" name="cardApr" step="any" min="0" max="1000" value="${a?.apr??''}" placeholder="Optional"></label>
    <fieldset class="field full installment-fields"><legend>EMI / installment details</legend><div class="form-grid">
    <label class="field">Total EMIs / installments<input name="totalMonths" type="number" min="1" max="600" step="1" value="${terms?.totalMonths??terms?.months??''}" required></label>
    <label class="field">Remaining EMIs / installments<input name="months" type="number" min="0" max="600" step="1" value="${terms?.months??''}" required></label>
    <label class="field">Interest applicable?<select name="interest">${options([['no','No interest'],['yes','Yes']],terms?.apr>0?'yes':'no')}</select></label>
    <label class="field" data-interest-rate>Annual interest rate (APR %)<input name="apr" type="number" step="any" min="0.000001" max="1000" value="${terms?.apr||''}"></label>
    <label class="field">Monthly EMI / contribution<input name="payment" type="number" step="any" min="0.000001" max="1000000000000" value="${terms?.payment??''}" placeholder="Calculate for loans"></label>
    <label class="field">Next EMI / contribution date<input name="firstDate" type="date" max="9999-12-31" value="${terms?.firstDate??''}"></label>
    </div><p class="field-note" data-installment-note></p></fieldset>
    <fieldset class="field full account-detail-fields"><legend>Account and agreement details</legend><div class="form-grid">
    ${textField('provider','Bank / lender / chitty provider')}${textField('accountNumber','Account / loan number')}${textField('schemeNumber','Chitty scheme / ticket number')}${textField('startDate','Start date','date')}${textField('maturityDate','Maturity / end date','date')}
    <label class="field full">Notes / security / guarantor details<textarea name="notes" maxlength="1000" rows="3">${safe(details.notes??'')}</textarea></label>
    </div></fieldset></div>${hasActivity?'<p class="field-note">Currency is fixed once the account has transactions.</p>':''}`,async data=>{
    const name=data.get('name').trim(), type=data.get('type');
    if(!name) throw new Error('Enter an account name.');
    if(a&&hasActivity&&((a.type==='unclaimed_chit')!==(type==='unclaimed_chit'))) throw new Error('Create a separate account when a chitty is claimed, then record the payout and remaining liability. Existing contribution activity must keep its account type.');
    const entered=Number(data.get('balance')), signed=isDebt(type)?-entered:entered;
    const next={id:a?.id??crypto.randomUUID(),name,type,currency:data.get('currency')??a.currency,opening:a?a.opening+signed-current:signed};
    const limit=Number(data.get('limit'));
    if((isDebt(type)||type==='unclaimed_chit')&&limit>0) next.limit=limit;
    if(type==='card'&&data.get('cardApr')!=='') next.apr=Number(data.get('cardApr'));
    if(isInstallment(type)) {
      const totalMonths=Number(data.get('totalMonths')), months=Number(data.get('months'));
      if(!Number.isInteger(totalMonths)||totalMonths<1||totalMonths>600||!Number.isInteger(months)||months<0||months>totalMonths) throw new Error('Remaining EMIs must be between zero and the total EMI count.');
      const repayment={totalMonths,months,apr:data.get('interest')==='yes'?Number(data.get('apr')):0};
      if(months>0) {if(!data.get('firstDate')) throw new Error('Enter the next installment date.'); repayment.firstDate=data.get('firstDate');}
      if(data.get('payment')!=='') repayment.payment=Number(data.get('payment'));
      if(type==='unclaimed_chit'&&!repayment.payment) throw new Error('Enter your monthly chitty contribution.');
      if(type!=='unclaimed_chit'&&months>0&&repaymentSchedule(Math.max(0,-signed),next.currency,repayment).belowInterest) throw new Error('The EMI must exceed the estimated monthly interest.');
      next.repayment=repayment;
    }
    const details={};
    for(const key of ['provider','accountNumber','schemeNumber','startDate','maturityDate','notes']) {const value=data.get(key)?.trim(); if(value) details[key]=value;}
    if(details.startDate&&details.maturityDate&&details.maturityDate<details.startDate) throw new Error('The maturity date must be on or after the start date.');
    if(Object.keys(details).length) next.details=details;
    await save({...ledger,accounts:a?ledger.accounts.map(x=>x.id===id?next:x):[...ledger.accounts,next]});
    notice(a?'Account updated.':'Account added.');
  },a?'Save account':'Add account',a?deleteAction(a.name,'account',a.id):'');
  function fields() {
    const type=form.elements.type.value, installment=isInstallment(type), unclaimed=type==='unclaimed_chit';
    form.querySelector('[data-balance-label]').textContent=unclaimed?'Current contributions held (asset value)':isDebt(type)?'Amount owed now':a?'Current balance':'Opening balance';
    form.elements.balance.min=isDebt(type)||unclaimed?'0':'';
    form.querySelector('[data-limit-label]').textContent=type==='card'?'Credit limit':unclaimed?'Full chitty scheme value':'Original principal';
    const showLimit=isDebt(type)||unclaimed;
    form.querySelector('[data-limit-wrap]').hidden=!showLimit; form.elements.limit.disabled=!showLimit;
    form.querySelector('[data-card-apr]').hidden=type!=='card'; form.elements.cardApr.disabled=type!=='card';
    const section=form.querySelector('.installment-fields'); section.hidden=!installment;
    section.querySelectorAll('input,select').forEach(field=>field.disabled=!installment);
    const interest=installment&&form.elements.interest.value==='yes';
    form.querySelector('[data-interest-rate]').hidden=!interest; form.elements.apr.disabled=!interest; form.elements.apr.required=interest;
    form.elements.payment.required=unclaimed;
    form.elements.firstDate.required=installment&&Number(form.elements.months.value)>0;
    form.querySelector('[data-installment-note]').textContent=unclaimed?'Enter contributions already held as the asset value, not the full future payout. Future contributions appear in Dues. Interest is recorded for reference and is not added to the asset automatically.':'Leave the monthly EMI blank to estimate it from the current amount owed, remaining EMIs, and annual rate. Estimates use monthly reducing-balance interest.';
  }
  for(const name of ['type','interest','months']) form.elements[name].addEventListener('change',fields);
  fields();
}
function repaymentForm(account) {return accountForm(account.id);}
function accountDetails(account) {
  const terms=account.repayment, d=account.details??{};
  const rows=[];
  if(terms) {
    rows.push(['Total EMIs',terms.totalMonths??'Not recorded'],['Remaining EMIs',terms.months]);
    if(terms.totalMonths) rows.push(['Completed EMIs',terms.totalMonths-terms.months]);
    rows.push(['Interest',terms.apr?aprLabel(terms.apr):'No interest']);
    if(terms.payment) rows.push(['Monthly EMI / contribution',money(terms.payment,account.currency)]);
    if(terms.months>0) rows.push(['Next installment',dateLabel(terms.firstDate,{month:'short',day:'numeric',year:'numeric'})]);
  }
  for(const [key,label] of [['provider','Provider'],['accountNumber','Account number'],['schemeNumber','Scheme / ticket'],['startDate','Start date'],['maturityDate','Maturity date'],['notes','Notes']]) if(d[key]) rows.push([label,d[key]]);
  return rows.length?`<dl class="account-details">${rows.map(([label,value])=>`<div><dt>${label}</dt><dd>${safe(value)}</dd></div>`).join('')}</dl>`:'';
}
function showContributions(account) {
  const plan=contributionSchedule(account.repayment);
  dialog.classList.add('schedule-dialog');
  dialog.innerHTML=`<div class="dialog-title"><h2 id="dialog-title">Chitty contribution schedule</h2>${action('close','','','close','aria-label="Close dialog"')}</div><p><strong>${safe(account.name)}</strong></p><p>Future contributions total ${money(plan.total,account.currency)}. These are planned payments, separate from your current asset value. Dividends, fees, and the eventual payout must be recorded from actual statements.</p>${accountDetails(account)}${plan.rows.length?`<div class="schedule-table"><table><thead><tr><th>Due date</th><th>Contribution</th></tr></thead><tbody>${plan.rows.map(row=>`<tr><td>${row.date}</td><td>${money(row.payment,account.currency)}</td></tr>`).join('')}</tbody></table></div>`:'<p>No installments remaining.</p>'}<p>After recording an installment, update the remaining count and next date in Edit account.</p><div class="dialog-actions">${action('repayment-terms','Edit account','primary','pencil',`data-id="${safe(account.id)}"`)}</div>`;
  dialog.setAttribute('aria-labelledby','dialog-title'); if(!dialog.open) dialog.showModal();
}

function showRepayment(id, edit=false) {
  const account=ledger.accounts.find(entry=>entry.id===id);
  if(!account||!isInstallment(account.type)) return;
  if(account.type==='unclaimed_chit' && !edit && account.repayment) return showContributions(account);
  if(edit||!account.repayment) return repaymentForm(account);
  const outstanding=Math.max(0,-balanceMap(ledger).get(id));
  const plan=repaymentSchedule(outstanding,account.currency,account.repayment);
  const format=value=>money(value,account.currency);
  const summary=plan.rows.length?`<dl class="schedule-summary">
    <div><dt>Next projected payment</dt><dd>${format(plan.rows[0].payment)}</dd></div>
    <div><dt>Total projected interest</dt><dd>${format(plan.interest)}</dd></div>
    <div><dt>Total projected payments</dt><dd>${format(plan.total)}</dd></div>
    </dl>`:'';
  const warning=plan.belowInterest?'The fixed payment is at or below the estimated monthly interest. Edit the terms to see a repayment projection.':
    plan.remaining>0?`Estimated balance after the final listed payment is ${format(plan.remaining)}.`:
    plan.rows.length?'':'There is no outstanding balance to schedule.';
  const table=plan.rows.length?`<div class="schedule-table" role="region" tabindex="0" aria-label="Monthly repayment breakdown">
    <table><thead><tr><th scope="col">Due date</th><th scope="col">Payment</th><th scope="col">Principal</th><th scope="col">Interest</th><th scope="col">Balance left</th></tr></thead>
    <tbody>${plan.rows.map(row=>`<tr><th scope="row">${dateLabel(row.date,{month:'short',day:'numeric',year:'numeric'})}</th><td>${format(row.payment)}</td><td>${format(row.principal)}</td><td>${format(row.interest)}</td><td>${format(row.balance)}</td></tr>`).join('')}</tbody></table></div>`:'';
  dialog.classList.add('schedule-dialog');
  dialog.innerHTML=`<div class="dialog-title"><h2 id="dialog-title">Repayment schedule</h2>${action('close','','','close','aria-label="Close dialog"')}</div>
    <p><strong>${safe(account.name)}</strong> · ${account.currency} · ${aprLabel(account.repayment.apr)}</p>
    <p>Projection from the current balance of ${format(outstanding)}, with interest calculated monthly on the remaining principal. After recording a payment, update the remaining payment count and next payment date to keep the projection current.</p>
    ${summary}${warning?`<p class="schedule-warning">${warning}</p>`:''}${table}
    <div class="dialog-actions">${action('repayment-terms','Edit terms','primary','pencil',`data-id="${safe(id)}"`)}</div>`;
  dialog.setAttribute('aria-labelledby','dialog-title');
  if(!dialog.open) dialog.showModal();
}
function assetForm(id) {
  const holdings=ledger.assets ?? [];
  const asset=holdings.find(entry=>entry.id===id);
  const today=localDate();
  modal(asset?'Update asset':'Add asset',`<p>Enter the total estimated value in the asset’s own currency.</p>
    <div class="form-grid">
    <label class="field full">Asset name<input name="name" required maxlength="100" value="${safe(asset?.name??'')}" placeholder="e.g. Apartment, gold bar, or stock portfolio" ${asset?'':'autofocus'}></label>
    <label class="field">Asset type<select name="type">${options(Object.entries(assetTypes).map(([key,type])=>[key,type.label]),asset?.type??'property')}</select></label>
    <label class="field">Currency<select name="currency" ${asset?'disabled':''}>${currencyOptions(asset?.currency??ledger.base)}</select></label>
    <label class="field full">Estimated value<input name="value" type="number" required step="any" min="0" max="1000000000000" value="${asset?assetValueAt(asset):''}" placeholder="0.00" ${asset?'autofocus':''}></label>
    </div>`,async data=>{
    const name=data.get('name').trim();
    if(!name) throw new Error('Enter an asset name.');
    const value=Number(data.get('value'));
    let valuations=asset?.valuations ?? [];
    if(!asset||value!==assetValueAt(asset)) {
      valuations=[...valuations.filter(entry=>entry.date!==today),{date:today,value}].sort((a,b)=>a.date.localeCompare(b.date));
    }
    const next={
      id:asset?.id??crypto.randomUUID(),name,type:data.get('type'),
      currency:asset?.currency??data.get('currency'),valuations
    };
    await save({...ledger,assets:asset?holdings.map(entry=>entry.id===id?next:entry):[...holdings,next]});
    notice(asset?'Asset updated.':'Asset added.');
  },asset?'Save asset':'Add asset',asset?deleteAction(asset.name,'asset',asset.id):'');
}
function dueForm(id) {
  const scheduled=ledger.dues ?? [];
  const due=scheduled.find(entry=>entry.id===id);
  modal(due?'Edit due':'Add due',`<div class="form-grid">
    <label class="field full">Name<input name="name" required maxlength="100" value="${safe(due?.name??'')}" placeholder="e.g. Home internet" autofocus></label>
    <label class="field">Category<select name="type">${options(Object.entries(dueTypes).map(([key,type])=>[key,type.label]),due?.type??'rent')}</select></label>
    <label class="field">Repeats<select name="frequency">${options(Object.entries(dueFrequencies),due?.frequency??'once')}</select></label>
    <label class="field">Due date<input name="date" type="date" required max="9999-12-31" value="${due?.date??localDate()}"></label>
    <label class="field">Currency<select name="currency">${currencyOptions(due?.currency??ledger.base)}</select></label>
    <label class="field full">Amount due<input name="amount" type="number" step="any" required min="0.000001" max="1000000000000" value="${due?.amount??''}" placeholder="0.00"></label>
    </div>`,async data=>{
    const name=data.get('name').trim();
    if(!name) throw new Error('Enter a name for this due.');
    const date=data.get('date'), frequency=data.get('frequency');
    const next={
      id:due?.id??crypto.randomUUID(),name,date,frequency,type:data.get('type'),
      currency:data.get('currency'),amount:Number(data.get('amount')),
      day:date===due?.date?due.day:Number(date.slice(-2))
    };
    if(due?.paidOn && (due.frequency===frequency || frequency!=='once')) next.paidOn=due.paidOn;
    await save({...ledger,dues:due?scheduled.map(entry=>entry.id===id?next:entry):[...scheduled,next]});
    notice(due?'Due updated.':'Due added.');
  },due?'Save due':'Add due',due?deleteAction(due.name,'due',due.id):'');
}
function personForm(id) {
  const people=ledger.people ?? [];
  const person=people.find(entry=>entry.id===id);
  const self=id==='self';
  modal(self?'Edit your profile':person?'Edit family member':'Add family member',`<div class="form-grid">
    <label class="field full">Name<input name="name" required maxlength="80" value="${safe(person?.name??'')}" placeholder="Name or nickname" autofocus></label>
    ${self?'':`<label class="field full">Relationship<select name="relationship">${options(Object.entries(relationships).filter(([key])=>key!=='self'),person?.relationship??'partner')}</select></label>`}
    </div>`, async data=>{
    const name=data.get('name').trim();
    if(!name) throw new Error('Enter a name.');
    const updated={id:id??crypto.randomUUID(),name,relationship:self?'self':data.get('relationship')};
    await save({...ledger,people:person?people.map(entry=>entry.id===id?updated:entry):[...people,updated]});
    notice('Profile saved.');
  },'Save profile',person&&!self?deleteAction(person.name,'family member',id):'');
}
function reminderForm(id) {
  const items=ledger.reminders ?? [];
  const item=items.find(entry=>entry.id===id);
  const days=item?.leadDays??defaultReminderDays;
  const form=modal(item?'Edit document':'Add document',`<div class="form-grid">
    <label class="field full">Title<input name="name" required maxlength="100" value="${safe(item?.name??'')}" placeholder="e.g. Passport" autofocus></label>
    <label class="field">Type<select name="type">${options(Object.entries(reminderTypes),item?.type??'passport')}</select></label>
    <label class="field">For<select name="memberId">${options(memberOptions(),item?.memberId??'self')}</select></label>
    <label class="field">Expiry or reminder date (optional)<input name="date" type="date" max="9999-12-31" value="${item?.date??''}"></label>
    <label class="field">Issuer or country<input name="issuer" maxlength="100" value="${safe(item?.issuer??'')}" placeholder="Optional"></label>
    <label class="field full">Document reference<input name="reference" maxlength="80" value="${safe(item?.reference??'')}" placeholder="Optional, e.g. last 4 characters or file reference"></label>
    <label class="field full">Link to document<input name="link" type="url" maxlength="1000" value="${safe(item?.link??'')}" placeholder="Optional HTTPS link"></label>
    <label class="field full">Notes<textarea name="notes" maxlength="500" rows="2" placeholder="Optional">${safe(item?.notes??'')}</textarea></label>
    <fieldset class="field full alert-options" ${item?.date?'':'hidden'}><legend>Alert timing</legend>
      <p>Always alert on the date. Choose any advance alerts.</p>
      <div>${reminderLeadDays.map(day=>`<label><input type="checkbox" name="leadDays" value="${day}" ${days.includes(day)?'checked':''}> ${day} ${day===1?'day':'days'} before</label>`).join('')}</div>
    </fieldset></div>`, async data=>{
    const name=data.get('name').trim();
    if(!name) throw new Error('Enter a title.');
    const date=data.get('date');
    const link=data.get('link').trim();
    if(link&&!validDocumentLink(link)) throw new Error('Enter an HTTPS link without a username or password.');
    const updated={id:id??crypto.randomUUID(),name,type:data.get('type'),memberId:data.get('memberId'),
      leadDays:[...data.getAll('leadDays').map(Number),0]};
    if(date) updated.date=date;
    if(link) updated.link=link;
    if(item?.pinned) updated.pinned=true;
    for(const key of ['issuer','reference','notes']) {
      const value=data.get(key).trim();
      if(value) updated[key]=value;
    }
    await save({...ledger,reminders:item?items.map(entry=>entry.id===id?updated:entry):[...items,updated]});
    notice('Document saved.');
  },'Save document',item?deleteAction(item.name,'document',id):'');
  form.elements.date.addEventListener('change',()=>{
    form.querySelector('.alert-options').hidden=!form.elements.date.value;
  });
}
function documentDetails(id) {
  const item=(ledger.reminders ?? []).find(entry=>entry.id===id);
  if(!item) return;
  dialog.classList.remove('schedule-dialog');
  const idAttr=`data-id="${safe(item.id)}"`;
  dialog.innerHTML=`<div class="dialog-title"><h2 id="dialog-title">${safe(item.name)}</h2>${action('close','','','close','aria-label="Close dialog"')}</div>
    <p>${safe(memberName(item.memberId))} · ${reminderTypes[item.type]}</p>
    <div class="document-details">
      ${item.reference?`<div><label class="field">Reference<input id="document-reference" type="text" readonly value="${safe(item.reference)}"></label>
      ${action('document-copy','Copy reference','','copy',idAttr)}</div>`:''}
      ${item.issuer?`<div><h3>Issuer or country</h3><p>${safe(item.issuer)}</p></div>`:''}
      ${item.date?`<div><h3>Expiry or reminder date</h3><p>${dateLabel(item.date,{month:'long',day:'numeric',year:'numeric'})}</p></div>`:''}
      ${item.notes?`<div><h3>Notes</h3><p class="document-notes">${safe(item.notes)}</p></div>`:''}
    </div>
    ${item.link?`<a class="btn document-link" href="${safe(item.link)}" target="_blank" rel="noopener noreferrer">Open saved link</a>`:''}
    <div class="dialog-actions">${action('document-pin',item.pinned?'Unpin':'Pin for quick access','','pin',idAttr)}${action('reminder','Edit','primary','pencil',idAttr)}</div>`;
  dialog.setAttribute('aria-labelledby','dialog-title');
  if(!dialog.open) dialog.showModal();
}
async function copyDocumentReference(id) {
  const item=(ledger.reminders ?? []).find(entry=>entry.id===id);
  if(!item?.reference) return;
  try {
    await navigator.clipboard.writeText(item.reference);
    notice('Reference copied.');
  } catch {
    const field=dialog.querySelector('#document-reference');
    field?.focus();
    field?.select();
    notice('Reference selected. Use your device’s copy command.');
  }
}
async function pinDocument(id,button) {
  const item=(ledger.reminders ?? []).find(entry=>entry.id===id);
  if(!item) return;
  button.disabled=true;
  try {
    const pinned=!item.pinned;
    await save({...ledger,reminders:ledger.reminders.map(entry=>entry.id===id?{...entry,pinned}:entry)});
    if(dialog.open) documentDetails(id);
    notice(pinned?'Document pinned.':'Document unpinned.');
  } catch(error) {
    notice(error.message);
  } finally {
    button.disabled=false;
  }
}
function downloadReminders() {
  const items=(ledger.reminders ?? []).filter(item=>item.date&&daysUntil(item.date)>=0);
  if(!items.length) return notice('Add an upcoming reminder to download a calendar.');
  const url=URL.createObjectURL(new Blob([remindersCalendar(items)],{type:'text/calendar;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url; link.download='borderless-reminders.ics'; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  notice('Calendar downloaded.');
}
function payDueForm(id) {
  const due=(ledger.dues ?? []).find(entry=>entry.id===id);
  if(!due||dueIsPaid(due)) return;
  const next=due.frequency==='once'?'':nextDueDate(due);
  if(next&&!/^\d{4}-/.test(next)) {
    notice('Choose an earlier due date to continue this schedule.');
    return;
  }
  modal('Mark due as paid',`<p><strong>${safe(due.name)}</strong> · ${money(due.amount,due.currency)} ${due.currency}</p>
    ${next?`<p>Next due date is ${dateLabel(next,{month:'long',day:'numeric',year:'numeric'})}.</p>`:''}
    <p>Marking a due as paid updates your schedule. Record the payment separately in Transactions if needed.</p>`,async()=>{
    const updated=recordDuePayment(due,localDate());
    await save({...ledger,dues:ledger.dues.map(entry=>entry.id===id?updated:entry)});
    notice('Due marked as paid.');
  },'Mark paid');
}
function transactionForm(id,defaultAccount) {
  if (!ledger.accounts.length) {
    notice('Add an account first to track transactions.');
    return accountForm();
  }
  const tx=ledger.transactions.find(x=>x.id===id);
  const a=ledger.accounts;
  const accountOptions=selected=>options(a.map(x=>[x.id,x.name+' · '+x.currency]),selected);
  const categoryOptions=(kind,selected)=>options(categories.filter(category=>{
    if (category===paymentHighlights.dividend) return kind==='income';
    if (category===paymentHighlights.late||category===paymentHighlights.card) return kind==='expense';
    return true;
  }).map(category=>[category,category]),selected);
  const form=modal(tx?'Edit transaction':'Add transaction',`<div class="form-grid">
    <label class="field full">Description<input name="name" required maxlength="100" value="${safe(tx?.name??'')}" placeholder="e.g. Monthly salary" autofocus></label>
    <label class="field">Type<select name="kind">${options([['expense','Expense'],['income','Income'],...(a.length>1?[['transfer','Transfer']]:[])],tx?.kind??'expense')}</select></label>
    <label class="field">Date<input name="date" type="date" required max="${localDate()}" value="${tx?.date??localDate()}"></label>
    <label class="field"><span data-account-label>Account</span><select name="account">${accountOptions(tx?.account??defaultAccount)}</select></label>
    <label class="field" data-category>Category<select name="category">${categoryOptions(tx?.kind??'expense',tx?.category??'Other')}</select></label>
    <label class="field" data-to>To account<select name="to">${accountOptions(tx?.to)}</select></label>
    <label class="field"><span data-amount-label>Amount</span><input name="amount" type="number" step="any" min="0.000001" max="1000000000000" required value="${tx?.amount??''}" placeholder="0.00"></label>
    <label class="field" data-received><span data-received-label>Amount received</span><input name="received" type="number" step="any" min="0.000001" max="1000000000000" value="${tx?.received??''}" placeholder="0.00"></label>
    </div>`,async data=>{
    const name=data.get('name').trim(), kind=data.get('kind'), account=data.get('account'), to=data.get('to'), amount=Number(data.get('amount'));
    if(!name) throw new Error('Enter a description.');
    if(kind==='transfer'&&account===to) throw new Error('Choose two different accounts for a transfer.');
    const next={id:tx?.id??crypto.randomUUID(),name,kind,account,amount,date:data.get('date'),category:kind==='transfer'?'Transfer':data.get('category')};
    if(kind==='transfer') {
      next.to=to;
      next.received=data.has('received')?Number(data.get('received')):amount;
    }
    await save({...ledger,transactions:tx?ledger.transactions.map(x=>x.id===id?next:x):[...ledger.transactions,next]});
    notice(tx?'Transaction updated.':'Transaction added.');
  },tx?'Save transaction':'Add transaction',tx?deleteAction(tx.name,'transaction',tx.id):'');
  function fields() {
    const transfer=form.elements.kind.value==='transfer';
    const from=a.find(x=>x.id===form.elements.account.value);
    if(transfer&&form.elements.to.value===from.id) form.elements.to.value=a.find(x=>x.id!==from.id).id;
    const to=a.find(x=>x.id===form.elements.to.value);
    const convertTransfer=transfer&&from.currency!==to.currency;
    for(const [name,visible] of [['to',transfer],['category',!transfer],['received',convertTransfer]]) {
      form.querySelector('[data-'+name+']').style.display=visible?'':'none';
      form.elements[name].disabled=!visible;
    }
    form.elements.received.required=convertTransfer;
    form.querySelector('[data-account-label]').textContent=transfer?'From account':'Account';
    form.querySelector('[data-amount-label]').textContent=`${transfer?'Amount sent':'Amount'} (${from.currency})`;
    form.querySelector('[data-received-label]').textContent=`Amount received (${to.currency})`;
  }
  form.elements.kind.addEventListener('change',()=>{
    const field=form.elements.category;
    const selected=field.value;
    field.innerHTML=categoryOptions(form.elements.kind.value,selected);
    if(field.value!==selected) field.value='Other';
  });
  for(const name of ['kind','account','to']) form.elements[name].addEventListener('change',fields);
  fields();
}
function rateForm() {
  const form=modal('Exchange rates',`<p>Enter the USD value of one unit. Dashboard totals use these estimates. Account balances keep their original currency.</p>
    <div class="form-grid"><label class="field">Currency<select name="code">${options(Object.entries(currencies).filter(([code])=>code!=='USD').map(([code,[,name]])=>[code,code+' · '+name]),'EUR')}</select></label>
    <label class="field">USD per unit<input name="fx" type="number" step="any" min="0.000000001" required></label></div>`,async data=>{
    await save({...ledger,rates:{...ledger.rates,[data.get('code')]:Number(data.get('fx'))}});
    notice('Exchange rate updated.');
  });
  function fill() {form.elements.fx.value=rate(ledger,form.elements.code.value);}
  form.elements.code.addEventListener('change',fill);
  fill();
}
function deleteForm({id,kind,label}) {
  if(kind==='account'&&ledger.transactions.some(tx=>tx.account===id||tx.to===id)) {
    notice('Remove the account’s transactions before deleting it.');
    return;
  }
  if(kind==='family member'&&(ledger.reminders ?? []).some(item=>item.memberId===id)) {
    notice('Reassign this person’s reminders before removing the profile.');
    return;
  }
  modal('Delete '+kind,`<p>Remove <strong>${safe(label)}</strong> ${kind==='asset'?'and its valuation history ':''}from this ledger?</p>`,async()=>{
    const key={account:'accounts',asset:'assets',due:'dues',transaction:'transactions','family member':'people',document:'reminders'}[kind];
    await save({...ledger,[key]:ledger[key].filter(entry=>entry.id!==id)});
    notice(kind[0].toUpperCase()+kind.slice(1)+' deleted.');
  },'Delete');
}
function startForm() {
  modal('Start your ledger','<p>Create an empty ledger for your own accounts and transactions. Changes you made to sample data will be cleared.</p>',async()=>{
    await save(emptyLedger(ledger.base),true);
    go('accounts');
    notice('Your ledger is ready.');
  },'Start my ledger');
}
function exportCsv() {
  const csvCell=x=>{
    const value=String(x??'');
    return '"'+(/^[=+\-@\t\r]/.test(value)&&typeof x==='string'?"'":'')+value.replaceAll('"','""')+'"';
  };
  const rows=[['Date','Description','Type','Category','Account','Amount','Currency','To account','Amount received','Received currency']];
  for(const tx of txList().filter(matches)) {
    const a=ledger.accounts.find(x=>x.id===tx.account),to=ledger.accounts.find(x=>x.id===tx.to);
    rows.push([tx.date,tx.name,tx.kind,tx.category,a.name,tx.amount*(tx.kind==='income'?1:-1),a.currency,to?.name,tx.received,to?.currency]);
  }
  const url=URL.createObjectURL(new Blob([rows.map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url; link.download='borderless-transactions.csv'; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  notice('CSV exported.');
}
function go(page) {
  if(!Object.hasOwn(routes,page)) page='overview';
  if(location.hash!=='#'+page) history.pushState(null,'','#'+page);
  ui.page=page;
  render();
  window.scrollTo(0,0);
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button[data-action]');
  if(!button) return;
  const {action,page,days,id,account}=button.dataset;
  if(action==='navigate') go(page);
  if(action==='holdings') {
    go('accounts');
    document.querySelector('.holdings').scrollIntoView({block:'start'});
  }
  if(action==='period') {ui.period=Number(days); render(); app.querySelector(`[data-days="${days}"]`)?.focus();}
  if(action==='account') accountForm(id);
  if(action==='schedule') showRepayment(id);
  if(action==='repayment-terms') showRepayment(id,true);
  if(action==='asset') assetForm(id);
  if(action==='due') dueForm(id);
  if(action==='person') personForm(id);
  if(action==='reminder') reminderForm(id);
  if(action==='document-view') documentDetails(id);
  if(action==='document-pin') pinDocument(id,button);
  if(action==='document-copy') copyDocumentReference(id);
  if(action==='reminder-calendar') downloadReminders();
  if(action==='pay-due') payDueForm(id);
  if(action==='highlights') {
    ui.filter='highlights';
    ui.search='';
    go('activity');
  }
  if(action==='transaction') transactionForm(id,account);
  if(action==='rates') rateForm();
  if(action==='start') startForm();
  if(action==='delete') deleteForm(button.dataset);
  if(action==='export') exportCsv();
  if(action==='close') dialog.close();
});
document.addEventListener('input',event=>{
  if(event.target.matches('[data-document-search]')) {
    ui.documentSearch=event.target.value;
    document.querySelector('#document-list').innerHTML=documentRows();
  }
  if(event.target.matches('[data-search]')) {
    ui.search=event.target.value;
    document.querySelector('#activity-list').innerHTML=activityRows();
  }
});
document.addEventListener('change',async event=>{
  const field=event.target;
  if(field.dataset.change==='filter') {ui.filter=field.value; document.querySelector('#activity-list').innerHTML=activityRows();}
  if(field.dataset.change==='base') {
    field.disabled=true;
    try {await save({...ledger,base:field.value});}
    catch(e){notice(e.message); render();}
  }
});
window.addEventListener('popstate',()=>go(location.hash.slice(1)));
ui.page=Object.hasOwn(routes,location.hash.slice(1))?location.hash.slice(1):'overview';
render();
async function loadSession() {
  try {
    const identity=await fetch('/api/profile',{cache:'no-store'});
    if(!identity.ok) throw new Error('Sign in required.');
    profile=await identity.json();
    const response=await fetch('/api/ledger',{cache:'no-store'});
    if(!response.ok) throw new Error('Connection failed.');
    const data=await response.json();
    if(data.userId!==profile.id) throw new Error('Account changed. Reload.');
    connected=true; revision=data.revision;
    ledger=data.ledger||emptyLedger(); ui.demo=false;
    ui.sync=response.headers.get('X-Borderless-Preview')?'Preview session':'Private cloud ledger';
  } catch {connected=false; ledger=emptyLedger(); revision=0; ui.demo=false; ui.sync='Cloud unavailable — reload to reconnect';}
  loading=false; render();
}
function clearSession() {
  profile=null; connected=false; ledger=emptyLedger(); revision=0;
  ui.search=''; ui.documentSearch='';
  if(dialog.open) dialog.close(); render();
}
window.addEventListener('pageshow',event=>{if(event.persisted) {clearSession(); loading=true; render(); loadSession();}});
await loadSession();
