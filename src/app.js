import { parseTelemetryFrame, evaluatePassWindow } from "./telemetry.js";

const history = [];

export function initApp(doc = document) {
  const form = doc.getElementById("telemetry-form");
  const input = doc.getElementById("telemetry-input");
  const elevationInput = doc.getElementById("elevation-input");
  const passStatus = doc.getElementById("pass-status");
  const feedback = doc.getElementById("feedback");
  const tbody = doc.getElementById("telemetry-rows");

  if (!form || !input || !tbody) return;

  const updatePass = () => {
    const elev = Number(elevationInput?.value ?? 0);
    try {
      const res = evaluatePassWindow(elev);
      passStatus.textContent = res.visible
        ? `Passage actif (${res.elevationDeg}° ≥ ${res.minElevationDeg}°)`
        : `Hors fenêtre (${res.elevationDeg}° < ${res.minElevationDeg}°)`;
      passStatus.dataset.visible = String(res.visible);
    } catch (err) {
      passStatus.textContent = err.message;
    }
  };

  elevationInput?.addEventListener("input", updatePass);
  updatePass();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const parsed = parseTelemetryFrame(input.value);

    if (!parsed.valid) {
      feedback.textContent = `Erreur : ${parsed.error}`;
      feedback.className = "feedback error";
      return;
    }

    history.unshift(parsed);
    feedback.textContent = parsed.alert
      ? `Alerte détectée sur ${parsed.satId} (${parsed.version})`
      : `Trame ${parsed.version} archivée pour ${parsed.satId}`;
    feedback.className = parsed.alert ? "feedback alert" : "feedback ok";

    tbody.innerHTML = history
      .map(
        (item) => `
        <tr>
          <td>${item.satId}</td>
          <td>${item.version}</td>
          <td>${Number.isNaN(item.battery) ? "N/A" : `${item.battery}%`}</td>
          <td>${Number.isNaN(item.temp) ? "N/A" : `${item.temp}°C`}</td>
          <td>${item.mode}</td>
          <td>${item.alert ? "ALERTE" : "OK"}</td>
        </tr>`
      )
      .join("");

    input.value = "";
  });
}

if (typeof document !== "undefined") {
  initApp(document);
}
