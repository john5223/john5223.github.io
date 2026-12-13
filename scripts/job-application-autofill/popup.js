import { APPLICATION_QUESTION_RULES, attachResumeToPage, fillKnownFields, RADIO_FIELD_RULES, TEXT_FIELD_RULES } from "./autofill.mjs";
import { APPLICATION_QUESTION_FIELDS, PROFILE_DEFAULTS, PROFILE_FIELDS } from "./profile.mjs";

const form = document.querySelector("#profile-form");
const status = document.querySelector("#status");
const diagnostics = document.querySelector("#diagnostics");
const fillButton = document.querySelector("#fill-button");
const inspectButton = document.querySelector("#inspect-button");
const resetButton = document.querySelector("#reset-button");
const applicationQuestionFields = document.querySelector("#application-question-fields");
const resumeFileInput = document.querySelector("#resume-file");
const resumeStatus = document.querySelector("#resume-status");
const attachResumeButton = document.querySelector("#attach-resume-button");
const clearResumeButton = document.querySelector("#clear-resume-button");
const ashbyPermissionButton = document.querySelector("#ashby-permission-button");
const RESUME_STORAGE_KEY = "resumeAttachment";
const RESUME_MAX_BYTES = 3 * 1024 * 1024;
const ASHBY_ORIGIN_PERMISSION = "https://jobs.ashbyhq.com/*";

for (const field of APPLICATION_QUESTION_FIELDS) {
  const label = document.createElement("label");
  label.textContent = field.label;
  const select = document.createElement("select");
  select.name = `applicationAnswer.${field.key}`;
  const unknownOption = document.createElement("option");
  unknownOption.value = "";
  unknownOption.textContent = "Unconfirmed — leave unanswered";
  select.append(unknownOption);
  for (const answer of field.options) {
    const option = document.createElement("option");
    option.value = answer;
    option.textContent = answer;
    select.append(option);
  }
  label.append(select);
  applicationQuestionFields.append(label);
}

function showStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function setFormValues(profile) {
  form.elements.namedItem("fillWorkHistory").checked = profile.fillWorkHistory === true;
  for (const [key] of PROFILE_FIELDS) {
    const control = form.elements.namedItem(key);
    if (!control) continue;
    if (control instanceof HTMLInputElement && control.type === "checkbox") {
      control.checked = profile[key] === true;
    } else if (control instanceof HTMLSelectElement && typeof profile[key] === "boolean") {
      control.value = String(profile[key]);
    } else {
      control.value = profile[key] ?? "";
    }
  }
  for (const { key } of APPLICATION_QUESTION_FIELDS) {
    const control = form.elements.namedItem(`applicationAnswer.${key}`);
    if (control) control.value = profile.applicationAnswers?.[key] ?? "";
  }
}

function getFormProfile() {
  const profile = { ...PROFILE_DEFAULTS };
  for (const [key] of PROFILE_FIELDS) {
    const control = form.elements.namedItem(key);
    if (!control) continue;
    const value = control.value.trim();
    if (key === "workAuthorized" || key === "requiresSponsorship") {
      profile[key] = value === "" ? "" : value === "true";
    } else {
      profile[key] = value;
    }
  }
  profile.fillWorkHistory = form.elements.namedItem("fillWorkHistory").checked;
  profile.workHistoryRepairDefaultUpdated = true;
  profile.applicationAnswers = Object.fromEntries(APPLICATION_QUESTION_FIELDS.map(({ key }) => [
    key,
    form.elements.namedItem(`applicationAnswer.${key}`).value
  ]));
  profile.privateAnswersSeeded = true;
  profile.fullName = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
  profile.location = [profile.city, profile.state, profile.country].filter(Boolean).join(", ");
  return profile;
}

async function loadProfile() {
  const saved = await chrome.storage.local.get("profile");
  const profile = { ...PROFILE_DEFAULTS, ...(saved.profile ?? {}) };
  if (saved.profile && saved.profile.workHistoryRepairDefaultUpdated !== true) {
    profile.fillWorkHistory = true;
    profile.workHistoryRepairDefaultUpdated = true;
    await saveProfile(profile);
  }
  if (!profile.privateAnswersSeeded) {
    try {
      const response = await fetch(chrome.runtime.getURL("application-answers.local.json"));
      if (response.ok) {
        const localAnswers = await response.json();
        if (typeof localAnswers.workAuthorized === "boolean") profile.workAuthorized = localAnswers.workAuthorized;
        if (typeof localAnswers.requiresSponsorship === "boolean") profile.requiresSponsorship = localAnswers.requiresSponsorship;
        profile.applicationAnswers = Object.fromEntries(APPLICATION_QUESTION_FIELDS.map(({ key, options }) => [
          key,
          options.includes(localAnswers[key]) ? localAnswers[key] : ""
        ]));
        profile.privateAnswersSeeded = true;
        await saveProfile(profile);
      }
    } catch {
      // The private answer file is optional; if absent, application answers stay blank.
    }
  }
  setFormValues(profile);
}

