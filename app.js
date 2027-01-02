// --- FIREBASE NASTAVENÍ ---
const firebaseConfig = {
  apiKey: "AIzaSyDEK8J0mYfS2EJiqS0SCYVRy2i9OiAg_c4",
  authDomain: "butterfinance-c7e53.firebaseapp.com",
  projectId: "butterfinance-c7e53",
  storageBucket: "butterfinance-c7e53.firebasestorage.app",
  messagingSenderId: "485750945564",
  appId: "1:485750945564:web:38806a5ea5c3b265fd6cd9"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const googleProvider = new firebase.auth.GoogleAuthProvider();

// --- UKLÁDÁNÍ A NAČÍTÁNÍ Z FIRESTORE ---
const USER_DOC_REF = db.collection("butterFinance").doc("mainData");

// Uloží transakce do cloudu (jen pokud je uživatel přihlášený)
function saveTransactionsToCloud(transactionsArray) {
  if (!auth.currentUser) return;
  USER_DOC_REF.set(
    { transactions: transactionsArray, updatedAt: new Date().toISOString() },
    { merge: true }
  ).catch((error) => {
    console.error("Chyba při ukládání transakcí do cloudu:", error);
  });
}

// Načte transakce z cloudu po přihlášení
function loadTransactionsFromCloud() {
  if (!auth.currentUser) return;
  USER_DOC_REF.get()
    .then((doc) => {
      if (doc.exists && Array.isArray(doc.data().transactions)) {
        transactions = doc.data().transactions;
        localStorage.setItem("butterFinanceTx", JSON.stringify(transactions));
        console.log("Transakce načteny z cloudu:", transactions.length);
        renderAll();
      }
    })
    .catch((error) => {
      console.error("Chyba při načítání transakcí z cloudu:", error);
    });
}

// Uloží portfolio do cloudu (jen pokud je uživatel přihlášený)
function savePortfolioToCloud(portfolioArray) {
  if (!auth.currentUser) return;
  USER_DOC_REF.set(
    { portfolio: portfolioArray, portfolioUpdatedAt: new Date().toISOString() },
    { merge: true }
  ).catch((error) => {
    console.error("Chyba při ukládání portfolia do cloudu:", error);
  });
}

// Načte portfolio z cloudu po přihlášení
function loadPortfolioFromCloud() {
  if (!auth.currentUser) return;
  USER_DOC_REF.get()
    .then((doc) => {
      if (doc.exists && Array.isArray(doc.data().portfolio)) {
        portfolioSnapshots = doc.data().portfolio;
        localStorage.setItem("butterFinancePortfolio", JSON.stringify(portfolioSnapshots));
        console.log("Portfolio načteno z cloudu:", portfolioSnapshots.length);
        renderPortfolio();
      }
    })
    .catch((error) => {
      console.error("Chyba při načítání portfolia z cloudu:", error);
    });
}

// Připojení tlačítek pro přihlášení / odhlášení
const loginBtn = document.getElementById("login-btn");
const logoutBtn = document.getElementById("logout-btn");
const userInfo = document.getElementById("user-info");

if (loginBtn && logoutBtn && userInfo) {
  loginBtn.addEventListener("click", () => {
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
                     window.matchMedia('(display-mode: standalone)').matches;

    if (isMobile) {
      auth.signInWithRedirect(googleProvider).catch((error) => {
        alert("Chyba při přihlášení: " + error.message);
      });
    } else {
      auth.signInWithPopup(googleProvider).catch((error) => {
        alert("Chyba při přihlášení: " + error.message);
      });
    }
  });

  auth.getRedirectResult().catch((error) => {
    if (error && error.message) {
      alert("Chyba po přesměrování: " + error.message);
    }
  });


  logoutBtn.addEventListener("click", () => {
    auth.signOut();
  });

  // Sledování stavu přihlášení (změní text a viditelnost tlačítek)
  auth.onAuthStateChanged((user) => {
    if (user) {
      userInfo.textContent = "Přihlášen: " + user.email;
      loginBtn.style.display = "none";
      logoutBtn.style.display = "inline-block";
      loadTransactionsFromCloud();
      loadPortfolioFromCloud();
    } else {
      userInfo.textContent = "Nepřihlášeno";
      loginBtn.style.display = "inline-block";
      logoutBtn.style.display = "none";
    }
  });
}

// Tvoje kategorie rozdělené podle typu transakce
const CATEGORIES = {
  income: [
    'Výplata',
    'OSVČ',
    'Dividendy & úroky',
    'Dary',
    'Vratka z daní',
    'Výběr investic',
    'Ostatní příjmy'
  ],
  expense: [
    'Bydlení',
    'Jídlo',
    'Restaurace a donáška',
    'Auto',
    'Sport',
    'Oblečení',
    'Děti',
    'Ostatní výdaje'
  ],
  investment: [
    'Trading212 (ETF / Akcie)',
    'Portu (Děti)',
    'Spořicí účet'
  ]
};

// Podkategorie
const SUBCATEGORIES = {
  'Děti': ['Školka', 'Kroužky', 'Oblečení', 'Dárky', 'Spoření']
};

// Pomocná mapa: název účtu v portfoliu -> kategorie v transakcích
const PORTFOLIO_CATEGORY_MAP = {
  'Trading212': 'Trading212 (ETF / Akcie)',
  'Portu (Děti)': 'Portu (Děti)',
  'Spořicí účet': 'Spořicí účet'
};

// Pravidla pro automatické rozpoznání kategorií při importu CSV
const AUTO_CATEGORY_RULES = [
  { keywords: ['lidl', 'albert', 'billa', 'kaufland', 'tesco', 'penny', 'rohlik', 'kosik'], type: 'expense', category: 'Jídlo' },
  { keywords: ['wolt', 'foodora', 'bolt food', 'restaurace', 'bistro', 'kfc', 'mcdonald', 'pizza', 'kavarna', 'starbucks'], type: 'expense', category: 'Restaurace a donáška' },
  { keywords: ['shell', 'benzina', 'orlen', 'mol', 'omv', 'parkovani', 'dalnicni', 'pneuservis', 'stk'], type: 'expense', category: 'Auto' },
  { keywords: ['najem', 'energie', 'cez', 'eon', 'pre', 'prazska plynarenska', 'internet', 'vodafone', 'o2', 't-mobile', 'hypoteka'], type: 'expense', category: 'Bydlení' },
  { keywords: ['decathlon', 'sportisimo', 'fitness', 'gym', 'bazen', 'multisport'], type: 'expense', category: 'Sport' },
  { keywords: ['hm', 'h&m', 'zara', 'reserved', 'pepco', 'about you', 'zalando', 'deichmann'], type: 'expense', category: 'Oblečení' },
  { keywords: ['skolka', 'krouzek', 'krouzky', 'hracky', 'alza'], type: 'expense', category: 'Děti' },
  { keywords: ['mzda', 'vyplata', 'salary'], type: 'income', category: 'Výplata' },
  { keywords: ['dividenda', 'dividend', 'urok', 'interest'], type: 'income', category: 'Dividendy & úroky' },
  { keywords: ['trading212', 'trading 212', 't212'], type: 'investment', category: 'Trading212 (ETF / Akcie)' },
  { keywords: ['portu'], type: 'investment', category: 'Portu (Děti)' },
  { keywords: ['sporici', 'spořicí'], type: 'investment', category: 'Spořicí účet' }
];

// Načtení uložených dat z localStorage
let transactions = JSON.parse(localStorage.getItem('butterFinanceTx')) || [];
let portfolioSnapshots = JSON.parse(localStorage.getItem('butterFinancePortfolio')) || [];
let pendingCsvRows = [];
let editingTxId = null;

// Odkazy na prvky v HTML
const txType = document.getElementById('txType');
const txAccount = document.getElementById('txAccount');
const txCategory = document.getElementById('txCategory');
const txSubcategory = document.getElementById('txSubcategory');
const txTitle = document.getElementById('txTitle');
const txAmount = document.getElementById('txAmount');
const txDate = document.getElementById('txDate');
const txForm = document.getElementById('transactionForm');
const txSubmitBtn = txForm.querySelector('button[type="submit"]');
const defaultSubmitText = txSubmitBtn ? txSubmitBtn.textContent : 'Přidat transakci';
const txList = document.getElementById('transactionList');
const duplicateWarning = document.getElementById('duplicateWarning');
const toggleThemeBtn = document.getElementById('toggleThemeBtn');
const clearAllBtn = document.getElementById('clearAllBtn');
const monthFilter = document.getElementById('monthFilter');

// CSV prvky
const csvAccount = document.getElementById('csvAccount');
const csvFileInput = document.getElementById('csvFileInput');
const parseCsvBtn = document.getElementById('parseCsvBtn');
const csvStatus = document.getElementById('csvStatus');
const csvPreviewContainer = document.getElementById('csvPreviewContainer');
const csvPreviewList = document.getElementById('csvPreviewList');
const cancelCsvBtn = document.getElementById('cancelCsvBtn');
const confirmCsvBtn = document.getElementById('confirmCsvBtn');

// Portfolio prvky
const portfolioForm = document.getElementById('portfolioForm');
const pfDate = document.getElementById('pfDate');
const pfAccount = document.getElementById('pfAccount');
const pfValue = document.getElementById('pfValue');
const portfolioList = document.getElementById('portfolioList');
const portfolioTableWrapper = document.getElementById('portfolioTableWrapper');

// Nastaví dnešní datum ve formulářích
txDate.valueAsDate = new Date();
pfDate.valueAsDate = new Date();

// Grafy
let expenseChart = null;
let overviewChart = null;
let portfolioChart = null;

// Fingerprint proti duplicitám
function createTxFingerprint(date, amount, account, title) {
  return `${date}|${Number(amount).toFixed(2)}|${account}|${title.trim().toLowerCase()}`;
}

function updateSubcategoryOptions() {
  const subs = SUBCATEGORIES[txCategory.value];
  if (subs && subs.length > 0) {
    txSubcategory.innerHTML = '';
    subs.forEach(sub => {
      const opt = document.createElement('option');
      opt.value = sub;
      opt.textContent = sub;
      txSubcategory.appendChild(opt);
    });
    txSubcategory.style.display = 'block';
  } else {
    txSubcategory.style.display = 'none';
    txSubcategory.innerHTML = '';
  }
}

function updateCategoryOptions() {
  const type = txType.value;
  txCategory.innerHTML = '';
  CATEGORIES[type].forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    txCategory.appendChild(opt);
  });
  updateSubcategoryOptions();
}

