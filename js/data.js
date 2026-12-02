/* Nordic Builder AB – deterministisk demodata (fiktiva personer). */
(function () {
  const TODAY = '2026-12-02';

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const R = rng(20261202);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const between = (a, b) => a + R() * (b - a);
  const int = (a, b) => Math.floor(between(a, b + 1));
  const chance = (p) => R() < p;
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const randDate = (from, to) => { const a = new Date(from + 'T12:00:00').getTime(), b = new Date(to + 'T12:00:00').getTime(); return iso(new Date(a + R() * (b - a))); };
  const round = (n, s) => Math.round(n / s) * s;

  const MALE = ['Erik','Lars','Anders','Johan','Per','Mikael','Karl','Fredrik','Magnus','Jonas','Andreas','Daniel','Niklas','Marcus','Mattias','Henrik','Patrik','Oskar','Viktor','Emil','Simon','Gustav','Axel','Filip','Linus','Robin','Sebastian','Tobias','Joakim','Stefan','Peter','Thomas','Ola','Björn','Kristoffer','Hampus','Ludvig','Albin','Anton','Elias','Mohammed','Ali','Ahmed','Omar','Hassan','Mehmet','Nikola','Dragan','Tomasz','Piotr','Arvid','Hugo','Isak','Jesper','Rasmus','Kenneth','Ulf','Göran','Leif','Mats'];
  const FEMALE = ['Anna','Maria','Karin','Sara','Emma','Johanna','Lina','Sofia','Elin','Linnea','Malin','Jenny','Helena','Cecilia','Therese','Frida','Ida','Hanna','Amanda','Julia','Matilda','Ebba','Klara','Maja','Camilla','Louise','Annika','Eva','Kristina','Ulrika','Fatima','Leyla','Amira','Yasmin','Aleksandra','Ewa','Marta','Nora','Alva','Tove','Petra','Åsa','Lena','Sanna'];
  const LAST = ['Andersson','Johansson','Karlsson','Nilsson','Eriksson','Larsson','Olsson','Persson','Svensson','Gustafsson','Pettersson','Jonsson','Jansson','Hansson','Bengtsson','Jönsson','Lindberg','Jakobsson','Magnusson','Olofsson','Lindström','Lindqvist','Lindgren','Berg','Axelsson','Bergström','Lundberg','Lind','Lundgren','Lundqvist','Mattsson','Berglund','Fredriksson','Sandberg','Henriksson','Forsberg','Sjöberg','Wallin','Engström','Eklund','Danielsson','Håkansson','Lundin','Björk','Bergman','Gunnarsson','Holm','Wikström','Samuelsson','Isaksson','Fransson','Bergqvist','Nyström','Holmberg','Arvidsson','Löfgren','Söderberg','Nyberg','Blomqvist','Claesson','Nordström','Mårtensson','Lundström','Ali','Hassan','Yilmaz','Kovačević','Nowak','Petrović','Rahimi','Haddad','Öberg','Sundberg','Strand','Ek','Hedlund','Dahl','Hellström','Sjögren'];

  // Lönenivåer (SEK/mån) per befattningsnivå
  const LEVELS = {
    1: { name: 'L1 Instegsroll', min: 28000, max: 34000 },
    2: { name: 'L2 Kvalificerad', min: 32000, max: 41000 },
    3: { name: 'L3 Specialist', min: 39000, max: 51000 },
    4: { name: 'L4 Senior specialist', min: 47000, max: 63000 },
    5: { name: 'L5 Gruppchef/Expert', min: 58000, max: 80000 },
    6: { name: 'L6 Avdelningschef', min: 76000, max: 108000 },
    7: { name: 'L7 Företagsledning', min: 125000, max: 165000 },
  };

  const DEPTS = [
    { id: 'PRO', name: 'Projekt & Produktion', female: 0.12, mult: 1.0, cc: '1100', head: ['Produktionschef', 6],
      groups: [
        { mgr: ['Projektchef', 5], loc: 'Stockholm', team: 'Stockholm Nord', m: [['Platschef', 4, 2], ['Arbetsledare', 3, 2], ['Snickare', 2, 5], ['Lärling', 1, 1]] },
        { mgr: ['Projektchef', 5], loc: 'Stockholm', team: 'Stockholm Syd', m: [['Platschef', 4, 2], ['Arbetsledare', 3, 2], ['Snickare', 2, 5], ['Lärling', 1, 1]] },
        { mgr: ['Projektchef', 5], loc: 'Göteborg', team: 'Väst', m: [['Platschef', 4, 2], ['Arbetsledare', 3, 2], ['Snickare', 2, 5], ['Lärling', 1, 1]] },
        { mgr: ['Projektchef', 5], loc: 'Malmö', team: 'Syd', m: [['Platschef', 4, 2], ['Arbetsledare', 3, 2], ['Betongarbetare', 2, 5], ['Lärling', 1, 1]] },
        { mgr: null, m: [['Produktionsplanerare', 3, 2], ['Kalkylator', 4, 2]] },
      ] },
    { id: 'TEK', name: 'Projektering & Konstruktion', female: 0.36, mult: 1.03, cc: '1200', head: ['Teknisk chef', 6],
      groups: [
        { mgr: ['Gruppchef Konstruktion', 5], m: [['Konstruktör', 3, 3], ['Senior konstruktör', 4, 3]] },
        { mgr: ['Gruppchef Projektering', 5], m: [['Projekteringsledare', 4, 3], ['BIM-samordnare', 3, 3], ['Installationssamordnare', 4, 2]] },
        { mgr: null, m: [['VVS-ingenjör', 3, 2], ['Elingenjör', 3, 2], ['Geotekniker', 4, 1]] },
      ] },
    { id: 'FAS', name: 'Fastighetsutveckling', female: 0.4, mult: 1.07, cc: '1300', head: ['Chef Fastighetsutveckling', 6],
      groups: [{ mgr: null, m: [['Senior projektutvecklare', 5, 2], ['Projektutvecklare', 4, 4], ['Investeringsanalytiker', 3, 2], ['Förvaltningskoordinator', 2, 1]] }] },
    { id: 'SAL', name: 'Försäljning & Affärsutveckling', female: 0.35, mult: 1.05, cc: '1400', head: ['Försäljningschef', 6],
      groups: [{ mgr: null, m: [['Key account manager', 4, 4], ['Affärsutvecklare', 4, 3], ['Anbudsansvarig', 3, 2], ['Säljkoordinator', 2, 2]] }] },
    { id: 'INK', name: 'Inköp & Logistik', female: 0.4, mult: 0.98, cc: '1500', head: ['Inköpschef', 5],
      groups: [{ mgr: null, m: [['Strategisk inköpare', 4, 3], ['Inköpare', 3, 3], ['Logistikkoordinator', 2, 2]] }] },
    { id: 'KMA', name: 'KMA & Hållbarhet', female: 0.55, mult: 1.0, cc: '1600', head: ['KMA-chef', 5],
      groups: [{ mgr: null, m: [['Hållbarhetsstrateg', 4, 2], ['Miljösamordnare', 3, 2], ['Arbetsmiljöingenjör', 3, 2], ['Kvalitetssamordnare', 3, 1]] }] },
    { id: 'ITD', name: 'IT & Digitalisering', female: 0.27, mult: 1.08, cc: '1700', head: ['IT-chef', 6],
      groups: [{ mgr: null, m: [['Senior utvecklare', 4, 2], ['Utvecklare', 3, 3], ['Systemförvaltare', 3, 2], ['IT-säkerhetsspecialist', 4, 1], ['Dataanalytiker', 3, 1], ['IT-supporttekniker', 2, 2]] }] },
    { id: 'EKO', name: 'Ekonomi', female: 0.65, mult: 1.0, cc: '1800', head: ['CFO', 6],
      groups: [{ mgr: null, m: [['Controller', 4, 2], ['Redovisningsekonom', 3, 3], ['Lönespecialist', 3, 2], ['Ekonomiassistent', 2, 2]] }] },
    { id: 'HR', name: 'HR', female: 0.8, mult: 0.97, cc: '1900', head: ['HR-chef', 6],
      groups: [{ mgr: null, m: [['HR Business Partner', 4, 2], ['HR-specialist', 3, 1], ['Rekryterare', 3, 1], ['HR-koordinator', 2, 1]] }] },
    { id: 'KOM', name: 'Kommunikation & Marknad', female: 0.8, mult: 0.95, cc: '2000', head: ['Kommunikationschef', 5],
      groups: [{ mgr: null, m: [['Kommunikatör', 3, 2], ['Grafisk formgivare', 3, 1], ['Marknadskoordinator', 2, 1]] }] },
  ];
  const LOCS = [['Stockholm', 0.55], ['Göteborg', 0.2], ['Malmö', 0.12], ['Uppsala', 0.08], ['Umeå', 0.05]];
  const pickLoc = () => { let r = R(), a = 0; for (const [l, w] of LOCS) { a += w; if (r < a) return l; } return 'Stockholm'; };

  const usedNames = new Set();
  function makeName(gender) {
    for (let i = 0; i < 200; i++) {
      const f = pick(gender === 'K' ? FEMALE : MALE), l = pick(LAST);
      if (!usedNames.has(f + l)) { usedNames.add(f + l); return [f, l]; }
    }
  }
  const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');

  const employees = [];
  let seq = 1001;
  function mk(title, level, dept, managerId, opts = {}) {
    const gender = opts.gender || (chance(dept.female) ? 'K' : 'M');
    const [firstName, lastName] = opts.name || makeName(gender);
    const age = Math.min(64, Math.max(19, Math.round(between(22, 30) + level * between(2.5, 5.5) + between(-4, 12))));
    const birthYear = 2026 - age;
    const birthDate = `${birthYear}-${pad(int(1, 12))}-${pad(int(1, 28))}`;
    const maxTenure = Math.max(0.2, Math.min(age - 19, 24));
    const tenure = opts.tenure != null ? opts.tenure : Math.min(maxTenure, Math.pow(R(), 1.6) * (6 + level * 2.5) + 0.05);
    const startDate = addDays(TODAY, -Math.round(tenure * 365));
    const band = LEVELS[level];
    const lo = band.min * dept.mult, hi = band.max * dept.mult;
    let pos = Math.min(0.98, Math.max(0.05, 0.25 + tenure / 18 + between(-0.18, 0.22)));
    let salary = lo + (hi - lo) * pos;
    // Inbyggd oförklarad skillnad att hitta i lönekartläggningen
    if (gender === 'K' && (dept.id === 'TEK' || dept.id === 'SAL')) salary *= 0.935;
    salary = round(salary, 100);
    const e = {
      id: 'NB' + seq++, firstName, lastName, gender, birthDate,
      email: `${slug(firstName)}.${slug(lastName)}@nordicbuilder.example`,
      phone: `070-174 06 ${pad(5 + (seq % 95))}`,
      title, level, dept: dept.id, team: opts.team || null, location: opts.loc || pickLoc(), managerId,
      startDate, employmentType: 'Tillsvidare', workPct: 100, status: 'Aktiv',
      salary, agreement: ['Snickare', 'Betongarbetare', 'Lärling'].includes(title) ? 'Byggavtalet' : 'Tjänstemannaavtalet (Almega/Sveriges Byggindustrier)',
      vacationDays: 25 + (age >= 40 ? 3 : 0), vacationUsed: int(8, 24), vacationSaved: int(0, 12),
      sickDays12m: Math.round(Math.pow(R(), 2.5) * 22),
      emergency: { name: makeName(chance(0.5) ? 'K' : 'M').join(' '), relation: pick(['Partner', 'Make/maka', 'Förälder', 'Syskon']), phone: `070-174 06 ${pad(5 + int(0, 94))}` },
      skills: [], endDate: null, flightRisk: 'Låg',
    };
    employees.push(e);
    return e;
  }

  const SKILLS = {
    PRO: ['Produktionsplanering', 'Arbetsmiljö (BAS-U)', 'Betong', 'Trä/stomme', 'Ekonomistyrning', 'Ledarskap', 'Heta arbeten', 'Ställning'],
    TEK: ['Revit', 'Tekla', 'BIM-samordning', 'FEM-beräkning', 'Installationer', 'Eurokoder', 'Solibri'],
    FAS: ['Kalkylering', 'Detaljplan', 'Förhandling', 'Hyresmarknad', 'Excel-modellering'],
    SAL: ['Anbudsarbete', 'LOU', 'Förhandling', 'CRM', 'Partnering'],
    INK: ['LOU', 'Leverantörsutveckling', 'Avtalsrätt', 'Logistik', 'Hållbar upphandling'],
    KMA: ['ISO 14001', 'ISO 45001', 'LCA', 'Miljöbyggnad', 'Riskanalys'],
    ITD: ['TypeScript', 'Azure', 'Power BI', 'Python', 'ITIL', 'Säkerhet', 'Dataplattform'],
    EKO: ['Koncernredovisning', 'Lön', 'Projektredovisning', 'IFRS', 'Power BI'],
    HR: ['Arbetsrätt', 'Rekrytering', 'Löneprocess', 'Förhandling', 'People analytics'],
    KOM: ['Copywriting', 'Figma', 'Varumärke', 'Sociala medier', 'Internkommunikation'],
  };

  // Ledning
  const ledning = { id: 'LED', name: 'Företagsledning', female: 0.5, mult: 1, cc: '1000' };
  const ceo = mk('VD', 7, ledning, null, { gender: 'K', name: ['Katarina', 'Holmgren'], tenure: 6.4, loc: 'Stockholm' });
  mk('VD-assistent', 2, ledning, ceo.id, { loc: 'Stockholm', gender: 'K' });

  for (const d of DEPTS) {
    const head = mk(d.head[0], d.head[1], d, ceo.id, { loc: d.id === 'PRO' || d.id === 'HR' ? 'Stockholm' : pickLoc(), tenure: between(3, 14) });
    if (d.id === 'HR') { head.firstName = 'Johanna'; head.lastName = 'Ekström'; head.gender = 'K'; head.email = 'johanna.ekstrom@nordicbuilder.example'; }
    for (const g of d.groups) {
      let mgr = head;
      if (g.mgr) mgr = mk(g.mgr[0], g.mgr[1], d, head.id, { loc: g.loc, team: g.team, tenure: between(3, 12) });
      for (const [t, lvl, n] of g.m) for (let i = 0; i < n; i++) mk(t, lvl, d, mgr.id, { loc: g.loc || (chance(0.6) ? mgr.location : undefined), team: g.team });
    }
  }
  const byId = Object.fromEntries(employees.map((e) => [e.id, e]));

  // Specifika demopersoner
  const hrHead = employees.find((e) => e.title === 'HR-chef');
  const demoManager = employees.find((e) => e.title === 'Projektchef' && e.team === 'Stockholm Nord');
  demoManager.firstName = 'Marcus'; demoManager.lastName = 'Lindqvist'; demoManager.gender = 'M'; demoManager.email = 'marcus.lindqvist@nordicbuilder.example';
  const demoEmployee = employees.find((e) => e.title === 'Arbetsledare' && e.managerId === demoManager.id);
  demoEmployee.firstName = 'Sara'; demoEmployee.lastName = 'Nowak'; demoEmployee.gender = 'K'; demoEmployee.email = 'sara.nowak@nordicbuilder.example';

  // Statusar och anställningsformer
  const nonMgr = employees.filter((e) => e.level <= 4 && e.id !== demoEmployee.id);
  const shuffled = nonMgr.slice().sort(() => R() - 0.5);
  shuffled.slice(0, 4).forEach((e) => { e.status = 'Föräldraledig'; e.workPct = 0; });
  shuffled[4].status = 'Tjänstledig';
  shuffled.slice(5, 8).forEach((e) => { e.employmentType = 'Visstid'; e.endDate = randDate('2027-02-01', '2027-08-31'); });
  shuffled.slice(8, 11).forEach((e) => { e.workPct = pick([75, 80, 90]); });
  // Nyanställda senaste tiden (provanställning)
  const recent = shuffled.slice(11, 17);
  recent.forEach((e, i) => { e.startDate = addDays(TODAY, -int(5, 160)); e.employmentType = e.startDate > '2026-06-02' ? 'Provanställning' : 'Tillsvidare'; e.vacationUsed = int(0, 5); e.vacationSaved = 0; });
  // Uppsagda med slutdatum
  shuffled[17].endDate = '2026-12-31'; shuffled[17].status = 'Uppsägningstid';
  shuffled[18].endDate = '2027-01-15'; shuffled[18].status = 'Uppsägningstid';

  for (const e of employees) {
    const pool = SKILLS[e.dept] || ['Ledarskap', 'Strategi', 'Förändringsledning'];
    e.skills = pool.slice().sort(() => R() - 0.5).slice(0, int(2, 4));
    if (e.level >= 5 && !e.skills.includes('Ledarskap')) e.skills.push('Ledarskap');
    // Lönehistorik: årlig revision 1 april
    const hist = []; let s = e.salary; let y = 2026;
    while (true) {
      const date = `${y}-04-01`;
      if (date <= e.startDate) break;
      const pct = between(2.2, 4.8);
      hist.push({ date, salary: s, change: pct, reason: 'Löneöversyn ' + y });
      s = round(s / (1 + pct / 100), 100); y--;
      if (hist.length > 12) break;
    }
    hist.push({ date: e.startDate, salary: s, change: null, reason: 'Anställning' });
    if (hist.length > 1 && chance(0.12)) hist[int(0, hist.length - 2)].reason = 'Befordran';
    e.salaryHistory = hist.reverse();
    e.flightRisk = e.sickDays12m > 14 || (e.salary < (LEVELS[e.level].min * 1.05) && e.startDate < '2022-01-01') ? 'Hög' : chance(0.2) ? 'Medel' : 'Låg';
  }

  // ---- Prestation ----
  const COMP = ['Leverans & resultat', 'Samarbete', 'Säkerhet & kvalitet', 'Kundfokus', 'Utveckling & lärande'];
  const STRENGTHS = ['Tar stort ansvar för helheten och levererar i tid.', 'Mycket uppskattad av kollegor, bidrar till ett gott klimat på arbetsplatsen.', 'Föredöme kring säkerhet – leder skyddsronder med engagemang.', 'Stark problemlösare som hittar praktiska lösningar under press.', 'Bygger förtroende hos beställare och underentreprenörer.', 'Driver digitaliseringen framåt i teamet.', 'Noggrann och strukturerad, få avvikelser i egenkontroller.'];
  const DEVS = ['Delegera mer och coacha yngre kollegor.', 'Utveckla förmågan att kommunicera förändringar tidigt.', 'Fördjupa kunskapen inom ekonomistyrning av projekt.', 'Ta plats i större forum och driva egna initiativ.', 'Prioritera hårdare under perioder med hög belastning.', 'Bli tryggare i BIM-verktygen.'];
  function makeReview(e, done, cycle) {
    const base = Math.max(1, Math.min(5, Math.round(between(1.7, 4.45) + (e.level >= 5 ? 0.25 : 0))));
    const comps = Object.fromEntries(COMP.map((c) => [c, Math.max(1, Math.min(5, base + int(-1, 1)))]));
    const r = { employeeId: e.id, cycle, selfStatus: 'Ej påbörjad', mgrStatus: 'Ej påbörjad', rating: null, potential: null, comps: {}, selfComps: {}, strengths: '', development: '', selfComment: '', goals: '', meetingDate: null };
    const stage = done ? 4 : R();
    if (stage > 0.25 || done) { r.selfStatus = done || stage > 0.45 ? 'Klar' : 'Pågår'; r.selfComps = Object.fromEntries(COMP.map((c) => [c, Math.max(1, Math.min(5, comps[c] + int(0, 1)))])); r.selfComment = pick(['Det här året har jag vuxit mycket i min roll.', 'Stolt över hur vi löste tidplanen i projektet trots förseningar i leveranser.', 'Vill gärna ta mer ansvar framåt.', 'Har haft en tung period men känner att jag är på väg tillbaka.', 'Mest nöjd med samarbetet i teamet.']); }
    if (done || stage > 0.55) {
      r.mgrStatus = done || stage > 0.72 ? 'Klar' : 'Pågår';
      r.comps = comps; r.rating = base; r.potential = Math.max(1, Math.min(3, Math.round(between(0.6, 2.9) + (base >= 4 ? 0.4 : 0))));
      r.strengths = pick(STRENGTHS); r.development = pick(DEVS); r.goals = 'Sätts i samband med OKR-planering Q1.';
      r.meetingDate = done ? randDate('2026-04-10', '2026-05-30') : randDate('2026-11-03', '2026-12-01');
    }
    return r;
  }
  const reviews = [];
  for (const e of employees) {
    if (e.startDate < '2026-03-01' && e.status !== 'Föräldraledig') reviews.push(makeReview(e, true, 'V26'));
    if (e.startDate < '2026-10-01' && e.status !== 'Föräldraledig' && e.status !== 'Tjänstledig') reviews.push(makeReview(e, false, 'H26'));
  }
  const cycles = [
    { id: 'H26', name: 'Medarbetarsamtal hösten 2026', start: '2026-10-20', selfDue: '2026-11-21', mgrDue: '2026-12-18', calibration: '2027-01-14', status: 'Pågår' },
    { id: 'V26', name: 'Medarbetarsamtal våren 2026', start: '2026-03-16', selfDue: '2026-04-10', mgrDue: '2026-05-29', calibration: '2026-06-11', status: 'Avslutad' },
  ];

  // ---- OKR ----
  const headOf = (d) => employees.find((e) => e.dept === d && e.managerId === ceo.id);
  let kseq = 1;
  const KR = (title, start, target, current, unit, owner, dir = 'up') => ({ id: 'KR' + kseq++, title, start, target, current, unit, owner, dir, checkins: [] });
  const objectives = [
    { id: 'O1', level: 'Bolag', parent: null, owner: ceo.id, dept: null, title: 'Branschens säkraste arbetsplatser', period: 'Q4 2026', krs: [
      KR('Olycksfrekvens LTIF (per miljon arbetstimmar)', 5.2, 3.0, 3.8, '', ceo.id, 'down'), KR('Andel projekt med veckovisa skyddsronder', 72, 100, 91, '%', ceo.id), KR('Rapporterade riskobservationer', 0, 1200, 940, 'st', ceo.id)] },
    { id: 'O2', level: 'Bolag', parent: null, owner: ceo.id, dept: null, title: 'Lönsam tillväxt i prioriterade regioner', period: 'Q4 2026', krs: [
      KR('Orderingång (Mkr)', 1400, 2100, 1720, 'Mkr', ceo.id), KR('Projektmarginal', 6.1, 7.5, 6.9, '%', ceo.id), KR('Andel omsättning via ramavtal/partnering', 24, 40, 31, '%', ceo.id)] },
    { id: 'O3', level: 'Bolag', parent: null, owner: ceo.id, dept: null, title: 'Klimatsmart byggande som standard', period: 'Q4 2026', krs: [
      KR('Minskning CO₂e per m² vs 2023', 0, 25, 18, '%', ceo.id), KR('Andel återbrukat/återvunnet byggavfall', 41, 60, 52, '%', ceo.id), KR('Projekt certifierade Svanen/Miljöbyggnad Guld', 0, 3, 2, 'st', ceo.id)] },
    { id: 'O4', level: 'Bolag', parent: null, owner: ceo.id, dept: null, title: 'En arbetsplats där folk vill stanna och växa', period: 'Q4 2026', krs: [
      KR('eNPS', 12, 30, 22, '', ceo.id), KR('Personalomsättning (rullande 12 mån)', 14, 10, 11.2, '%', ceo.id, 'down'), KR('Genomförda medarbetarsamtal hösten 2026', 0, 100, 0, '%', ceo.id)] },
  ];
  const deptObj = [
    ['PRO', 'O1', 'Noll allvarliga olyckor på våra arbetsplatser', [['Skyddsronder genomförda per vecka och projekt', 0, 1, 0.9, 'st'], ['Andel UE med genomförd säkerhetsintroduktion', 80, 100, 96, '%']]],
    ['PRO', 'O2', 'Leverera projekten med bättre marginal', [['Projekt med prognos över kalkyl', 12, 0, 4, 'st', 'down'], ['Snitt projektmarginal produktion', 5.8, 7.2, 6.6, '%']]],
    ['TEK', 'O3', 'Klimatoptimera projekteringen', [['Projekt med LCA i tidigt skede', 30, 100, 75, '%'], ['Andel klimatförbättrad betong', 20, 60, 44, '%']]],
    ['TEK', 'O2', 'Färre ändringar i produktionsskedet', [['ÄTA orsakade av projekteringsfel (Mkr)', 18, 8, 11, 'Mkr', 'down']]],
    ['SAL', 'O2', 'Vinna fler partneringuppdrag', [['Vunna partneringavtal', 0, 4, 3, 'st'], ['Anbudsträffsäkerhet', 22, 35, 29, '%']]],
    ['INK', 'O3', 'Hållbar leverantörskedja', [['Leverantörer med godkänd hållbarhetsbedömning', 40, 90, 68, '%'], ['Samordnade leveranser via byggcentral', 10, 50, 35, '%']]],
    ['KMA', 'O1', 'Proaktivt arbetsmiljöarbete', [['Riskobservationer per 100 anställda/mån', 2, 8, 6.5, 'st'], ['Åtgärdade avvikelser inom 14 dagar', 55, 90, 81, '%']]],
    ['ITD', 'O2', 'Digitala verktyg som sparar tid på bygget', [['Platschefer som använder digital dagbok', 30, 100, 82, '%'], ['Tid för månadsprognos (timmar)', 16, 6, 9, 'h', 'down']]],
    ['ITD', 'O4', 'Säker och stabil IT-miljö', [['Medarbetare med genomförd säkerhetsutbildning', 45, 95, 88, '%']]],
    ['EKO', 'O2', 'Snabbare och träffsäkrare uppföljning', [['Bokslut klart arbetsdag', 9, 5, 6, 'dag', 'down'], ['Prognosavvikelse projekt', 6, 2, 3.1, '%', 'down']]],
    ['HR', 'O4', 'Bättre ledarskap och tydliga karriärvägar', [['Chefer genomgått ledarprogram', 20, 100, 70, '%'], ['Roller med publicerade lönespann', 0, 100, 85, '%'], ['Intern rörlighet (tjänster tillsatta internt)', 15, 30, 24, '%']]],
    ['FAS', 'O2', 'Säkra byggrätter för kommande år', [['Nya byggrätter (BTA, tusen m²)', 0, 40, 26, 'tkvm'], ['Markanvisningar vunna', 0, 3, 1, 'st']]],
    ['KOM', 'O4', 'Starkare arbetsgivarvarumärke', [['Ansökningar per annonserad tjänst', 18, 40, 31, 'st'], ['Följare LinkedIn (tusental)', 6.2, 10, 8.9, 'tn']]],
  ];
  deptObj.forEach(([d, parent, title, krs], i) => {
    const h = headOf(d);
    objectives.push({ id: 'D' + (i + 1), level: 'Avdelning', parent, owner: h.id, dept: d, title, period: 'Q4 2026', krs: krs.map((k) => KR(k[0], k[1], k[2], k[3], k[4], h.id, k[5] || 'up')) });
  });
  // Team/individmål
  objectives.push({ id: 'T1', level: 'Team', parent: 'D1', owner: demoManager.id, dept: 'PRO', title: 'Team Stockholm Nord: säkerhetskultur i världsklass', period: 'Q4 2026', krs: [
    KR('Skyddsronder genomförda (av 13)', 0, 13, 10, 'st', demoManager.id), KR('Riskobservationer från teamet', 0, 60, 41, 'st', demoEmployee.id)] });
  objectives.push({ id: 'I1', level: 'Individ', parent: 'T1', owner: demoEmployee.id, dept: 'PRO', title: 'Bli certifierad BAS-U och leda egna skyddsronder', period: 'Q4 2026', krs: [
    KR('Utbildning BAS-P/U genomförd', 0, 1, 1, 'st', demoEmployee.id), KR('Egna ledda skyddsronder', 0, 6, 3, 'st', demoEmployee.id)] });
  const CMTS = ['Bra fart efter ny rutin.', 'Lite efter plan, åtgärd beslutad på ledningsmöte.', 'På spår.', 'Förseningar hos leverantör påverkar.', 'Över förväntan denna period!', 'Behöver stöd från KMA.'];
  for (const o of objectives) for (const k of o.krs) {
    const n = int(2, 5); let v = k.start;
    for (let i = 0; i < n; i++) {
      v = k.start + (k.current - k.start) * ((i + 1) / n);
      k.checkins.push({ date: addDays('2026-10-01', i * 14 + int(0, 4)), value: Math.round(v * 10) / 10, confidence: pick(['Hög', 'Medel', 'Medel', 'Låg']), comment: pick(CMTS), by: k.owner });
    }
    k.current = k.checkins[k.checkins.length - 1].value;
  }

  // ---- Frånvaro ----
  const leaveTypes = ['Semester', 'Sjukfrånvaro', 'VAB', 'Föräldraledighet', 'Tjänstledighet', 'Komp'];
  const leave = []; let lseq = 1;
  for (const e of employees) {
    if (e.status === 'Föräldraledig') leave.push({ id: 'L' + lseq++, employeeId: e.id, type: 'Föräldraledighet', from: addDays(TODAY, -int(20, 120)), to: addDays(TODAY, int(30, 200)), status: 'Godkänd', note: '' });
    if (e.status === 'Tjänstledig') leave.push({ id: 'L' + lseq++, employeeId: e.id, type: 'Tjänstledighet', from: addDays(TODAY, -40), to: addDays(TODAY, 140), status: 'Godkänd', note: 'Studier' });
    const n = int(0, 2);
    for (let i = 0; i < n; i++) {
      const type = pick(['Semester', 'Semester', 'Semester', 'Sjukfrånvaro', 'VAB', 'Komp']);
      const from = randDate('2026-11-02', '2027-02-20'); const len = type === 'Semester' ? int(2, 14) : int(1, 3);
      const future = from > TODAY;
      leave.push({ id: 'L' + lseq++, employeeId: e.id, type, from, to: addDays(from, len), status: future ? (chance(0.07) ? 'Väntar' : 'Godkänd') : 'Godkänd', note: type === 'Semester' && from > '2026-12-18' && from < '2027-01-05' ? 'Jul & nyår' : '' });
    }
  }
  // Säkerställ jul-semester för många
  employees.filter(() => chance(0.25)).forEach((e) => leave.push({ id: 'L' + lseq++, employeeId: e.id, type: 'Semester', from: '2026-12-21', to: '2027-01-06', status: chance(0.12) ? 'Väntar' : 'Godkänd', note: 'Jul & nyår' }));

  // Säkerställ att demochefen har ansökningar att attestera
  employees.filter((e) => e.managerId === demoManager.id && e.id !== demoEmployee.id).slice(0, 3).forEach((e, i) => leave.push({ id: 'L' + lseq++, employeeId: e.id, type: i === 2 ? 'Tjänstledighet' : 'Semester', from: ['2027-02-15', '2026-12-21', '2027-03-08'][i], to: ['2027-02-19', '2027-01-06', '2027-03-12'][i], status: 'Väntar', note: ['Sportlov', 'Jul & nyår', 'Flytt'][i] }));
  leave.push({ id: 'L' + lseq++, employeeId: demoEmployee.id, type: 'Semester', from: '2027-02-22', to: '2027-02-26', status: 'Väntar', note: 'Skidresa' });

  // ---- Löneöversyn 2027 ----
  const salaryReview = { id: 'LR27', name: 'Löneöversyn 2027', effective: '2027-04-01', budgetPct: 3.4, status: 'Chefer sätter förslag', deadline: '2027-02-13', proposals: {}, managerStatus: {} };
  for (const e of employees) {
    if (e.status === 'Uppsägningstid' || e.level === 7) continue;
    const mgr = e.managerId; if (!mgr) continue;
    if (!(mgr in salaryReview.managerStatus)) salaryReview.managerStatus[mgr] = pick(['Ej påbörjad', 'Utkast', 'Utkast', 'Inskickad']);
    if (salaryReview.managerStatus[mgr] !== 'Ej påbörjad') {
      const rv = reviews.find((r) => r.employeeId === e.id && r.cycle === 'V26');
      const base = rv && rv.rating ? 1.6 + rv.rating * 0.55 : 3.2;
      salaryReview.proposals[e.id] = { pct: Math.round((base + between(-0.6, 0.6)) * 10) / 10, comment: '' };
    }
  }
  salaryReview.managerStatus[demoManager.id] = 'Utkast';

  // ---- Avgångar senaste 12 mån (för attrition) ----
  const leavers = []; const REASONS = ['Ny tjänst hos konkurrent', 'Ny tjänst annan bransch', 'Flytt', 'Pension', 'Studier', 'Arbetsbrist', 'Avslutad visstid', 'Egen uppsägning – lön', 'Egen uppsägning – ledarskap'];
  for (let i = 0; i < 16; i++) {
    const d = pick(DEPTS); const g = chance(d.female) ? 'K' : 'M'; const [f, l] = makeName(g);
    leavers.push({ name: `${f} ${l}`, gender: g, dept: d.id, title: pick(d.groups[0].m)[0], endDate: randDate('2025-12-05', '2026-11-30'), reason: pick(REASONS), voluntary: chance(0.78), tenureYears: Math.round(between(0.3, 9) * 10) / 10 });
  }

  // ---- On/offboarding ----
  const ONB = [['Före start', 'Skicka anställningsavtal för signering'], ['Före start', 'Beställ dator, telefon och arbetskläder'], ['Före start', 'Skapa konton (AD, mejl, ID06)'], ['Före start', 'Utse fadder'], ['Dag 1', 'Välkomstfika och genomgång av kontor/arbetsplats'], ['Dag 1', 'Säkerhetsintroduktion och skyddsutrustning'], ['Vecka 1', 'Introduktion till KMA-systemet'], ['Vecka 1', 'Genomgång av mål och förväntningar med chef'], ['Månad 1', 'Uppföljningssamtal 30 dagar'], ['Månad 3', 'Provanställningssamtal']];
  const OFF = [['Administration', 'Bekräfta uppsägning skriftligt'], ['Administration', 'Slutlön och semesterersättning till lön'], ['Kunskapsöverföring', 'Överlämningsplan för pågående projekt'], ['Utrustning', 'Återlämna dator, telefon, ID06-kort'], ['IT', 'Stäng konton sista dagen'], ['Avslut', 'Exitsamtal'], ['Avslut', 'Utfärda tjänstgöringsintyg']];
  const onboarding = [];
  for (const e of employees.filter((x) => x.startDate > '2026-09-01')) {
    const days = (new Date(TODAY) - new Date(e.startDate)) / 864e5;
    onboarding.push({ id: 'OB-' + e.id, kind: 'Onboarding', employeeId: e.id, name: null, title: e.title, dept: e.dept, date: e.startDate, buddy: employees.find((x) => x.managerId === e.managerId && x.id !== e.id)?.id || null,
      tasks: ONB.map(([phase, t], i) => ({ phase, title: t, done: i < Math.min(ONB.length, Math.floor(days / 9) + 4) })) });
  }
  const preboard = [['Linnea', 'Sjöström', 'K', 'BIM-samordnare', 'TEK', '2027-01-07'], ['Hugo', 'Almqvist', 'M', 'Platschef', 'PRO', '2027-01-11'], ['Nadia', 'Karimi', 'K', 'Controller', 'EKO', '2027-02-01']];
  for (const [f, l, g, t, d, date] of preboard) onboarding.push({ id: 'PB-' + f, kind: 'Onboarding', employeeId: null, name: `${f} ${l}`, title: t, dept: d, date, buddy: null, tasks: ONB.map(([phase, tt], i) => ({ phase, title: tt, done: i < (date < '2027-01-15' ? 2 : 1) })) });
  for (const e of employees.filter((x) => x.status === 'Uppsägningstid')) onboarding.push({ id: 'OF-' + e.id, kind: 'Offboarding', employeeId: e.id, name: null, title: e.title, dept: e.dept, date: e.endDate, buddy: null, tasks: OFF.map(([phase, t], i) => ({ phase, title: t, done: i < 3 })) });

  // ---- Rekrytering ----
  const recruitment = [
    { id: 'R1', title: 'Platschef', dept: 'PRO', location: 'Göteborg', opened: '2026-10-12', stages: { Ansökt: 34, Screening: 9, Intervju: 4, Erbjudande: 1, Anställd: 0 } },
    { id: 'R2', title: 'BIM-samordnare', dept: 'TEK', location: 'Stockholm', opened: '2026-09-02', stages: { Ansökt: 41, Screening: 12, Intervju: 3, Erbjudande: 0, Anställd: 1 } },
    { id: 'R3', title: 'Hållbarhetsstrateg', dept: 'KMA', location: 'Stockholm', opened: '2026-11-04', stages: { Ansökt: 58, Screening: 14, Intervju: 0, Erbjudande: 0, Anställd: 0 } },
    { id: 'R4', title: 'Snickare (3 tjänster)', dept: 'PRO', location: 'Malmö', opened: '2026-10-01', stages: { Ansökt: 22, Screening: 8, Intervju: 6, Erbjudande: 2, Anställd: 0 } },
    { id: 'R5', title: 'Controller', dept: 'EKO', location: 'Stockholm', opened: '2026-08-20', stages: { Ansökt: 67, Screening: 10, Intervju: 4, Erbjudande: 0, Anställd: 1 } },
    { id: 'R6', title: 'Senior utvecklare', dept: 'ITD', location: 'Uppsala', opened: '2026-11-18', stages: { Ansökt: 19, Screening: 3, Intervju: 0, Erbjudande: 0, Anställd: 0 } },
  ];

  // ---- Puls (eNPS) per avdelning ----
  const pulse = {};
  for (const d of [...DEPTS, ledning]) pulse[d.id] = { enps: int(-5, 45), responseRate: int(62, 95), wellbeing: Math.round(between(3.3, 4.4) * 10) / 10 };

  const DEPT_LIST = [ledning, ...DEPTS].map((d) => ({ id: d.id, name: d.name, cc: d.cc }));

  window.NB_SEED = function () {
    return JSON.parse(JSON.stringify({
      version: 3, today: TODAY, company: { name: 'Nordic Builder AB', orgnr: '559XXX-XXXX (fiktivt)', employerFee: 31.42 },
      levels: LEVELS, depts: DEPT_LIST, employees, reviews, cycles, competencies: COMP, objectives, leave, leaveTypes,
      salaryReview, leavers, onboarding, recruitment, pulse, audit: [],
      personas: { hr: hrHead.id, manager: demoManager.id, employee: demoEmployee.id },
    }));
  };
})();