async function saveProfile(profile) {
  await chrome.storage.local.set({ profile });
}

function setResumeStatus(message, isError = false) {
  resumeStatus.textContent = message;
  resumeStatus.classList.toggle("error", isError);
}

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

async function loadResumeAttachment() {
  const stored = await chrome.storage.local.get(RESUME_STORAGE_KEY);
  const attachment = stored[RESUME_STORAGE_KEY];
  setResumeStatus(attachment?.name ? `Saved locally: ${attachment.name}` : "No resume selected.");
  const hasAshbyPermission = await chrome.permissions.contains({ origins: [ASHBY_ORIGIN_PERMISSION] });
  ashbyPermissionButton.textContent = hasAshbyPermission
    ? "Embedded Ashby access enabled"
    : "Enable embedded Ashby applications";
  ashbyPermissionButton.disabled = hasAshbyPermission;
}

async function runOnActivePage(profile, dryRun) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !/^https?:\/\//i.test(tab.url || "")) {
    throw new Error("Open a job application page in a normal browser tab first.");
  }
  const [result] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: fillKnownFields,
    args: [profile, TEXT_FIELD_RULES, RADIO_FIELD_RULES, dryRun, APPLICATION_QUESTION_RULES]
  });
  return result?.result ?? { filled: [], inspected: [] };
}

async function getActiveWebTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !/^https?:\/\//i.test(tab.url || "")) {
    throw new Error("Open a job application page in a normal browser tab first.");
  }
  return tab;
}

resumeFileInput.addEventListener("change", async () => {
  const file = resumeFileInput.files?.[0];
  if (!file) return;
  const allowedExtension = /\.(pdf|doc|docx|odt|rtf|txt|md)$/i.test(file.name);
  if (!allowedExtension || file.size === 0 || file.size > RESUME_MAX_BYTES) {
    resumeFileInput.value = "";
    setResumeStatus("Choose a non-empty PDF/DOC/DOCX/ODT/RTF/TXT/MD resume no larger than 3 MiB.", true);
    return;
  }
  try {
    const attachment = {
      name: file.name,
      type: file.type || "application/octet-stream",
      size: file.size,
      lastModified: file.lastModified,
      base64: toBase64(await file.arrayBuffer())
    };
    await chrome.storage.local.set({ [RESUME_STORAGE_KEY]: attachment });
    resumeFileInput.value = "";
    setResumeStatus(`Saved locally: ${attachment.name}`);
  } catch (error) {
    setResumeStatus(error?.message || "Could not save this resume in local extension storage.", true);
  }
});

clearResumeButton.addEventListener("click", async () => {
  try {
    await chrome.storage.local.remove(RESUME_STORAGE_KEY);
    resumeFileInput.value = "";
    setResumeStatus("Saved resume cleared from this browser.");
  } catch (error) {
    setResumeStatus(error?.message || "Could not clear the saved resume.", true);
  }
});

ashbyPermissionButton.addEventListener("click", async () => {
  ashbyPermissionButton.disabled = true;
  try {
    const granted = await chrome.permissions.request({ origins: [ASHBY_ORIGIN_PERMISSION] });
    if (!granted) {
      setResumeStatus("Ashby access was not granted. Open the application directly in an Ashby tab or allow embedded Ashby access.", true);
      return;
    }
    setResumeStatus("Embedded Ashby access enabled. Review the current application and click Attach resume when ready.");
    await loadResumeAttachment();
  } catch (error) {
    setResumeStatus(error?.message || "Could not request Ashby access.", true);
  } finally {
    const hasPermission = await chrome.permissions.contains({ origins: [ASHBY_ORIGIN_PERMISSION] }).catch(() => false);
    ashbyPermissionButton.disabled = hasPermission;
    if (hasPermission) ashbyPermissionButton.textContent = "Embedded Ashby access enabled";
  }
});

attachResumeButton.addEventListener("click", async () => {
  attachResumeButton.disabled = true;
  try {
    const stored = await chrome.storage.local.get(RESUME_STORAGE_KEY);
    const attachment = stored[RESUME_STORAGE_KEY];
    if (!attachment?.base64 || !attachment?.name) {
      throw new Error("Choose a resume file first.");
    }
    const tab = await getActiveWebTab();
    const hasAshbyPermission = await chrome.permissions.contains({ origins: [ASHBY_ORIGIN_PERMISSION] });
    const isEmbeddedAshbyHost = /^https:\/\/([^/]+\.)?hightouch\.com\//i.test(tab.url || "");
    if (isEmbeddedAshbyHost && !hasAshbyPermission) {
      throw new Error("This Hightouch form is embedded from Ashby. Click “Enable embedded Ashby applications” first, or open the application directly in an Ashby tab.");
    }

    const previews = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: attachResumeToPage,
      args: [attachment, true]
    });
    const found = previews.filter(({ result }) => ["ready", "already-attached"].includes(result?.status));
    if (found.length === 0) {
      throw new Error("No clearly labeled resume upload field was found. The cover-letter and resume-parsing fields are intentionally ignored.");
    }
    if (found.length > 1) {
      throw new Error("More than one resume upload field was found across this page. Nothing was changed; open the specific application form directly.");
    }
    if (found[0].result.status === "already-attached") {
      setResumeStatus("This application already has a resume selected; nothing was replaced.");
      return;
    }

    const [attached] = await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [found[0].frameId] },
      func: attachResumeToPage,
      args: [attachment, false]
    });
    if (attached?.result?.status !== "attached") {
      throw new Error("The resume field could not be updated. Nothing was submitted; attach the file manually.");
    }
    setResumeStatus(`Attached ${attached.result.name}. Review the form; it has not been submitted.`);
  } catch (error) {
    setResumeStatus(error?.message || "Could not attach the resume.", true);
  } finally {
    attachResumeButton.disabled = false;
  }
});