function formatCZK(num) {
  return Math.round(num).toLocaleString('cs-CZ') + ' Kč';
}

function saveTransactions() {
  localStorage.setItem('butterFinanceTx', JSON.stringify(transactions));
  saveTransactionsToCloud(transactions);
}

function savePortfolio() {
  localStorage.setItem('butterFinancePortfolio', JSON.stringify(portfolioSnapshots));
  savePortfolioToCloud(portfolioSnapshots);
}

// Přidání nové transakce z formuláře
txForm.addEventListener('submit', (e) => {
  e.preventDefault();
  duplicateWarning.style.display = 'none';

  const finalCategory = txSubcategory.value
    ? `${txCategory.value} – ${txSubcategory.value}`
    : txCategory.value;

  const fingerprint = createTxFingerprint(txDate.value, txAmount.value, txAccount.value, txTitle.value);

  if (editingTxId) {
    const idx = transactions.findIndex(t => t.id === editingTxId);
    if (idx !== -1) {
      transactions[idx] = {
        ...transactions[idx],
        fingerprint,
        type: txType.value,
        account: txAccount.value,
        category: finalCategory,
        title: txTitle.value.trim(),
        amount: Number(txAmount.value),
        date: txDate.value
      };
    }
    editingTxId = null;
    if (txSubmitBtn) {
      txSubmitBtn.textContent = defaultSubmitText;
      txSubmitBtn.classList.remove('editing-active');
    }
  } else {
    const newTx = {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
      fingerprint,
      type: txType.value,
      account: txAccount.value,
      category: finalCategory,
      title: txTitle.value.trim(),
      amount: Number(txAmount.value),
      date: txDate.value
    };

    if (transactions.some(t => t.fingerprint === newTx.fingerprint)) {
      duplicateWarning.style.display = 'block';
      return;
    }

    transactions.unshift(newTx);
  }

  saveTransactions();
  renderAll();
  txTitle.value = '';
  txAmount.value = '';
});

