/* ==========================================================
   Vikram Auto Care Ltd – Invoice Builder
   Edit the BUSINESS block below to change what prints on
   every invoice. Everything else works on its own.
   ========================================================== */

const BUSINESS = {
  legalName: "Vikram Auto Care Ltd",
  tradingName: "Vikram Car Care",
  address: "Unit 1, Agricola Road\nBeside Faizen-E-Bahu Community Centre\nNewcastle upon Tyne\nNE4 9DG",
  phone: "07878 086895",
  email: "",            // e.g. "info@vikramcarcare.co.uk"
  instagram: "vikram_car_care",   // Instagram username, without the @
  companyNumber: "",    // from Companies House – legally required on invoices
  vatNumber: "",        // leave empty while not VAT registered
  bank: {               // shown on unpaid invoices so customers can pay
    accountName: "",    // e.g. "Vikram Auto Care Ltd"
    sortCode: "",       // e.g. "04-00-04"
    accountNumber: ""   // e.g. "12345678"
  },
  paymentTermsDays: 0,  // 0 = due on collection
  invoicePrefix: "INV-",
  lastUsedNumber: 2     // INV-0001 and INV-0002 already issued, so the next is INV-0003
};

// Quick-add buttons. Price is the starting value – you can change it on each invoice.
const QUICK_ITEMS = [
  { desc: "General service", price: "" },
  { desc: "Full service", price: "" },
  { desc: "Oil & filter change", price: "" },
  { desc: "Bulb change", price: "" },
  { desc: "Brake pads (front)", price: "" },
  { desc: "Brake pads (rear)", price: "" },
  { desc: "Brake discs & pads", price: "" },
  { desc: "Diagnostics", price: "" },
  { desc: "ECU remap", price: "" },
  { desc: "Battery", price: "" },
  { desc: "Tyre", price: "" },
  { desc: "Wiper blades", price: "" },
  { desc: "Air-con regas", price: "" },
  { desc: "Labour (per hour)", price: "" },
  { desc: "Parts", price: "" }
];

/* ---------------- helpers ---------------- */
const $ = (id) => document.getElementById(id);
const money = (n) => "£" + (Number(n) || 0).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const niceDate = (iso) => iso ? new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";

const store = {
  get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* storage blocked – ignore */ } }
};

function nextInvoiceNumber() {
  const last = Math.max(store.get("vac_lastNo", 0), BUSINESS.lastUsedNumber);
  return BUSINESS.invoicePrefix + String(last + 1).padStart(4, "0");
}
function rememberNumber(numStr) {
  const n = parseInt(String(numStr).replace(/\D/g, ""), 10);
  if (n && n > store.get("vac_lastNo", 0)) store.set("vac_lastNo", n);
}

/* ---------------- line items ---------------- */
function addItem(desc = "", qty = 1, price = "") {
  const row = document.createElement("div");
  row.className = "item";
  row.innerHTML = `
    <input class="desc" placeholder="Repair / part description" value="${esc(desc)}">
    <input class="qty" type="number" min="0" step="0.5" placeholder="Qty" value="${esc(qty)}">
    <input class="price" type="number" min="0" step="0.01" placeholder="Price £" value="${esc(price)}">
    <span class="line-total">£0.00</span>
    <button type="button" class="remove" title="Remove line" aria-label="Remove line">×</button>`;
  row.querySelector(".remove").onclick = () => { row.remove(); if (!$("items").children.length) addItem(); recalc(); };
  row.addEventListener("input", recalc);
  $("items").appendChild(row);
  recalc();
  return row;
}

function readItems() {
  return [...document.querySelectorAll("#items .item")].map((r) => ({
    desc: r.querySelector(".desc").value.trim(),
    qty: parseFloat(r.querySelector(".qty").value) || 0,
    price: parseFloat(r.querySelector(".price").value) || 0
  })).filter((i) => i.desc || i.price);
}

