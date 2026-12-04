const STORAGE_KEYS = { clients: "naty_clients_v1", bookings: "naty_bookings_v1", payments: "naty_payments_v1" };
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const fmtDate = (iso) => { if(!iso) return "—"; const [y,m,d]=iso.split("-"); return `${d}/${m}/${y}`; };
const escapeHTML = (v="") => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let clients = JSON.parse(localStorage.getItem(STORAGE_KEYS.clients) || "null");
let bookings = JSON.parse(localStorage.getItem(STORAGE_KEYS.bookings) || "null");
let payments = JSON.parse(localStorage.getItem(STORAGE_KEYS.payments) || "[]");
if(!clients){ clients = [
 {id:1,name:"María Fernanda Rojas",ci:"7284512",phone:"72450123",created:todayISO()},
 {id:2,name:"José Luis Quispe",ci:"8451290",phone:"73890214",created:todayISO()},
 {id:3,name:"Daniela Flores Mamani",ci:"9123674",phone:"69641258",created:todayISO()}
]; saveClients(); }
if(!bookings){ bookings = []; saveBookings(); }
let modalMode = "", editingId = null, toastTimer;
function saveClients(){localStorage.setItem(STORAGE_KEYS.clients,JSON.stringify(clients));}
function saveBookings(){localStorage.setItem(STORAGE_KEYS.bookings,JSON.stringify(bookings));}
function savePayments(){localStorage.setItem(STORAGE_KEYS.payments,JSON.stringify(payments));}
function money(n){return "Bs "+Number(n||0).toLocaleString("es-BO",{minimumFractionDigits:2,maximumFractionDigits:2});}
function getBooking(id){return bookings.find(b=>b.id===Number(id));}
function showToast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2600);}
function initials(name){return (name||"?").trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase();}
function getClient(id){return clients.find(c=>c.id===Number(id));}
function activeBookings(){return bookings.filter(b=>b.status!=="Cancelada");}
function timeToMin(t){const [h,m]=t.split(":").map(Number);return h*60+m;}
function overlaps(aStart,aEnd,bStart,bEnd){return timeToMin(aStart)<timeToMin(bEnd) && timeToMin(bStart)<timeToMin(aEnd);}
function conflict(date,start,end,ignoreId=null){return activeBookings().find(b=>b.date===date && b.id!==ignoreId && overlaps(start,end,b.start,b.end));}
function clientCell(c){return `<div class="client-cell"><span class="client-avatar">${escapeHTML(initials(c?.name||"Cliente"))}</span><span><b>${escapeHTML(c?.name||"Cliente no encontrado")}</b><small>${escapeHTML(c?.phone||"")}</small></span></div>`;}
function statusBadge(status){return `<span class="status ${status==="Activa"?"active":"cancelled"}">${escapeHTML(status)}</span>`;}
function renderAll(){renderDashboard();renderClients();renderBookings();renderAvailability();renderPayments();renderIncomes();renderReports();}
function renderDashboard(){
 $("#statBookings").textContent=bookings.length;
 $("#statToday").textContent=activeBookings().filter(b=>b.date===todayISO()).length;
 $("#statClients").textContent=clients.length;
 const today=activeBookings().filter(b=>b.date===todayISO());
 let busy=0; for(let h=9;h<22;h++){if(today.some(b=>timeToMin(b.start)<(h+1)*60 && timeToMin(b.end)>h*60))busy++;}
 $("#statFree").textContent=13-busy;
 const rows=activeBookings().filter(b=>b.date>=todayISO()).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)).slice(0,6);
 $("#upcomingTable").innerHTML=rows.map(b=>{const c=getClient(b.clientId);return `<tr><td>${clientCell(c)}</td><td><span class="sport-tag">${escapeHTML(b.sport)}</span></td><td>${fmtDate(b.date)}</td><td>${b.start} – ${b.end}</td><td>${statusBadge(b.status)}</td></tr>`}).join("");
 $("#emptyUpcoming").classList.toggle("hidden",rows.length>0);
}
function renderClients(){
 const q=($("#clientSearch")?.value||"").toLowerCase();
 const list=clients.filter(c=>[c.name,c.ci,c.phone].join(" ").toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
 $("#clientsTable").innerHTML=list.map(c=>`<tr><td>${clientCell(c)}</td><td>${escapeHTML(c.ci)}</td><td>${escapeHTML(c.phone)}</td><td>${fmtDate(c.created)}</td><td><button class="action-btn" data-edit-client="${c.id}">Editar</button><button class="action-btn danger" data-delete-client="${c.id}">Eliminar</button></td></tr>`).join("");
 $("#clientCount").textContent=`${list.length} cliente${list.length===1?"":"s"}`;
 $("#emptyClients").classList.toggle("hidden",list.length>0);
}
function renderBookings(){
 const q=($("#bookingSearch")?.value||"").toLowerCase(), st=$("#bookingStatus")?.value||"all", dt=$("#bookingDateFilter")?.value||"";
 const list=bookings.filter(b=>{const c=getClient(b.clientId);return (!q||`${c?.name||""} ${b.sport}`.toLowerCase().includes(q))&&(st==="all"||b.status===st)&&(!dt||b.date===dt)}).sort((a,b)=>(b.date+b.start).localeCompare(a.date+a.start));
 $("#bookingsTable").innerHTML=list.map(b=>{const c=getClient(b.clientId);return `<tr><td>${clientCell(c)}</td><td><span class="sport-tag">${escapeHTML(b.sport)}</span></td><td>${fmtDate(b.date)}</td><td>${b.start} – ${b.end}</td><td>${statusBadge(b.status)}</td><td>${b.status==="Activa"?`<button class="action-btn" data-edit-booking="${b.id}">Editar</button><button class="action-btn danger" data-cancel-booking="${b.id}">Cancelar</button>`:`<button class="action-btn" data-delete-booking="${b.id}">Eliminar</button>`}</td></tr>`}).join("");
 $("#emptyBookings").classList.toggle("hidden",list.length>0);
}
function renderAvailability(){
 const date=$("#availabilityDate")?.value||todayISO(); const day=activeBookings().filter(b=>b.date===date);
 const busySlots=[]; for(let h=9;h<22;h++){const b=day.find(x=>timeToMin(x.start)<(h+1)*60&&timeToMin(x.end)>h*60);busySlots.push({h,b});}
 const free=busySlots.filter(x=>!x.b).length;
 $("#availabilitySummary").innerHTML=`Para el <b>${fmtDate(date)}</b> hay <b>${free} bloques disponibles</b> y <b>${13-free} bloques reservados</b>.`;
 $("#slotsGrid").innerHTML=busySlots.map(x=>`<div class="slot ${x.b?"busy":""}"><b>${String(x.h).padStart(2,"0")}:00 – ${String(x.h+1).padStart(2,"0")}:00</b><small>${x.b?"Reservado":"Disponible"}</small></div>`).join("");
}

function renderPayments(){
 const q=($("#paymentSearch")?.value||"").toLowerCase();
 const list=payments.filter(p=>{const b=getBooking(p.bookingId),c=getClient(b?.clientId);return `${c?.name||""} ${p.method||""}`.toLowerCase().includes(q)}).sort((a,b)=>b.date.localeCompare(a.date));
 $("#paymentTotal").textContent=money(payments.reduce((s,p)=>s+Number(p.amount||0),0));
 $("#paymentCount").textContent=payments.length;$("#paymentCountLabel").textContent=`${list.length} pago${list.length===1?"":"s"}`;
 $("#paymentsTable").innerHTML=list.map(p=>{const b=getBooking(p.bookingId),c=getClient(b?.clientId);return `<tr><td>${clientCell(c)}</td><td>${b?`${fmtDate(b.date)} · ${b.start}-${b.end}`:"Reserva no encontrada"}</td><td>${fmtDate(p.date)}</td><td>${escapeHTML(p.method)}</td><td><b>${money(p.amount)}</b></td><td><button class="action-btn" data-edit-payment="${p.id}">Editar</button><button class="action-btn danger" data-delete-payment="${p.id}">Eliminar</button></td></tr>`}).join("");
 $("#emptyPayments").classList.toggle("hidden",list.length>0);
}
function renderIncomes(){
 const date=$("#incomeDate")?.value||todayISO(),list=payments.filter(p=>p.date===date);
 $("#dailyIncome").textContent=money(list.reduce((s,p)=>s+Number(p.amount||0),0));
 $("#incomeTable").innerHTML=list.map(p=>{const b=getBooking(p.bookingId),c=getClient(b?.clientId);return `<tr><td>${fmtDate(p.date)}</td><td>${escapeHTML(c?.name||"Cliente")}</td><td>${escapeHTML(b?.sport||"—")}</td><td>${escapeHTML(p.method)}</td><td><b>${money(p.amount)}</b></td></tr>`}).join("");
 $("#emptyIncome").classList.toggle("hidden",list.length>0);
}
function renderReports(){
 $("#reportBookings").textContent=bookings.length;$("#reportClients").textContent=clients.length;
 $("#reportPayments").textContent=payments.length;$("#reportIncome").textContent=money(payments.reduce((s,p)=>s+Number(p.amount||0),0));
 const list=[...payments].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8);
 $("#reportPaymentsTable").innerHTML=list.map(p=>{const b=getBooking(p.bookingId),c=getClient(b?.clientId);return `<tr><td>${fmtDate(p.date)}</td><td>${escapeHTML(c?.name||"Cliente")}</td><td>${b?`${fmtDate(b.date)} · ${b.start}-${b.end}`:"—"}</td><td><b>${money(p.amount)}</b></td></tr>`}).join("");
 $("#emptyReportPayments").classList.toggle("hidden",list.length>0);
}
function exportReport(){
 const rows=[["Fecha de pago","Cliente","Deporte","Fecha de reserva","Horario","Método","Monto (Bs)"]];
 payments.forEach(p=>{const b=getBooking(p.bookingId),c=getClient(b?.clientId);rows.push([p.date,c?.name||"Cliente",b?.sport||"",b?.date||"",b?`${b.start}-${b.end}`:"",p.method,p.amount]);});
 const csv="\\uFEFF"+rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(";")).join("\\n");
 const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="reporte_cancha_naty.csv";a.click();URL.revokeObjectURL(url);showToast("Reporte descargado correctamente.");
}
function switchView(view){
 $$(".view").forEach(v=>v.classList.toggle("active",v.id===`view-${view}`));
 $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
 const titles={dashboard:"Panel principal",clients:"Clientes",bookings:"Reservas",availability:"Disponibilidad",payments:"Control de cobros",incomes:"Control de ingresos",reports:"Reportes"};
 $("#pageTitle").textContent=titles[view]||"Panel principal";
 $("#sidebar").classList.remove("open");
 if(view==="availability")renderAvailability();
 if(view==="payments")renderPayments();
 if(view==="incomes")renderIncomes();
 if(view==="reports")renderReports();
}
function openModal(mode,id=null){
 modalMode=mode;editingId=id;$("#modalError").textContent="";$("#modalFields").innerHTML="";
 const isClient=mode==="client", isPayment=mode==="payment"; const current=isClient?clients.find(c=>c.id===id):isPayment?payments.find(p=>p.id===id):bookings.find(b=>b.id===id);
 $("#modalEyebrow").textContent=isClient?"DIRECTORIO DE CLIENTES":isPayment?"REGISTRO ECONÓMICO":"PROGRAMACIÓN DE HORARIOS";
 $("#modalTitle").textContent=(id?"Editar ":"Nuevo ")+(isClient?"cliente":isPayment?"cobro":"reserva");
 $("#saveModal").textContent=id?"Guardar cambios":(isClient?"Registrar cliente":isPayment?"Registrar cobro":"Registrar reserva");
 if(isClient){
  $("#modalFields").innerHTML=`
   <label class="full">Nombre completo<input name="name" maxlength="90" required value="${escapeHTML(current?.name||"")}" placeholder="Ej. Juan Pérez Mamani"></label>
   <label>Cédula de identidad<input name="ci" maxlength="20" required value="${escapeHTML(current?.ci||"")}" placeholder="Número de CI"></label>
   <label>Teléfono<input name="phone" maxlength="20" required value="${escapeHTML(current?.phone||"")}" placeholder="Número de contacto"></label>`;
 }else if(isPayment){
  const eligible=bookings.filter(b=>b.status==="Activa");
  if(!eligible.length){showToast("Primero debes registrar una reserva activa.");return;}
  const options=eligible.map(b=>{const c=getClient(b.clientId);return `<option value="${b.id}" ${Number(current?.bookingId)===b.id?"selected":""}>${escapeHTML(c?.name||"Cliente")} · ${fmtDate(b.date)} · ${b.start}-${b.end} · ${escapeHTML(b.sport)}</option>`}).join("");
  $("#modalFields").innerHTML=`
   <label class="full">Reserva<select name="bookingId" required>${options}</select></label>
   <label>Monto (Bs)<input name="amount" type="number" min="0.01" step="0.01" required value="${current?.amount||""}" placeholder="Ej. 80"></label>
   <label>Fecha de pago<input name="date" type="date" max="${todayISO()}" required value="${current?.date||todayISO()}"></label>
   <label class="full">Método de pago<select name="method" required>${["Efectivo","QR","Transferencia"].map(m=>`<option ${current?.method===m?"selected":""}>${m}</option>`).join("")}</select></label>`;
 }else{
  if(!clients.length){showToast("Primero debes registrar un cliente.");return;}
  const options=clients.map(c=>`<option value="${c.id}" ${Number(current?.clientId)===c.id?"selected":""}>${escapeHTML(c.name)}</option>`).join("");
  $("#modalFields").innerHTML=`
   <label class="full">Cliente<select name="clientId" required>${options}</select></label>
   <label>Deporte<select name="sport" required>${["Wally","Básquetbol","Fútbol de salón"].map(s=>`<option ${current?.sport===s?"selected":""}>${s}</option>`).join("")}</select></label>
   <label>Fecha<input name="date" type="date" min="${todayISO()}" required value="${current?.date||todayISO()}"></label>
   <label>Hora de inicio<input name="start" type="time" min="09:00" max="21:00" required value="${current?.start||"09:00"}"></label>
   <label>Hora de finalización<input name="end" type="time" min="10:00" max="22:00" required value="${current?.end||"10:00"}"></label>
   <label class="full">Observación (opcional)<input name="notes" maxlength="160" value="${escapeHTML(current?.notes||"")}" placeholder="Detalle adicional de la reserva"></label>`;
 }
 $("#modalBackdrop").classList.remove("hidden");
}
function closeModal(){$("#modalBackdrop").classList.add("hidden");$("#modalForm").reset();}
$("#modalForm").addEventListener("submit",e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget).entries());
 if(modalMode==="client"){
  const duplicate=clients.find(c=>c.ci.trim().toLowerCase()===data.ci.trim().toLowerCase()&&c.id!==editingId);
  if(duplicate){$("#modalError").textContent="Ya existe un cliente registrado con esa cédula.";return;}
  if(editingId){Object.assign(clients.find(c=>c.id===editingId),{name:data.name.trim(),ci:data.ci.trim(),phone:data.phone.trim()});showToast("Datos del cliente actualizados.");}
  else{clients.push({id:Date.now(),name:data.name.trim(),ci:data.ci.trim(),phone:data.phone.trim(),created:todayISO()});showToast("Cliente registrado correctamente.");}
  saveClients();
 }else if(modalMode==="payment"){
  const amount=Number(data.amount);
  if(!Number.isFinite(amount)||amount<=0){$("#modalError").textContent="Ingresa un monto válido mayor que cero.";return;}
  const duplicate=payments.find(p=>p.bookingId===Number(data.bookingId)&&p.id!==editingId);
  if(duplicate){$("#modalError").textContent="Esta reserva ya tiene un cobro registrado. Edita el cobro existente.";return;}
  const obj={bookingId:Number(data.bookingId),amount,date:data.date,method:data.method};
  if(editingId){Object.assign(payments.find(p=>p.id===editingId),obj);showToast("Cobro actualizado correctamente.");}
  else{payments.push({id:Date.now(),...obj});showToast("Cobro registrado correctamente.");}
  savePayments();
 }else{
  const start=timeToMin(data.start),end=timeToMin(data.end);
  if(!data.date||data.date<todayISO()){$("#modalError").textContent="Selecciona una fecha válida desde hoy.";return;}
  if(start<540||end>1320||end<=start){$("#modalError").textContent="El horario debe estar entre 09:00 y 22:00 y la hora final debe ser posterior a la inicial.";return;}
  const conflictBooking=conflict(data.date,data.start,data.end,editingId);
  if(conflictBooking){$("#modalError").textContent=`Ese horario se cruza con otra reserva (${conflictBooking.start}–${conflictBooking.end}). Selecciona otro horario.`;return;}
  const obj={clientId:Number(data.clientId),sport:data.sport,date:data.date,start:data.start,end:data.end,notes:data.notes.trim(),status:"Activa"};
  if(editingId){Object.assign(bookings.find(b=>b.id===editingId),obj);showToast("Reserva actualizada correctamente.");}
  else{bookings.push({id:Date.now(),...obj});showToast("Reserva registrada correctamente.");}
  saveBookings();
 }
 closeModal();renderAll();
});
function deleteClient(id){
 const has=bookings.some(b=>b.clientId===id&&b.status==="Activa");
 if(has){showToast("No se puede eliminar: el cliente tiene reservas activas.");return;}
 if(!confirm("¿Deseas eliminar este cliente?"))return;
 clients=clients.filter(c=>c.id!==id);saveClients();renderAll();showToast("Cliente eliminado.");
}
function cancelBooking(id){
 if(!confirm("¿Deseas cancelar esta reserva? El horario volverá a estar disponible."))return;
 const b=bookings.find(x=>x.id===id);if(b)b.status="Cancelada";
 saveBookings();renderAll();showToast("Reserva cancelada. Horario liberado.");
}
function deleteBooking(id){if(!confirm("¿Eliminar definitivamente esta reserva cancelada?"))return;bookings=bookings.filter(b=>b.id!==id);saveBookings();renderAll();showToast("Reserva eliminada.");}
$("#loginForm").addEventListener("submit",e=>{e.preventDefault();if($("#loginUser").value.trim()==="admin"&&$("#loginPassword").value==="naty2026"){$("#loginScreen").classList.add("hidden");$("#app").classList.remove("hidden");$("#todayLabel").textContent=new Date().toLocaleDateString("es-BO",{weekday:"short",day:"2-digit",month:"short",year:"numeric"});renderAll();}else $("#loginError").textContent="Usuario o contraseña incorrectos. Verifica tus datos.";});
$("#logoutBtn").addEventListener("click",()=>{if(confirm("¿Deseas cerrar la sesión?")){$("#app").classList.add("hidden");$("#loginScreen").classList.remove("hidden");$("#loginPassword").value="";}});
$$(".nav-item").forEach(b=>b.addEventListener("click",()=>switchView(b.dataset.view)));
document.addEventListener("click",e=>{
 const view=e.target.closest("[data-view]");if(view&&!view.classList.contains("nav-item"))switchView(view.dataset.view);
 const action=e.target.closest("[data-action]")?.dataset.action;if(action==="new-client")openModal("client");if(action==="new-booking")openModal("booking");
 const editC=e.target.closest("[data-edit-client]");if(editC)openModal("client",Number(editC.dataset.editClient));
 const delC=e.target.closest("[data-delete-client]");if(delC)deleteClient(Number(delC.dataset.deleteClient));
 const editB=e.target.closest("[data-edit-booking]");if(editB)openModal("booking",Number(editB.dataset.editBooking));
 const cancelB=e.target.closest("[data-cancel-booking]");if(cancelB)cancelBooking(Number(cancelB.dataset.cancelBooking));
 const delB=e.target.closest("[data-delete-booking]");if(delB)deleteBooking(Number(delB.dataset.deleteBooking));
 const editP=e.target.closest("[data-edit-payment]");if(editP)openModal("payment",Number(editP.dataset.editPayment));
 const delP=e.target.closest("[data-delete-payment]");if(delP&&confirm("¿Eliminar este registro de cobro?")){payments=payments.filter(p=>p.id!==Number(delP.dataset.deletePayment));savePayments();renderAll();showToast("Cobro eliminado.");}
});
$("#addClientBtn").addEventListener("click",()=>openModal("client"));
$("#addBookingBtn").addEventListener("click",()=>openModal("booking"));
$("#addPaymentBtn").addEventListener("click",()=>openModal("payment"));
$("#paymentSearch").addEventListener("input",renderPayments);
$("#incomeDate").value=todayISO();$("#incomeDate").addEventListener("change",renderIncomes);
$("#exportReportBtn").addEventListener("click",exportReport);
$("#closeModal").addEventListener("click",closeModal);$("#cancelModal").addEventListener("click",closeModal);
$("#modalBackdrop").addEventListener("click",e=>{if(e.target.id==="modalBackdrop")closeModal();});
$("#clientSearch").addEventListener("input",renderClients);
$("#bookingSearch").addEventListener("input",renderBookings);$("#bookingStatus").addEventListener("change",renderBookings);$("#bookingDateFilter").addEventListener("change",renderBookings);
$("#availabilityDate").value=todayISO();$("#availabilityDate").addEventListener("change",renderAvailability);
$("#menuToggle").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