function editTransaction(id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;

  editingTxId = id;
  txType.value = tx.type;
  updateCategoryOptions();

  // Rozdělí kategorii a podkategorii (např. "Děti – Školka")
  const [mainCat, subCat] = tx.category.split(' – ');
  txCategory.value = mainCat;
  updateSubcategoryOptions();
  if (subCat && txSubcategory.style.display !== 'none') {
    txSubcategory.value = subCat;
  }

  txAccount.value = tx.account;
  txTitle.value = tx.title;
  txAmount.value = tx.amount;
  txDate.value = tx.date;

  if (txSubmitBtn) {
    txSubmitBtn.textContent = 'Uložit úpravu';
    txSubmitBtn.classList.add('editing-active');
  }

  txForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveTransactions();
  renderAll();
}

clearAllBtn.addEventListener('click', () => {
  if (transactions.length === 0) return;
  if (confirm('Opravdu chceš smazat všechny zadané transakce?')) {
    transactions = [];
    saveTransactions();
    renderAll();
  }
});

// Přepínač motivu
toggleThemeBtn.addEventListener('click', () => {
  document.body.classList.toggle('light-mode');
  const isLight = document.body.classList.contains('light-mode');
  toggleThemeBtn.textContent = isLight ? '🌙 Tmavý režim' : '☀️ Světlý režim';
  renderCharts();
  renderPortfolioChart();
});

// ==========================================
// IMPORT CSV SOUBORŮ
// ==========================================

function detectDelimiter(headerLine) {
  const semis = (headerLine.match(/;/g) || []).length;
  const commas = (headerLine.match(/,/g) || []).length;
  return semis >= commas ? ';' : ',';
}

function splitCsvLine(line, delimiter) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeDate(rawDate) {
  if (!rawDate) return new Date().toISOString().slice(0, 10);
  const cleaned = rawDate.replace(/"/g, '').trim();
  const isoMatch = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const czMatch = cleaned.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (czMatch) return `${czMatch[3]}-${czMatch[2].padStart(2, '0')}-${czMatch[1].padStart(2, '0')}`;
  const slashMatch = cleaned.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashMatch) return `${slashMatch[3]}-${slashMatch[2].padStart(2, '0')}-${slashMatch[1].padStart(2, '0')}`;
  return new Date().toISOString().slice(0, 10);
}