function recalc() {
  let sub = 0;
  document.querySelectorAll("#items .item").forEach((r) => {
    const t = (parseFloat(r.querySelector(".qty").value) || 0) * (parseFloat(r.querySelector(".price").value) || 0);
    r.querySelector(".line-total").textContent = money(t);
    sub += t;
  });
  const dep = parseFloat($("deposit").value) || 0;
  $("tSub").textContent = money(sub);
  $("tDep").textContent = "−" + money(dep);
  $("tDue").textContent = money($("status").value === "paid" ? 0 : Math.max(sub - dep, 0));
}

/* ---------------- form data ---------------- */
const FIELDS = ["invNumber", "invDate", "custName", "custPhone", "custEmail", "custAddress", "carReg", "carModel", "carMileage", "deposit", "status", "method", "warranty", "notes"];

function readForm() {
  const d = {};
  FIELDS.forEach((f) => (d[f] = $(f).value.trim()));
  d.carReg = d.carReg.toUpperCase();
  d.items = readItems();
  d.subtotal = d.items.reduce((s, i) => s + i.qty * i.price, 0);
  d.depositNum = parseFloat(d.deposit) || 0;
  d.due = d.status === "paid" ? 0 : Math.max(d.subtotal - d.depositNum, 0);
  return d;
}

function fillForm(d) {
  FIELDS.forEach((f) => ($(f).value = d[f] ?? ""));
  $("items").innerHTML = "";
  (d.items?.length ? d.items : [{}]).forEach((i) => addItem(i.desc || "", i.qty ?? 1, i.price || ""));
  recalc();
}

function resetForm() {
  $("invoiceForm").reset();
  $("invNumber").value = nextInvoiceNumber();
  $("invDate").value = todayISO();
  $("items").innerHTML = "";
  addItem();
  document.querySelectorAll(".invalid").forEach((e) => e.classList.remove("invalid"));
  $("formError").hidden = true;
  store.set("vac_draft", null);
}

function validate(d) {
  const missing = [];
  [["custName", "customer name"], ["custPhone", "phone number"], ["carReg", "car registration"], ["invNumber", "invoice number"]].forEach(([id, label]) => {
    const bad = !$(id).value.trim();
    $(id).classList.toggle("invalid", bad);
    if (bad) missing.push(label);
  });
  if (!d.items.length) missing.push("at least one repair line");
  if (d.items.some((i) => !i.desc)) missing.push("a description on every line");
  return missing;
}

