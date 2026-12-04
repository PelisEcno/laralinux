const { invoke } = window.__TAURI__.core;

const DEFAULT_SERVICES = [
  { name: "MySQL / MariaDB", target: "mariadb", kind: "systemd", port: 3306 },
  { name: "PostgreSQL", target: "postgresql", kind: "systemd", port: 5432 },
];

let services = JSON.parse(localStorage.getItem("laralinux_v4")) || DEFAULT_SERVICES;
let editingIndex = null;

function setStatus(text) {
  document.getElementById("status-text").textContent = text;
}

function getIconClass(name) {
  const n = name.toLowerCase();
  if (n.includes("mysql") || n.includes("maria") || n.includes("postgres")) return "bi-database-fill";
  if (n.includes("nginx") || n.includes("apache") || n.includes("http")) return "bi-globe2";
  if (n.includes("redis")) return "bi-layers-fill";
  return "bi-cpu";
}

async function refresh() {
  try {
    const statuses = await invoke("get_services_status", { services });
    const container = document.getElementById("services-list");
    container.innerHTML = statuses.map((s, idx) => `
      <div class="service-row">
        <div class="service-left">
          <div class="service-icon">
            <i class="bi ${getIconClass(s.name)}"></i>
          </div>
          <div>
            <div class="service-name">
              <span>${s.name}</span>
              <span class="badge-kind">${s.kind}</span>
            </div>
            <div class="service-meta">
              <span class="status-dot ${s.active ? "active" : ""}"></span>
              <span>${s.active ? "En ejecución" : "Detenido"}</span>
              <span>·</span>
              <span>Puerto ${s.port} (${s.port_open ? "abierto" : "cerrado"})</span>
            </div>
          </div>
        </div>
        <div class="service-right">
          <button class="btn-del" onclick="openEditModal(${idx})" title="Editar puerto o servicio">
            <i class="bi bi-pencil"></i>
          </button>
          ${idx >= 2 ? `<button class="btn-del" onclick="removeService(${idx})" title="Eliminar"><i class="bi bi-trash3"></i></button>` : ""}
          <label class="mac-switch">
            <input type="checkbox" ${s.active ? "checked" : ""} onchange="toggleOne(${idx}, this.checked)">
            <span class="slider"></span>
          </label>
        </div>
      </div>
    `).join("");
  } catch (e) {
    setStatus("Error leyendo servicios");
  }
}

window.toggleOne = async (idx, turnOn) => {
  const srv = services[idx];
  const action = turnOn ? "start" : "stop";
  setStatus(`${turnOn ? "Iniciando" : "Deteniendo"} ${srv.name}...`);
  try {
    await invoke("control_service", { action, kind: srv.kind, target: srv.target });
    setStatus(`${srv.name} ${turnOn ? "iniciado" : "detenido"}`);
  } catch (e) {
    setStatus("Operación cancelada");
  }
  await refresh();
};

window.removeService = (idx) => {
  services.splice(idx, 1);
  localStorage.setItem("laralinux_v4", JSON.stringify(services));
  refresh();
};

const modal = document.getElementById("modal-backdrop");
const sheetTitle = modal.querySelector("h3");

window.openEditModal = (idx) => {
  editingIndex = idx;
  const srv = services[idx];
  sheetTitle.textContent = "Editar servicio";
  document.getElementById("inp-name").value = srv.name;
  document.getElementById("inp-kind").value = srv.kind;
  document.getElementById("inp-target").value = srv.target;
  document.getElementById("inp-port").value = srv.port;
  modal.classList.remove("hidden");
};

document.getElementById("btn-open-modal").onclick = () => {
  editingIndex = null;
  sheetTitle.textContent = "Nuevo servicio";
  document.getElementById("inp-name").value = "";
  document.getElementById("inp-kind").value = "systemd";
  document.getElementById("inp-target").value = "";
  document.getElementById("inp-port").value = "";
  modal.classList.remove("hidden");
};

document.getElementById("btn-cancel-modal").onclick = () => {
  editingIndex = null;
  modal.classList.add("hidden");
};

document.getElementById("btn-save-service").onclick = () => {
  const name = document.getElementById("inp-name").value.trim();
  const kind = document.getElementById("inp-kind").value;
  const target = document.getElementById("inp-target").value.trim();
  const port = parseInt(document.getElementById("inp-port").value || "0", 10);

  if (!name || !target) return;

  if (editingIndex !== null) {
    services[editingIndex] = { name, kind, target, port };
    setStatus(`Configuración de ${name} actualizada`);
  } else {
    services.push({ name, kind, target, port });
    setStatus(`${name} añadido`);
  }

  localStorage.setItem("laralinux_v4", JSON.stringify(services));
  editingIndex = null;
  modal.classList.add("hidden");
  refresh();
};

document.getElementById("btn-start-all").onclick = async () => {
  setStatus("Iniciando todos los servicios...");
  for (const s of services) {
    try {
      await invoke("control_service", { action: "start", kind: s.kind, target: s.target });
    } catch (_) {}
  }
  setStatus("Listo");
  await refresh();
};

document.getElementById("btn-stop-all").onclick = async () => {
  setStatus("Deteniendo todos los servicios...");
  for (const s of services) {
    try {
      await invoke("control_service", { action: "stop", kind: s.kind, target: s.target });
    } catch (_) {}
  }
  setStatus("Servicios detenidos");
  await refresh();
};

document.getElementById("btn-heidisql").onclick = () => {
  invoke("launch_app", { cmd: "heidisql" });
  setStatus("Abriendo HeidiSQL...");
};

refresh();
setInterval(refresh, 3000);

// Eventos del modal Acerca de
const aboutModal = document.getElementById("about-backdrop");
document.getElementById("btn-open-about").onclick = () => aboutModal.classList.remove("hidden");
document.getElementById("btn-close-about").onclick = () => aboutModal.classList.add("hidden");
aboutModal.onclick = (e) => {
  if (e.target === aboutModal) aboutModal.classList.add("hidden");
};

const aboutModal = document.getElementById("about-backdrop");
const btnOpenAbout = document.getElementById("btn-open-about");
const btnCloseAbout = document.getElementById("btn-close-about");
if (btnOpenAbout && aboutModal) btnOpenAbout.onclick = () => aboutModal.classList.remove("hidden");
if (btnCloseAbout && aboutModal) btnCloseAbout.onclick = () => aboutModal.classList.add("hidden");
if (aboutModal) aboutModal.onclick = (e) => { if (e.target === aboutModal) aboutModal.classList.add("hidden"); };