function normalizeAmount(rawAmount) {
  if (!rawAmount) return NaN;
  const cleaned = rawAmount
    .replace(/"/g, '')
    .replace(/\s+/g, '')
    .replace(/Kč|CZK|EUR|USD/gi, '')
    .replace(',', '.');
  return parseFloat(cleaned);
}

function guessCategory(title, rawAmount, account) {
  const lower = title.toLowerCase();
  for (const rule of AUTO_CATEGORY_RULES) {
    if (rule.keywords.some(kw => lower.includes(kw))) {
      return { type: rule.type, category: rule.category, needsReview: false };
    }
  }
  if (account === 'Trading212') {
    return { type: 'investment', category: 'Trading212 (ETF / Akcie)', needsReview: false };
  }
  if (account === 'Portu (Děti)') {
    return { type: 'investment', category: 'Portu (Děti)', needsReview: false };
  }
  if (account === 'Spořicí účet') {
    return { type: 'investment', category: 'Spořicí účet', needsReview: false };
  }
  if (rawAmount > 0) {
    return { type: 'income', category: 'Ostatní příjmy', needsReview: true };
  }
  return { type: 'expense', category: 'Ostatní výdaje', needsReview: true };
}
// Pomocná funkce: načte text z PDF po řádcích
async function extractLinesFromPdf(file) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const allLines = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();

    // Seskupíme textové kousky podle svislé souřadnice (Y), aby z toho byly řádky
    const rowsMap = {};
    content.items.forEach(item => {
      const y = Math.round(item.transform[5] / 3) * 3;
      if (!rowsMap[y]) rowsMap[y] = [];
      rowsMap[y].push({ x: item.transform[4], text: item.str });
    });

    const sortedYs = Object.keys(rowsMap).map(Number).sort((a, b) => b - a);
    sortedYs.forEach(y => {
      const lineText = rowsMap[y]
        .sort((a, b) => a.x - b.x)
        .map(i => i.text)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (lineText) allLines.push(lineText);
    });
  }

  return allLines;
}

// Zpracuje řádky z PDF výpisu (víceřádkový formát KB / AirBank s mezerou za mínusem)
function parsePdfLinesToRows(lines, selectedAcc) {
  const rows = [];
  let duplicateCount = 0;

  // Datum ve tvaru "28. 12. 2026" (včetně mezer za tečkami) nebo "2026-12-28"
  const dateRegex = /^(\d{1,2}\.\s*\d{1,2}\.\s*\d{4}|\d{4}-\d{2}-\d{2})/;
  // Částka na konci řádku, např. "10 000,00 Kč" nebo "- 1 500,00 Kč" (povoluje mezeru za mínusem)
  const amountRegex = /([+-]\s*)?(\d{1,3}(?:[\s\u00a0]\d{3})*[.,]\d{2})\s*(?:Kč|CZK|EUR|USD)\s*$/;

  let currentTx = null;

  const finalizeCurrent = () => {
    if (!currentTx) return;
    let title = currentTx.title.trim();
    if (!title && currentTx.message) title = currentTx.message;
    if (!title && currentTx.counterparty) title = currentTx.counterparty;
    if (!title) title = `Import z PDF (${selectedAcc})`;

    // Pokud máme i zprávu pro příjemce, připojíme ji k popisu
    if (currentTx.message && !title.includes(currentTx.message)) {
      title = `${title} (${currentTx.message})`;
    }

    const fingerprint = createTxFingerprint(currentTx.date, currentTx.absAmount, selectedAcc, title);
    if (transactions.some(t => t.fingerprint === fingerprint)) {
      duplicateCount++;
    } else {
      const guess = guessCategory(title, currentTx.rawAmount, selectedAcc);
      rows.push({
        date: currentTx.date,
        title,
        account: selectedAcc,
        amount: currentTx.absAmount,
        fingerprint,
        type: guess.type,
        category: guess.category,
        needsReview: true
      });
    }
    currentTx = null;
  };

  lines.forEach(line => {
    // Přeskočíme hlavičku se zůstatky
    if (line.includes('Počáteční zůstatek') || line.includes('Konečný zůstatek')) return;

    const dateMatch = line.match(dateRegex);
    const amountMatch = line.match(amountRegex);

    // Nová transakce: řádek začíná datem a končí částkou v Kč/CZK/EUR/USD
    if (dateMatch && amountMatch) {
      finalizeCurrent();

      const sign = amountMatch[1] && amountMatch[1].includes('-') ? -1 : 1;
      const numStr = amountMatch[2].replace(/\u00a0/g, '').replace(/\s+/g, '').replace(',', '.');
      const absAmount = parseFloat(numStr);
      if (isNaN(absAmount) || absAmount === 0) return;

      const date = normalizeDate(dateMatch[1].replace(/\s+/g, ''));

      // Vytáhneme střed řádku (mezi datem a částkou)
      let middle = line
        .slice(dateMatch[0].length, amountMatch.index)
        .replace(/\s+/g, ' ')
        .trim();

      // Oddělíme případné číslo účtu (např. 1405405019/3030) nebo číslo karty
      let counterparty = '';
      const accMatch = middle.match(/(\d{4,10}\/\d{4})/);
      if (accMatch) {
        counterparty = accMatch[1];
        middle = middle.replace(accMatch[1], '').trim();
      }
      middle = middle.replace(/\d{4,6}X+\d{4}\s*(?:VISA|MC|Mastercard)?/gi, '').trim();

      currentTx = {
        date,
        rawAmount: sign * absAmount,
        absAmount,
        title: middle,
        counterparty,
        message: ''
      };
      return;
    }

    // Doplňující řádek pod transakcí: "Zpráva pro příjemce: ..."
    if (currentTx && line.toLowerCase().includes('zpráva pro příjemce:')) {
      currentTx.message = line.split(/zpráva pro příjemce:/i)[1].trim();
    }
  });

  finalizeCurrent();
  return { rows, duplicateCount };
}

