export const currencies = {
  USD:['🇺🇸','US Dollar',1], EUR:['🇪🇺','Euro',1.08], GBP:['🇬🇧','British Pound',1.27],
  AED:['🇦🇪','UAE Dirham',.2723], INR:['🇮🇳','Indian Rupee',.012], SGD:['🇸🇬','Singapore Dollar',.74],
  AUD:['🇦🇺','Australian Dollar',.65], CAD:['🇨🇦','Canadian Dollar',.72], CHF:['🇨🇭','Swiss Franc',1.13],
  JPY:['🇯🇵','Japanese Yen',.0067], HKD:['🇭🇰','Hong Kong Dollar',.128], PHP:['🇵🇭','Philippine Peso',.017],
  THB:['🇹🇭','Thai Baht',.029], MXN:['🇲🇽','Mexican Peso',.057], NZD:['🇳🇿','New Zealand Dollar',.58],
  SAR:['🇸🇦','Saudi Riyal',.2667], CNY:['🇨🇳','Chinese Yuan',.14], ZAR:['🇿🇦','South African Rand',.055],
  PLN:['🇵🇱','Polish Zloty',.25], BRL:['🇧🇷','Brazilian Real',.18], KRW:['🇰🇷','South Korean Won',.00073],
  KWD:['🇰🇼','Kuwaiti Dinar',3.25], QAR:['🇶🇦','Qatari Riyal',.2747], MYR:['🇲🇾','Malaysian Ringgit',.22],
  BHD:['🇧🇭','Bahraini Dinar',2.66], OMR:['🇴🇲','Omani Rial',2.60], IDR:['🇮🇩','Indonesian Rupiah',.000062],
  VND:['🇻🇳','Vietnamese Dong',.000039], EGP:['🇪🇬','Egyptian Pound',.020], PKR:['🇵🇰','Pakistani Rupee',.0036]
};
export const types = {
  bank:{label:'Bank account',icon:'bank',color:'blue'},
  savings:{label:'Savings account',icon:'wallet',color:'green'},
  card:{label:'Credit card',icon:'card',color:'purple'},
  loan:{label:'Loan',icon:'loan',color:'orange'},
  chit:{label:'Claimed chitty / chitty loan',icon:'loan',color:'purple'},
  unclaimed_chit:{label:'Unclaimed chitty',icon:'wallet',color:'green'}
};
export const assetTypes = {
  property:{label:'Property',icon:'home',color:'blue'},
  gold:{label:'Gold',icon:'gold',color:'orange'},
  stock:{label:'Stocks',icon:'trend',color:'green'},
  other:{label:'Other asset',icon:'wallet',color:'purple'}
};
export const paymentHighlights = {
  late:'Late payment charges',
  card:'Credit card interest',
  dividend:'Chitty dividend'
};
export const categories = ['Salary','Housing','Groceries','Dining','Transport','Travel','Shopping','Health','Utilities','Interest','Fees',...Object.values(paymentHighlights),'Other'];
export const dueTypes = {
  rent:{label:'Rent',icon:'home'},
  internet:{label:'Internet',icon:'globe'},
  insurance:{label:'Insurance renewal',icon:'calendar'},
  loan:{label:'Loan EMI',icon:'loan'},
  chitty:{label:'Chitty payment',icon:'wallet'},
  other:{label:'Other due',icon:'calendar'}
};
export const dueFrequencies = {once:'One-time',monthly:'Monthly',yearly:'Yearly'};
export const relationships = {self:'Self',partner:'Partner',child:'Child',parent:'Parent',sibling:'Sibling',other:'Other family member'};
export const reminderTypes = {
  passport:'Passport',visa:'Visa or residence permit',rent:'Rental agreement',
  id:'National ID',license:'Driving licence',insurance:'Insurance',birth:'Birth certificate',
  document:'Other document',other:'Other reminder'
};
export const reminderLeadDays = [90,60,30,14,7,1];
export const defaultReminderDays = [30,7,0];
export const daysUntil = (date,today=localDate()) => (Date.parse(date)-Date.parse(today))/86400000;
export const isLoan = type => type === 'loan' || type === 'chit';
export const isInstallment = type => isLoan(type) || type === 'unclaimed_chit';
export const isDebt = type => type === 'card' || isLoan(type);
export const localDate = (date = new Date()) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
export const ago = days => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return localDate(date);
};
export function emptyLedger(base = 'USD') {
  return {base,rates:{},accounts:[],transactions:[],assets:[],dues:[],people:[],reminders:[]};
}
export function demoLedger() {
  const accounts = [
    {id:'wise',name:'Wise Borderless',type:'bank',currency:'USD',opening:18320},
    {id:'n26',name:'N26 Standard',type:'bank',currency:'EUR',opening:7450},
    {id:'hsbc',name:'HSBC Savings',type:'savings',currency:'GBP',opening:6200},
    {id:'enbd',name:'Emirates NBD',type:'bank',currency:'AED',opening:29400},
    {id:'amex',name:'Amex Gold',type:'card',currency:'USD',opening:-2389,limit:7500,apr:22.9},
    {id:'loan',name:'Relocation Loan',type:'loan',currency:'GBP',opening:-5100,limit:8000,repayment:{apr:7.5,months:24,firstDate:ago(-10)}},
    {id:'chit',name:'Chitty Loan',type:'chit',currency:'INR',opening:-80000,limit:120000,repayment:{apr:0,months:8,firstDate:ago(-15),payment:10000}}
  ];
  const sample = [
    ['Salary deposit',1,'wise','income','Salary',4250],
    ['Apartment rent',3,'n26','expense','Housing',1250],
    ['Coffee & Co.',5,'wise','expense','Dining',18.65],
    ['Monthly savings',8,'wise','transfer','Transfer',500,'hsbc',390],
    ['Local market',10,'enbd','expense','Groceries',225.4],
    ['Card payment',13,'wise','transfer','Transfer',300,'amex',300],
    ['Metro pass',17,'n26','expense','Transport',54],
    ['Work supplies',20,'amex','expense','Shopping',280],
    ['Electric bill',25,'enbd','expense','Utilities',380],
    ['Co-working pass',30,'n26','expense','Other',215],
    ['Late payment charge',7,'amex','expense',paymentHighlights.late,25],
    ['Credit card interest',12,'amex','expense',paymentHighlights.card,48.2],
    ['Chitty dividend',19,'wise','income',paymentHighlights.dividend,30]
  ];
  for(let month=1;month<=12;month++){
    const day = month * 28 + 5;
    sample.push(['Salary deposit',day,'wise','income','Salary',4050 + month * 17]);
    sample.push(['Apartment rent',day-4,'n26','expense','Housing',1250]);
    sample.push(['Living expenses',day-9,'wise','expense','Other',1150 + ((month*631)%910)]);
    sample.push(['Shopping',day-16,'amex','expense','Shopping',290 + ((month*343)%650)]);
    sample.push(['Card payment',day-20,'wise','transfer','Transfer',550,'amex',550]);
  }
  const transactions = sample.map(([name,days,account,kind,category,amount,to,received],i)=>({
    id:'demo-'+i,name,date:ago(days),account,kind,category,amount,
    ...(kind==='transfer'?{to,received}:{})
  }));
  const target = {wise:18440.35,n26:8120,hsbc:7440,enbd:22163.25,amex:-1989,loan:-5037,chit:-80000};
  const changes = balanceMap({accounts,transactions});
  for(const account of accounts) account.opening = target[account.id] - (changes.get(account.id) - account.opening);
  const dues = [
    ['rent','Apartment rent','EUR',1250,3,'monthly'],
    ['internet','Home internet','AED',299,6,'monthly'],
    ['insurance','Health insurance renewal','USD',540,24,'yearly']
  ].map(([type,name,currency,amount,days,frequency])=>{
    const date=ago(-days);
    return {id:'demo-due-'+type,type,name,currency,amount,date,frequency,day:Number(date.slice(-2))};
  });
  const reminders=[
    ['passport','Passport renewal','self',20,'Immigration office'],
    ['visa','Residence visa','example-partner',8,'Immigration office'],
    ['rent','Apartment rental agreement','household',75,'Building management']
  ].map(([type,name,memberId,days,issuer])=>({
    id:'demo-reminder-'+type,type,name,memberId,date:ago(-days),issuer,leadDays:defaultReminderDays,
    ...(type==='passport'?{reference:'Sample 4821',pinned:true}:{})
  }));
  reminders.push({id:'demo-birth-certificate',name:'Birth certificate',memberId:'self',type:'birth',leadDays:defaultReminderDays});
  return {...emptyLedger(),accounts,transactions,dues,reminders,people:[{id:'example-partner',name:'Alex',relationship:'partner'}]};
}
export function reminderDigest(reminders, today) {
  const groups=new Map();
  for(const reminder of reminders ?? []) {
    if(!reminder.date) continue;
    const days=daysUntil(reminder.date,today);
    if(!reminder.leadDays.includes(days)) continue;
    const key=reminder.type+'-'+reminder.date;
    const group=groups.get(key)??{type:reminderTypes[reminder.type],date:reminder.date,days,count:0};
    group.count++;
    groups.set(key,group);
  }
  return [...groups.values()].sort((a,b)=>a.days-b.days||a.type.localeCompare(b.type));
}
export const dueIsPaid = due => due.frequency==='once' && Boolean(due.paidOn);
function shiftedMonth(isoDate, months, anchorDay = Number(isoDate.slice(-2))) {
  const date = new Date(isoDate+'T00:00:00Z');
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth()+months);
  const endOfMonth = new Date(date);
  endOfMonth.setUTCMonth(date.getUTCMonth()+1,0);
  date.setUTCDate(Math.min(anchorDay,endOfMonth.getUTCDate()));
  return date.toISOString().split('T')[0];
}
export function nextDueDate(due) {
  return shiftedMonth(due.date,due.frequency==='yearly'?12:1,due.day);
}
export function recordDuePayment(due, date) {
  return {...due,paidOn:date,...(due.frequency==='once'?{}:{date:nextDueDate(due)})};
}
export function transactionHighlight(tx, accountType) {
  const name=tx.name.toLowerCase();
  if (tx.kind==='income' && (tx.category===paymentHighlights.dividend || /\bchit(?:t?[yi])?[\s-]+dividend\b/.test(name))) return 'dividend';
  if (tx.kind!=='expense') return;
  if (tx.category===paymentHighlights.late || /\blate[\s-]+(?:payment[\s-]+)?(?:fees?|charges?|penalt(?:y|ies))\b/.test(name)) return 'late';
  if (tx.category===paymentHighlights.card || /\bcredit[\s-]+card[\s-]+interest\b/.test(name) ||
      (accountType==='card' && tx.category==='Interest')) return 'card';
}
export function repaymentSchedule(outstanding, currency, terms, maxRows = terms.months) {
  const {apr,months,firstDate,payment}=terms;
  if(months===0) return {rows:[],interest:0,total:0,remaining:Math.max(0,outstanding),belowInterest:false};
  const precision=new Intl.NumberFormat('en',{style:'currency',currency}).resolvedOptions().maximumFractionDigits;
  const units=10**precision;
  const rate=apr/1200;
  let balance=Math.max(0,Math.round(outstanding*units));
  const custom=payment!==undefined;
  const calculated=rate===0?balance/months:balance*rate/-Math.expm1(-months*Math.log1p(rate));
  const installment=custom?Math.round(payment*units):Math.max(1,Math.round(calculated));
  const rows=[];
  const belowInterest=custom && balance>0 && installment<=Math.round(balance*rate);
  let totalInterest=0, totalPaid=0;
  if(!belowInterest) {
    for(let month=0;month<Math.min(months,maxRows)&&balance>0;month++) {
      const interest=Math.round(balance*rate);
      const due=balance+interest;
      const paid=!custom&&month===months-1?due:Math.min(installment,due);
      const principal=paid-interest;
      balance-=principal;
      totalInterest+=interest;
      totalPaid+=paid;
      rows.push({date:shiftedMonth(firstDate,month),payment:paid/units,interest:interest/units,principal:principal/units,balance:balance/units});
    }
  }
  return {rows,interest:totalInterest/units,total:totalPaid/units,remaining:balance/units,belowInterest};
}
export function contributionSchedule(terms, maxRows=terms.months) {
  const rows=Array.from({length:Math.min(terms.months,maxRows)},(_,i)=>({date:shiftedMonth(terms.firstDate,i),payment:terms.payment}));
  return {rows,total:rows.reduce((sum,row)=>sum+row.payment,0)};
}
export function loanDues(ledger, balances = balanceMap(ledger)) {
  const dues=[];
  for(const account of ledger.accounts) {
    if(account.type==='unclaimed_chit' && account.repayment?.months>0) {
      const next=contributionSchedule(account.repayment,1).rows[0];
      dues.push({loanId:account.id,name:account.name,type:'chitty',currency:account.currency,date:next.date,amount:next.payment});
      continue;
    }
    const outstanding=-balances.get(account.id);
    if(!isLoan(account.type)||!account.repayment||outstanding<=0) continue;
    const next=repaymentSchedule(outstanding,account.currency,account.repayment,1).rows[0];
    if(!next) continue;
    dues.push({
      loanId:account.id,name:account.name,type:account.type==='chit'?'chitty':'loan',
      currency:account.currency,date:next.date,amount:next.payment
    });
  }
  return dues;
}
export const rate = (ledger, code) => ledger.rates[code] ?? currencies[code][2];
export const convert = (ledger, value, code) => value * rate(ledger,code) / rate(ledger,ledger.base);
export function assetValueAt(asset, through = localDate()) {
  return asset.valuations.findLast(entry=>entry.date<=through)?.value ?? 0;
}
export function assetTotalAt(ledger, through = localDate()) {
  return (ledger.assets ?? []).reduce((total,asset)=>total+convert(ledger,assetValueAt(asset,through),asset.currency),0);
}
export function balanceMap(ledger, through = '9999-12-31') {
  const balances = new Map(ledger.accounts.map(account=>[account.id,account.opening]));
  for(const tx of ledger.transactions) {
    if(tx.date > through) continue;
    balances.set(tx.account, balances.get(tx.account) + (tx.kind==='income'?tx.amount:-tx.amount));
    if(tx.kind==='transfer') balances.set(tx.to, balances.get(tx.to)+tx.received);
  }
  return balances;
}
export function netImpact(ledger, tx, accounts) {
  const account = accounts.get(tx.account);
  const amount = convert(ledger,tx.amount,account.currency);
  if(tx.kind==='income') return amount;
  if(tx.kind==='expense') return -amount;
  return convert(ledger,tx.received,accounts.get(tx.to).currency)-amount;
}
const string = (value,max=100) => typeof value==='string' && value.length>0 && value.length<=max;
const num = (value) => Number.isFinite(value) && Math.abs(value)<=1e12;
const positive = (value) => num(value) && value>0;
const validApr = value => typeof value==='number' && value>=0 && value<=1000;
const validDate = value => typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
export function validDocumentLink(value) {
  if(!string(value,1000)) return false;
  try {
    const link=new URL(value);
    return link.protocol==='https:' && !link.username && !link.password;
  } catch {
    return false;
  }
}
function validHousehold(people,reminders) {
  if (!Array.isArray(people) || people.length>100 || !Array.isArray(reminders) || reminders.length>1000) return false;
  const members=new Set(['self','household']);
  let selfProfile=false;
  for(const person of people) {
    if (!person || !string(person.id) || !string(person.name,80) || !Object.hasOwn(relationships,person.relationship)) return false;
    if (person.id==='self') {
      if (selfProfile || person.relationship!=='self') return false;
      selfProfile=true;
    } else {
      if (members.has(person.id) || person.relationship==='self') return false;
      members.add(person.id);
    }
  }
  const ids=new Set();
  for(const item of reminders) {
    if (!item || !string(item.id) || ids.has(item.id) || !string(item.name) || !Object.hasOwn(reminderTypes,item.type) ||
        !members.has(item.memberId) || (item.date!==undefined && !validDate(item.date)) ||
        (item.issuer!==undefined && !string(item.issuer)) ||
        (item.reference!==undefined && !string(item.reference,80)) ||
        (item.link!==undefined && !validDocumentLink(item.link)) ||
        (item.pinned!==undefined && typeof item.pinned!=='boolean') ||
        (item.notes!==undefined && !string(item.notes,500)) ||
        !Array.isArray(item.leadDays) || !item.leadDays.includes(0) || new Set(item.leadDays).size!==item.leadDays.length ||
        !item.leadDays.every(day=>day===0||reminderLeadDays.includes(day))) return false;
    ids.add(item.id);
  }
  return true;
}
function validRepayment(terms) {
  return terms && validApr(terms.apr) && Number.isInteger(terms.months) && terms.months>=0 && terms.months<=600 &&
    (terms.months===0 || validDate(terms.firstDate)) && (terms.payment===undefined || positive(terms.payment)) &&
    (terms.totalMonths===undefined || (Number.isInteger(terms.totalMonths) && terms.totalMonths>=1 && terms.totalMonths<=600 && terms.totalMonths>=terms.months));
}
export function validLedger(ledger) {
  if (!ledger || !Object.hasOwn(currencies,ledger.base) || !ledger.rates || typeof ledger.rates!=='object' || Array.isArray(ledger.rates) ||
      !Array.isArray(ledger.accounts) || ledger.accounts.length>500 || !Array.isArray(ledger.transactions) || ledger.transactions.length>10000) return false;
  if (!Object.entries(ledger.rates).every(([code,value])=>code!=='USD' && Object.hasOwn(currencies,code) && positive(value))) return false;
  if (!validHousehold(ledger.people===undefined?[]:ledger.people,ledger.reminders===undefined?[]:ledger.reminders)) return false;
  if (ledger.dues !== undefined) {
    if (!Array.isArray(ledger.dues) || ledger.dues.length>1000) return false;
    const dueIds = new Set();
    for (const due of ledger.dues) {
      if (!due || !string(due.id) || dueIds.has(due.id) || !string(due.name) ||
          !Object.hasOwn(dueTypes,due.type) || !Object.hasOwn(currencies,due.currency) ||
          !Object.hasOwn(dueFrequencies,due.frequency) || !positive(due.amount) || !validDate(due.date) ||
          !Number.isInteger(due.day) || due.day<1 || due.day>31 ||
          (due.paidOn!==undefined && !validDate(due.paidOn))) return false;
      dueIds.add(due.id);
    }
  }
  if (ledger.assets !== undefined) {
    if (!Array.isArray(ledger.assets) || ledger.assets.length>500) return false;
    const assetIds = new Set();
    for (const asset of ledger.assets) {
      if (!asset || !string(asset.id) || assetIds.has(asset.id) || !string(asset.name) ||
          !Object.hasOwn(assetTypes,asset.type) || !Object.hasOwn(currencies,asset.currency) ||
          !Array.isArray(asset.valuations) || !asset.valuations.length || asset.valuations.length>2000) return false;
      let previous = '';
      for (const entry of asset.valuations) {
        if (!entry || !validDate(entry.date) || entry.date<=previous ||
            !num(entry.value) || entry.value<0) return false;
        previous = entry.date;
      }
      assetIds.add(asset.id);
    }
  }
  const accountIds = new Set();
  for(const account of ledger.accounts) {
    if (!account || !string(account.id) || accountIds.has(account.id) || !string(account.name) ||
        !Object.hasOwn(currencies,account.currency) || !Object.hasOwn(types,account.type) || !num(account.opening) ||
        (account.limit!==undefined && !positive(account.limit)) ||
        (account.apr!==undefined && (account.type!=='card' || !validApr(account.apr))) ||
        (account.repayment!==undefined && (!isInstallment(account.type) || !validRepayment(account.repayment))) ||
        (account.type==='unclaimed_chit' && (!account.repayment || !positive(account.repayment.payment) || !account.repayment.totalMonths)) ||
        (account.details!==undefined && !validAccountDetails(account.details))) return false;
    accountIds.add(account.id);
  }
  const txIds = new Set();
  for(const tx of ledger.transactions) {
    if(!tx || !string(tx.id) || txIds.has(tx.id) || !string(tx.name) || !accountIds.has(tx.account) ||
       !/^\d{4}-\d{2}-\d{2}$/.test(tx.date) || !Number.isFinite(Date.parse(tx.date)) || !positive(tx.amount)) return false;
    if(tx.kind==='transfer') {
      if(tx.account===tx.to || !accountIds.has(tx.to) || !positive(tx.received)) return false;
    } else if(!['income','expense'].includes(tx.kind)||!categories.includes(tx.category)) return false;
    txIds.add(tx.id);
  }
  return true;
}
function validAccountDetails(details) {
  if(!details || typeof details!=='object' || Array.isArray(details)) return false;
  return Object.entries(details).every(([key,value])=> {
    if(['provider','accountNumber','schemeNumber'].includes(key)) return string(value,100);
    if(key==='notes') return string(value,1000);
    if(['startDate','maturityDate'].includes(key)) return validDate(value);
    return false;
  }) && (!details.startDate || !details.maturityDate || details.maturityDate>=details.startDate);
}