/* ---------------- invoice render ---------------- */
function renderInvoice(d) {
  const B = BUSINESS;
  const bizLines = [B.legalName, B.address, B.phone && "Tel: " + B.phone, B.email].filter(Boolean).join("\n");
  const custLines = [d.custName, d.custPhone, d.custEmail, d.custAddress].filter(Boolean).join("\n");
  const carLines = [d.carModel, d.carMileage && "Mileage: " + Number(d.carMileage.replace(/\D/g, "")).toLocaleString("en-GB")].filter(Boolean).join("\n");
  const hasBank = B.bank.sortCode && B.bank.accountNumber;

  let dueText = "Due on collection";
  if (B.paymentTermsDays > 0 && d.invDate) {
    const dd = new Date(d.invDate + "T12:00:00"); dd.setDate(dd.getDate() + B.paymentTermsDays);
    dueText = "Due by " + dd.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  }

  const rows = d.items.map((i) => `
    <tr>
      <td>${esc(i.desc)}</td>
      <td class="num">${i.qty % 1 ? i.qty : i.qty.toFixed(0)}</td>
      <td class="num">${money(i.price)}</td>
      <td class="num">${money(i.qty * i.price)}</td>
    </tr>`).join("");

  const legal = [B.legalName, B.companyNumber && "Company no. " + B.companyNumber, B.vatNumber ? "VAT no. " + B.vatNumber : "Not VAT registered", B.phone && "Tel: " + B.phone].filter(Boolean).join("  ·  ");

  $("paper").innerHTML = `
  <div class="inv">
    <div class="inv-head">
      <div class="inv-brand">
        <img src="assets/logo.png" alt="${esc(B.tradingName)}">
        ${B.instagram ? `<div class="inv-insta">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.6" cy="6.4" r="1.1" fill="currentColor" stroke="none"/></svg>
          <span>${esc(B.instagram)}</span>
        </div>` : ""}
      </div>
      <div class="inv-title">
        <h1>INVOICE</h1>
        <div class="meta">
          Invoice no: <b>${esc(d.invNumber)}</b><br>
          Date: <b>${esc(niceDate(d.invDate))}</b>
        </div>
      </div>
    </div>

    <div class="inv-body">
      <div class="inv-parties">
        <div><h4>From</h4><p>${esc(bizLines)}</p></div>
        <div><h4>Bill to</h4><p>${esc(custLines)}</p></div>
        <div><h4>Vehicle</h4><div class="inv-reg">${esc(d.carReg)}</div><p>${esc(carLines)}</p></div>
      </div>

      <table class="inv-table">
        <thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Amount</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>

      <div class="inv-bottom">
        <div class="inv-notes">
          ${d.warranty ? `<h4>Warranty</h4><p>${esc(d.warranty)}</p>` : ""}
          ${d.notes ? `<h4>Notes</h4><p>${esc(d.notes)}</p>` : ""}
          ${d.status !== "paid" && hasBank ? `<h4>How to pay</h4><p>Bank transfer to ${esc(B.bank.accountName || B.legalName)}\nSort code: ${esc(B.bank.sortCode)}   Account: ${esc(B.bank.accountNumber)}\nReference: ${esc(d.invNumber)}</p>` : ""}
          ${d.status !== "paid" ? `<p><b>${esc(dueText)}</b></p>` : ""}
        </div>
        <div class="inv-totals">
          <div><span>Subtotal</span><span>${money(d.subtotal)}</span></div>
          ${d.depositNum ? `<div><span>Deposit paid</span><span>−${money(d.depositNum)}</span></div>` : ""}
          ${d.status === "paid" ? `<div><span>Paid${d.method ? " (" + esc(d.method.toLowerCase()) + ")" : ""}</span><span>−${money(Math.max(d.subtotal - d.depositNum, 0))}</span></div>` : ""}
          <div class="due"><span>Balance due</span><span>${money(d.due)}</span></div>
          ${d.status === "paid" ? `<div style="justify-content:flex-end"><span class="stamp">PAID</span></div>` : ""}
        </div>
      </div>
    </div>

    <div class="inv-foot">
      <span>${esc(legal)}</span>
      <span>Thank you for choosing ${esc(B.tradingName)}</span>
    </div>
  </div>`;
}

/* scale the A4 page to fit small screens */
function fitPaper() {
  const wrap = $("paperWrap"), paper = $("paper");
  const scale = Math.min(1, wrap.clientWidth / 794);
  paper.style.transform = scale < 1 ? `scale(${scale})` : "";
  paper.style.margin = scale < 1 ? "0" : "0 auto";
  wrap.style.height = scale < 1 ? paper.offsetHeight * scale + "px" : "";
}

function showPreview(d) {
  renderInvoice(d);
  $("formView").hidden = true;
  $("previewView").hidden = false;
  window.scrollTo(0, 0);
  requestAnimationFrame(fitPaper);
}
function showForm() {
  $("previewView").hidden = true;
  $("formView").hidden = false;
  window.scrollTo(0, 0);
}

/* ---------------- PDF ---------------- */
function pdfName() {
  const d = readForm();
  return `${d.invNumber}_${d.carReg || "invoice"}_${d.custName || ""}`.replace(/[^\w-]+/g, "_").replace(/_+$/, "") + ".pdf";
}

async function makePdfBlob() {
  const paper = $("paper");
  const prev = paper.style.transform;
  paper.style.transform = "";
  try {
    return await html2pdf().set({
      margin: 0,
      filename: pdfName(),
      image: { type: "jpeg", quality: 0.96 },
      html2canvas: { scale: 2, useCORS: true, windowWidth: 900 },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"] }
    }).from(paper.firstElementChild).outputPdf("blob");
  } finally {
    paper.style.transform = prev;
  }
}