parseCsvBtn.addEventListener('click', async () => {
  const file = csvFileInput.files[0];
  if (!file) {
    csvStatus.textContent = 'Nejprve prosím vyber CSV nebo PDF soubor.';
    return;
  }

  const selectedAcc = csvAccount.value;
  const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';

  // --- VARIANTA 1: PDF ---
  if (isPdf) {
    if (!window.pdfjsLib) {
      csvStatus.textContent = 'Knihovna PDF.js se nenačetla. Zkontroluj připojení k internetu.';
      return;
    }
    csvStatus.textContent = 'Načítám PDF výpis...';
    try {
      const lines = await extractLinesFromPdf(file);
      const { rows, duplicateCount } = parsePdfLinesToRows(lines, selectedAcc);
      pendingCsvRows = rows;

      if (pendingCsvRows.length === 0) {
        csvPreviewContainer.style.display = 'none';
        csvStatus.textContent = duplicateCount > 0
          ? `Všechny nalezené transakce (${duplicateCount}) už v aplikaci existují.`
          : 'V PDF se nepodařilo automaticky najít transakce (některé banky ukládají výpisy jako obrázek nebo mají nestandardní formát).';
        return;
      }

      csvStatus.textContent = `Z PDF načteno ${pendingCsvRows.length} položek ke kontrole (přeskočeno duplicit: ${duplicateCount}).`;
      renderCsvPreview();
      csvPreviewContainer.style.display = 'block';
    } catch (err) {
      console.error('Chyba při čtení PDF:', err);
      csvStatus.textContent = 'Chyba při čtení PDF: ' + err.message;
    }
    return;
  }

  // --- VARIANTA 2: CSV / TXT ---
  const reader = new FileReader();
  reader.onload = (e) => {
    const text = e.target.result;
    const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length < 2) {
      csvStatus.textContent = 'Soubor neobsahuje dostatek řádků.';
      return;
    }

    const delimiter = detectDelimiter(lines[0]);
    const headers = splitCsvLine(lines[0], delimiter).map(h => h.toLowerCase());

    let dateIdx = headers.findIndex(h => h.includes('datum') || h.includes('date') || h.includes('time'));
    let amountIdx = headers.findIndex(h => h.includes('částka') || h.includes('castka') || h.includes('amount') || h.includes('total') || h.includes('objem'));
    let titleIdx = headers.findIndex(h => h.includes('popis') || h.includes('název') || h.includes('nazev') || h.includes('zpráva') || h.includes('protistran') || h.includes('poznámka') || h.includes('ticker') || h.includes('name') || h.includes('description'));

    if (dateIdx === -1) dateIdx = 0;
    if (amountIdx === -1) amountIdx = 1;
    if (titleIdx === -1) titleIdx = 2;

    pendingCsvRows = [];
    let duplicateCount = 0;

    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsvLine(lines[i], delimiter);
      if (cols.length < 2) continue;

      const date = normalizeDate(cols[dateIdx]);
      const rawAmount = normalizeAmount(cols[amountIdx]);
      if (isNaN(rawAmount) || rawAmount === 0) continue;

      const absAmount = Math.abs(rawAmount);
      const title = (cols[titleIdx] || `Import z ${selectedAcc}`).replace(/"/g, '').trim();
      const fingerprint = createTxFingerprint(date, absAmount, selectedAcc, title);

      if (transactions.some(t => t.fingerprint === fingerprint)) {
        duplicateCount++;
        continue;
      }

      const guess = guessCategory(title, rawAmount, selectedAcc);
      pendingCsvRows.push({
        date,
        title,
        account: selectedAcc,
        amount: absAmount,
        fingerprint,
        type: guess.type,
        category: guess.category,
        needsReview: guess.needsReview
      });
    }

    if (pendingCsvRows.length === 0) {
      csvPreviewContainer.style.display = 'none';
      csvStatus.textContent = duplicateCount > 0
        ? `Všechny nalezené transakce (${duplicateCount}) už v aplikaci existují – žádné duplicity nebyly přidány.`
        : 'Nepodařilo se načíst žádné platné transakce. Zkontroluj prosím formát CSV.';
      return;
    }

    csvStatus.textContent = `Načteno ${pendingCsvRows.length} nových položek (přeskočeno duplicit: ${duplicateCount}).`;
    renderCsvPreview();
    csvPreviewContainer.style.display = 'block';
  };

  reader.readAsText(file, 'utf-8');
});