function displayDiagnostics(result) {
  const fields = result.observed ?? [];
  diagnostics.textContent = fields.length
    ? fields.slice(0, 30).map((field) => {
      const automationId = field.automationId ? ` [${field.automationId}]` : "";
      const match = field.key ? `MATCH ${field.key}` : "unmatched";
      return `${match}: ${field.label} (${field.tag}/${field.type})${automationId}`;
    }).join("\n")
    : "No visible answer controls detected. Workday custom widgets may not be standard DOM controls.";
}

inspectButton.addEventListener("click", async () => {
  inspectButton.disabled = true;
  showStatus("Inspecting supported fields without changing the page…");
  diagnostics.textContent = "";
  try {
    const result = await runOnActivePage(getFormProfile(), true);
    displayDiagnostics(result);
    const warning = result.applicationQuestionError ? ` ${result.applicationQuestionError}` : "";
    showStatus(`Inspection only: ${(result.inspected ?? []).length} supported field(s) matched among ${(result.observed ?? []).length} visible controls. No page data changed.${warning}`, Boolean(result.applicationQuestionError));
  } catch (error) {
    showStatus(error?.message || "Could not inspect this page.", true);
  } finally {
    inspectButton.disabled = false;
  }
});

fillButton.addEventListener("click", async () => {
  fillButton.disabled = true;
  showStatus("Checking the active page…");
  try {
    const profile = getFormProfile();
    await saveProfile(profile);
    const result = await runOnActivePage(profile, false);
    const filledKeys = result.filled ?? [];
    const labels = [...new Set(filledKeys)].map((key) => {
      const field = PROFILE_FIELDS.find(([fieldKey]) => fieldKey === key);
      if (field) return field[1];
      return ({
        workCompany: "Employer",
        workJobTitle: "Job title",
        workStartDate: "Start month",
        workEndDate: "End month",
        workDescription: "Job description"
      })[key] ?? key;
    });
    const summary = labels.length ? `Filled: ${labels.join(", ")}.` : "No supported empty fields were matched.";
    displayDiagnostics(result);
    const historySummary = result.workHistoryUpdated
      ? ` Repaired ${result.workHistoryUpdated} Workday work-history fields.`
      : "";
    const historyWarning = result.workHistoryError ? ` Work-history repair skipped: ${result.workHistoryError}` : "";
    const questionSummary = result.applicationQuestionsUpdated
      ? ` Filled ${result.applicationQuestionsUpdated} configured Leidos question(s).`
      : "";
    const questionWarning = result.applicationQuestionError ? ` Question filling stopped: ${result.applicationQuestionError}` : "";
    const hasWarning = Boolean(result.workHistoryError || result.applicationQuestionError);
    showStatus(`${summary}${historySummary}${historyWarning}${questionSummary}${questionWarning} Nothing was submitted; review the page before continuing.`, hasWarning);
  } catch (error) {
    showStatus(error?.message || "Could not fill this page.", true);
  } finally {
    fillButton.disabled = false;
  }
});

resetButton.addEventListener("click", async () => {
  try {
    setFormValues(PROFILE_DEFAULTS);
    const profile = {
      ...PROFILE_DEFAULTS,
      workHistoryRepairDefaultUpdated: true,
      privateAnswersSeeded: true,
      fullName: [PROFILE_DEFAULTS.firstName, PROFILE_DEFAULTS.lastName].join(" "),
      location: [PROFILE_DEFAULTS.city, PROFILE_DEFAULTS.state, PROFILE_DEFAULTS.country].join(", ")
    };
    await saveProfile(profile);
    showStatus("Reset to known defaults. Salary and legal answers remain unconfirmed.");
  } catch (error) {
    showStatus(error?.message || "Could not reset the profile.", true);
  }
});

loadProfile().catch((error) => showStatus(error?.message || "Could not load the local profile.", true));
loadResumeAttachment().catch((error) => setResumeStatus(error?.message || "Could not load the locally saved resume.", true));