async function downloadPdf() {
  if (typeof html2pdf === "undefined") { window.print(); return; }
  const btn = $("pdfBtn"); btn.disabled = true; btn.textContent = "Making PDF…";
  try {
    const blob = await makePdfBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = pdfName(); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (e) {
    console.error(e); alert("Couldn't make the PDF. Use Print → Save as PDF instead.");
  } finally {
    btn.disabled = false; btn.textContent = "Download PDF";
  }
}

async function sharePdf() {
  const btn = $("shareBtn"); btn.disabled = true;
  try {
    const blob = await makePdfBlob();
    const file = new File([blob], pdfName(), { type: "application/pdf" });
    await navigator.share({ files: [file], title: "Invoice " + readForm().invNumber });
  } catch (e) { if (e.name !== "AbortError") console.error(e); }
  finally { btn.disabled = false; }
}

/* ---------------- history ---------------- */
function saveHistory(d) {
  const list = store.get("vac_history", []).filter((x) => x.invNumber !== d.invNumber);
  list.unshift({ ...d, savedAt: Date.now() });
  store.set("vac_history", list.slice(0, 200));
}

function openHistory() {
  const list = store.get("vac_history", []);
  const ul = $("historyList");
  ul.innerHTML = list.length ? "" : `<li class="empty">No invoices saved yet.</li>`;
  list.forEach((d, idx) => {
    const li = document.createElement("li");
    li.innerHTML = `<div><b>${esc(d.invNumber)}</b> · ${esc(d.custName)} · ${esc(d.carReg)}
      <small>${esc(niceDate(d.invDate))} · ${money(d.subtotal)} · ${d.status === "paid" ? "Paid" : "Balance " + money(d.due)}</small></div>
      <button type="button" class="btn ghost small" data-i="${idx}">Open</button>`;
    li.querySelector("button").onclick = () => { fillForm(list[idx]); $("historyDlg").close(); showPreview(readForm()); };
    ul.appendChild(li);
  });
  $("historyDlg").showModal();
}

/* ---------------- wire up ---------------- */
function init() {
  QUICK_ITEMS.forEach((q) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = "+ " + q.desc;
    b.onclick = () => {
      // fill the first empty line if there is one, otherwise add a new line
      const empty = [...document.querySelectorAll("#items .item")].find((r) => !r.querySelector(".desc").value.trim());
      const row = empty || addItem();
      row.querySelector(".desc").value = q.desc;
      if (q.price !== "") row.querySelector(".price").value = q.price;
      row.querySelector(".price").focus();
      recalc();
    };
    $("chips").appendChild(b);
  });

  $("addItem").onclick = () => addItem().querySelector(".desc").focus();
  ["deposit", "status"].forEach((id) => $(id).addEventListener("input", recalc));

  $("invoiceForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const d = readForm();
    const missing = validate(d);
    if (missing.length) {
      $("formError").textContent = "Please add: " + missing.join(", ") + ".";
      $("formError").hidden = false;
      return;
    }
    $("formError").hidden = true;
    rememberNumber(d.invNumber);
    saveHistory(d);
    store.set("vac_draft", null);
    showPreview(d);
  });

  // keep an unsent draft if the page is closed by accident
  $("invoiceForm").addEventListener("input", () => store.set("vac_draft", readForm()));

  $("clearBtn").onclick = () => { if (confirm("Clear everything on this form?")) resetForm(); };
  $("editBtn").onclick = showForm;
  $("newBtn").onclick = () => { resetForm(); showForm(); };
  $("pdfBtn").onclick = downloadPdf;
  $("printBtn").onclick = () => window.print();
  $("historyBtn").onclick = openHistory;
  $("closeHistory").onclick = () => $("historyDlg").close();
  window.addEventListener("resize", () => { if (!$("previewView").hidden) fitPaper(); });

  if (navigator.canShare && navigator.canShare({ files: [new File([""], "x.pdf", { type: "application/pdf" })] })) {
    $("shareBtn").hidden = false;
    $("shareBtn").onclick = sharePdf;
  }

  resetForm();
  const draft = store.get("vac_draft", null);
  if (draft && (draft.custName || draft.carReg || draft.items?.length)) fillForm(draft);
}

init();