function renderCsvPreview() {
  csvPreviewList.innerHTML = '';
  pendingCsvRows.forEach((row, index) => {
    const tr = document.createElement('tr');
    if (row.needsReview) tr.classList.add('row-warning');

    const statusHtml = row.needsReview
      ? '<span class="badge-check">⚠️ K kontrole</span>'
      : '<span class="badge-ok">✓ OK</span>';

    const typeOptions = ['expense', 'income', 'investment'].map(t => {
      const label = t === 'expense' ? 'Výdaj' : (t === 'income' ? 'Příjem' : 'Investice');
      return `<option value="${t}" ${row.type === t ? 'selected' : ''}>${label}</option>`;
    }).join('');

    const catOptions = CATEGORIES[row.type].map(c =>
      `<option value="${c}" ${row.category === c ? 'selected' : ''}>${c}</option>`
    ).join('');

    tr.innerHTML = `
      <td>${statusHtml}</td>
      <td>${row.date}</td>
      <td>${row.title}</td>
      <td><strong>${formatCZK(row.amount)}</strong></td>
      <td><select onchange="updatePendingRowType(${index}, this.value)">${typeOptions}</select></td>
      <td><select onchange="updatePendingRowCat(${index}, this.value)">${catOptions}</select></td>
    `;
    csvPreviewList.appendChild(tr);
  });
}

function updatePendingRowType(index, newType) {
  pendingCsvRows[index].type = newType;
  pendingCsvRows[index].category = CATEGORIES[newType][0];
  pendingCsvRows[index].needsReview = false;
  renderCsvPreview();
}

function updatePendingRowCat(index, newCat) {
  pendingCsvRows[index].category = newCat;
  pendingCsvRows[index].needsReview = false;
}

cancelCsvBtn.addEventListener('click', () => {
  pendingCsvRows = [];
  csvPreviewContainer.style.display = 'none';
  csvStatus.textContent = 'Import byl zrušen.';
  csvFileInput.value = '';
});

confirmCsvBtn.addEventListener('click', () => {
  let added = 0;
  pendingCsvRows.forEach(row => {
    if (!transactions.some(t => t.fingerprint === row.fingerprint)) {
      transactions.unshift({
        id: Date.now().toString() + Math.random().toString(36).slice(2, 7),
        fingerprint: row.fingerprint,
        type: row.type,
        account: row.account,
        category: row.category,
        title: row.title,
        amount: row.amount,
        date: row.date
      });
      added++;
    }
  });

  saveTransactions();
  renderAll();
  pendingCsvRows = [];
  csvPreviewContainer.style.display = 'none';
  csvFileInput.value = '';
  csvStatus.textContent = `Úspěšně importováno ${added} transakcí.`;
});

// ==========================================
// PORTFOLIO: SROVNÁNÍ INVESTIC VS. SPOŘENÍ
// ==========================================

portfolioForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const entry = {
    id: Date.now().toString(),
    date: pfDate.value,
    account: pfAccount.value,
    value: Number(pfValue.value)
  };
  portfolioSnapshots.push(entry);
  portfolioSnapshots.sort((a, b) => a.date.localeCompare(b.date));
  savePortfolio();
  pfValue.value = '';
  renderPortfolio();
});

function deletePortfolioEntry(id) {
  portfolioSnapshots = portfolioSnapshots.filter(s => s.id !== id);
  savePortfolio();
  renderPortfolio();
}

// Spočítá celkem vložené peníze pro daný účet (volitelně do určitého data)
function getTotalInvested(accountName, upToDate = null) {
  const targetCategory = PORTFOLIO_CATEGORY_MAP[accountName];
  if (!targetCategory) return 0;

  return transactions.reduce((sum, t) => {
    const isMatch = (t.type === 'investment' || t.type === 'expense') && t.category === targetCategory;
    if (!isMatch) return sum;
    if (upToDate && t.date > upToDate) return sum;
    return sum + t.amount;
  }, 0);
}

function renderPortfolio() {
  portfolioList.innerHTML = '';
  const perfContainer = document.getElementById('portfolioPerformance');

  // 1. Karty s výkonností (Vloženo vs. Aktuální hodnota vs. Zisk)
  if (perfContainer) {
    perfContainer.innerHTML = '';
    const accounts = ['Trading212', 'Portu (Děti)', 'Spořicí účet'];

    accounts.forEach(acc => {
      const invested = getTotalInvested(acc);
      const snapshots = portfolioSnapshots
        .filter(s => s.account === acc)
        .sort((a, b) => a.date.localeCompare(b.date));
      const latestValue = snapshots.length > 0 ? snapshots[snapshots.length - 1].value : invested;

      const diff = latestValue - invested;
      const diffPercent = invested > 0 ? (diff / invested) * 100 : 0;
      const sign = diff > 0 ? '+' : '';
      const colorClass = diff > 0 ? 'text-green' : (diff < 0 ? 'text-red' : '');

      const card = document.createElement('div');
      card.className = 'perf-card';
      card.innerHTML = `
        <div class="perf-card-title">${acc}</div>
        <div class="perf-row"><span>Vloženo:</span><strong>${formatCZK(invested)}</strong></div>
        <div class="perf-row"><span>Aktuální stav:</span><strong>${formatCZK(latestValue)}</strong></div>
        <div class="perf-result ${colorClass}">
          <span>Zisk / Ztráta:</span>
          <span>${sign}${formatCZK(diff)} (${sign}${diffPercent.toFixed(2).replace('.', ',')} %)</span>
        </div>
      `;
      perfContainer.appendChild(card);
    });
  }

  // 2. Tabulka historie stavů
  if (portfolioSnapshots.length === 0) {
    portfolioTableWrapper.style.display = 'none';
  } else {
    portfolioTableWrapper.style.display = 'block';
    [...portfolioSnapshots].reverse().forEach(s => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${s.date}</td>
        <td>${s.account}</td>
        <td><strong>${formatCZK(s.value)}</strong></td>
        <td><button class="delete-btn" onclick="deletePortfolioEntry('${s.id}')" title="Smazat">✕</button></td>
      `;
      portfolioList.appendChild(tr);
    });
  }

  renderPortfolioChart();
}

function renderPortfolioChart() {
  const isLight = document.body.classList.contains('light-mode');
  const labelColor = isLight ? '#0f241e' : '#f1f5f9';
  const gridColor = isLight ? 'rgba(15, 36, 30, 0.08)' : 'rgba(241, 245, 249, 0.08)';

  // Sesbíráme všechna data z portfolia i z investičních transakcí
  const txDates = transactions
    .filter(t => Object.values(PORTFOLIO_CATEGORY_MAP).includes(t.category))
    .map(t => t.date);
  const snapshotDates = portfolioSnapshots.map(s => s.date);
  const dates = [...new Set([...snapshotDates, ...txDates])].sort();

  const accounts = ['Trading212', 'Portu (Děti)', 'Spořicí účet'];
  const colors = ['#00c48c', '#3b82f6', '#f59e0b'];

  const datasets = [];

  accounts.forEach((acc, i) => {
    // Plná čára: reálná hodnota (ze snapshotů)
    const valueData = dates.map(d => {
      const match = portfolioSnapshots.filter(s => s.date === d && s.account === acc);
      return match.length > 0 ? match[match.length - 1].value : null;
    });

    // Přerušovaná čára: kumulativní vklady z transakcí
    const investedData = dates.map(d => {
      const val = getTotalInvested(acc, d);
      return val > 0 ? val : null;
    });

    datasets.push({
      label: `${acc} (hodnota)`,
      data: valueData,
      borderColor: colors[i],
      backgroundColor: colors[i],
      tension: 0.25,
      spanGaps: true
    });

    datasets.push({
      label: `${acc} (vloženo)`,
      data: investedData,
      borderColor: colors[i],
      backgroundColor: colors[i],
      borderDash: [5, 5],
      borderWidth: 1.5,
      pointRadius: 2,
      tension: 0.1,
      spanGaps: true
    });
  });

  if (portfolioChart) portfolioChart.destroy();
  const ctx = document.getElementById('portfolioChart').getContext('2d');
  portfolioChart = new Chart(ctx, {
    type: 'line',
    data: { labels: dates, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: labelColor }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const value = context.parsed.y;
              if (value === null) return '';
              return `${context.dataset.label}: ${formatCZK(value)}`;
            }
          }
        }
      },
      scales: {
        x: {
          ticks: { color: labelColor },
          grid: { color: gridColor }
        },
        y: {
          ticks: { color: labelColor },
          grid: { color: gridColor }
        }
      }
    }
  });
}

// ==========================================
// HLAVNÍ PŘEKRESLENÍ APLIKACE
// ==========================================

// Naplní rozbalovací menu měsíci (aktuální měsíc + všechny měsíce z transakcí)
function updateMonthFilterOptions() {
  if (!monthFilter) return;

  const previousValue = monthFilter.value;
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const monthsSet = new Set([currentMonth]);
  transactions.forEach(t => {
    if (t.date && t.date.length >= 7) {
      monthsSet.add(t.date.slice(0, 7));
    }
  });

  const sortedMonths = [...monthsSet].sort().reverse();

  monthFilter.innerHTML = '';

  sortedMonths.forEach(ym => {
    const [year, month] = ym.split('-');
    const dateObj = new Date(Number(year), Number(month) - 1, 1);
    const label = dateObj.toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric' });
    const opt = document.createElement('option');
    opt.value = ym;
    opt.textContent = label.charAt(0).toUpperCase() + label.slice(1);
    monthFilter.appendChild(opt);
  });

  const allOpt = document.createElement('option');
  allOpt.value = 'all';
  allOpt.textContent = 'Všechny měsíce (celkem)';
  monthFilter.appendChild(allOpt);

  if (previousValue && (previousValue === 'all' || sortedMonths.includes(previousValue))) {
    monthFilter.value = previousValue;
  } else {
    monthFilter.value = currentMonth;
  }
}

function renderAll() {
  updateMonthFilterOptions();
  const selectedMonth = monthFilter ? monthFilter.value : 'all';

  const visibleTransactions = selectedMonth === 'all'
    ? transactions
    : transactions.filter(t => t.date && t.date.startsWith(selectedMonth));

  let income = 0;
  let expense = 0;
  let investment = 0;

  visibleTransactions.forEach(t => {
    if (t.type === 'income') income += t.amount;
    if (t.type === 'expense') expense += t.amount;
    if (t.type === 'investment') investment += t.amount;
  });

  const netWorth = income - expense;

// Výpočet celkového stavu účtů (ze všech transakcí dohromady)
  let airbankBalance = 0;
  let kbBalance = 0;

  transactions.forEach(t => {
    const amount = Number(t.amount) || 0;
    const delta = t.type === 'income' ? amount : -amount;
    const acc = (t.account || '').toLowerCase();

    if (acc.includes('airbank')) {
      airbankBalance += delta;
    } else if (acc.includes('kb')) {
      kbBalance += delta;
    }
  });

  const totalAccountsBalance = airbankBalance + kbBalance;

  document.getElementById('netWorthValue').textContent = formatCZK(totalAccountsBalance);
  const airbankEl = document.getElementById('airbankBalanceValue');
  const kbEl = document.getElementById('kbBalanceValue');
  if (airbankEl) airbankEl.textContent = formatCZK(airbankBalance);
  if (kbEl) kbEl.textContent = formatCZK(kbBalance);
  document.getElementById('totalIncomeValue').textContent = formatCZK(income);
  document.getElementById('totalExpenseValue').textContent = formatCZK(expense);
  document.getElementById('totalSavingsValue').textContent = formatCZK(investment);

  txList.innerHTML = '';
  visibleTransactions.forEach(t => {
    const row = document.createElement('tr');
    const sign = t.type === 'expense' ? '-' : (t.type === 'income' ? '+' : '');
    const colorClass = t.type === 'expense' ? 'text-red' : (t.type === 'income' ? 'text-green' : 'text-accent');

    row.innerHTML = `
      <td>${t.date}</td>
      <td>${t.title}</td>
      <td>${t.account}</td>
      <td>${t.category}</td>
      <td class="${colorClass}"><strong>${sign}${formatCZK(t.amount)}</strong></td>
      <td class="action-buttons">
        <button class="edit-btn" onclick="editTransaction('${t.id}')" title="Upravit">✎</button>
        <button class="delete-btn" onclick="deleteTransaction('${t.id}')" title="Smazat">✕</button>
      </td>
    `;
    txList.appendChild(row);
  });

  renderCharts(income, expense, investment, visibleTransactions);
  renderPortfolio();
}

function renderCharts(income = 0, expense = 0, investment = 0, chartTransactions = transactions) {
  const isLight = document.body.classList.contains('light-mode');
  const labelColor = isLight ? '#0f241e' : '#f1f5f9';

  const expenseByCat = {};
  chartTransactions.forEach(t => {
    if (t.type === 'expense') {
      expenseByCat[t.category] = (expenseByCat[t.category] || 0) + t.amount;
    }
  });

  if (expenseChart) expenseChart.destroy();
  const ctxExpense = document.getElementById('expenseChart').getContext('2d');
  expenseChart = new Chart(ctxExpense, {
    type: 'doughnut',
    data: {
      labels: Object.keys(expenseByCat),
      datasets: [{
        data: Object.values(expenseByCat),
        backgroundColor: [
          '#00c48c', '#3b82f6', '#f59e0b', '#ff5c6c',
          '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'
        ],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: labelColor }
        }
      }
    }
  });

  let totalIn = income, totalOut = expense, totalInv = investment;
  if (totalIn === 0 && totalOut === 0 && totalInv === 0 && transactions.length > 0) {
    transactions.forEach(t => {
      if (t.type === 'income') totalIn += t.amount;
      if (t.type === 'expense') totalOut += t.amount;
      if (t.type === 'investment') totalInv += t.amount;
    });
  }

  if (overviewChart) overviewChart.destroy();
  const ctxOverview = document.getElementById('overviewChart').getContext('2d');
  overviewChart = new Chart(ctxOverview, {
    type: 'bar',
    data: {
      labels: ['Příjmy', 'Výdaje', 'Investice'],
      datasets: [{
        label: 'Kč',
        data: [totalIn, totalOut, totalInv],
        backgroundColor: ['#00d296', '#ff5c6c', '#3b82f6'],
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: labelColor } },
        y: { ticks: { color: labelColor } }
      }
    }
  });
}

// Reakce na změny ve formuláři
txType.addEventListener('change', updateCategoryOptions);
txCategory.addEventListener('change', updateSubcategoryOptions);
if (monthFilter) {
  monthFilter.addEventListener('change', renderAll);
}

// Spuštění při otevření stránky
updateCategoryOptions();
renderAll();
renderPortfolio();