export const TEXT_FIELD_RULES = [
  { key: "firstName", patterns: ["first name"], kinds: ["text"] },
  { key: "lastName", patterns: ["last name", "family name"], kinds: ["text"] },
  { key: "fullName", patterns: ["full name", "your name"], kinds: ["text"] },
  { key: "email", patterns: ["email", "e mail"], kinds: ["text", "email"] },
  { key: "phone", patterns: ["phone", "mobile"], kinds: ["text", "tel"] },
  { key: "salaryExpectation", patterns: ["salary expectation", "base salary", "desired salary", "salary requirement"], kinds: ["text", "textarea"] },
  { key: "location", patterns: ["current city and state", "city and state", "current location", "location"], kinds: ["text", "textarea"] },
  { key: "city", patterns: ["city"], kinds: ["text", "select"] },
  { key: "state", patterns: ["state", "province"], kinds: ["text", "select"] },
  { key: "country", patterns: ["country"], kinds: ["text", "select"] },
  { key: "linkedin", patterns: ["linkedin"], kinds: ["text", "url"] },
  { key: "github", patterns: ["github"], kinds: ["text", "url"] },
  { key: "website", patterns: ["portfolio", "personal website", "website url", "website"], kinds: ["text", "url"] },
  { key: "tradingExperience", patterns: ["fintech", "trading", "exchange", "crypto", "sports betting", "regulated environment"], kinds: ["textarea"] },
  { key: "personalSummary", patterns: ["personal summary", "professional summary", "tell us a little more about yourself"], kinds: ["textarea"] }
];

// Injected only after the user explicitly clicks “Attach resume”. Keep this
// function self-contained; Chrome serializes it into the target frame.
export function attachResumeToPage(attachment, dryRun = false) {
  const normalize = (value) => String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
  const resumeLabels = new Set(["resume", "resume cv", "cv resume", "curriculum vitae"]);
  const fields = Array.from(document.querySelectorAll('input[type="file"]'));
  const candidates = fields.filter((field) => {
    if (field.disabled) return false;
    const labels = Array.from(field.labels ?? []).map((label) => label.innerText || label.textContent || "");
    const ids = [field.id, field.name, field.getAttribute("aria-label")].map(normalize);
    const context = [];
    let ancestor = field.parentElement;
    for (let depth = 0; ancestor && depth < 3; depth += 1, ancestor = ancestor.parentElement) {
      context.push(ancestor.innerText || ancestor.textContent || "");
    }
    if (context.some((text) => normalize(text).includes("autofill from resume"))) return false;
    return labels.some((label) => resumeLabels.has(normalize(label)))
      || ids.some((id) => id === "resume" || id.endsWith(" resume") || id.startsWith("resume "));
  });

  if (candidates.length === 0) return { status: "not-found", count: 0 };
  if (candidates.length > 1) return { status: "ambiguous", count: candidates.length };
  const field = candidates[0];
  if (field.files?.length) return { status: "already-attached", count: 1 };
  if (dryRun) return { status: "ready", count: 1 };
  if (!attachment?.base64 || !attachment?.name) return { status: "missing-file", count: 1 };

  try {
    const binary = atob(attachment.base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const file = new File([bytes], attachment.name, {
      type: attachment.type || "application/octet-stream",
      lastModified: attachment.lastModified || Date.now()
    });
    const transfer = new DataTransfer();
    transfer.items.add(file);
    field.files = transfer.files;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
    return field.files?.length
      ? { status: "attached", count: 1, name: field.files[0].name }
      : { status: "failed", count: 1 };
  } catch {
    return { status: "failed", count: 1 };
  }
}

export const RADIO_FIELD_RULES = [
  { key: "workAuthorized", patterns: ["legally authorized to work", "authorized to work in the u s", "authorized to work in the us"] },
  { key: "requiresSponsorship", patterns: ["require employer sponsorship", "sponsorship for work authorization", "require sponsorship"] },
  { key: "backendExperience", patterns: ["years of hands on backend experience", "years of backend experience"] },
  { key: "cloudExperience", patterns: ["years of experience building on aws", "years of cloud experience", "years of experience with aws"] }
];

export const APPLICATION_QUESTION_RULES = [
  { key: "genderDisclosure", patterns: ["gender"] },
  { key: "raceEthnicityDisclosure", patterns: ["what is your race"] },
  { key: "protectedVeteranDisclosure", patterns: ["categories of protected veterans"] },
  { key: "postGovernmentEmployment", patterns: ["post government employment certification"] },
  { key: "dodOfficialPast24Months", patterns: ["serve as an official or employee of the dod"] },
  { key: "usWorkEligibility", patterns: ["legally eligible for employment in the united states"] },
  { key: "highestEducation", patterns: ["highest level of education you ve received"] },
  { key: "degreeEarnedPast24Months", patterns: ["did you obtain this degree in the last 24 months"] },
  { key: "degreeInProgress", patterns: ["currently working towards a bachelors or master s degree"] },
  { key: "activeClearance", patterns: ["hold an active u s government security clearance"] },
  { key: "nonUsGovernmentOfficial", patterns: ["currently or have you previously been a non us government official"] },
  { key: "relationshipToNonUsOfficial", patterns: ["immediate family member", "close personal relationship"] },
  { key: "willingToRelocate", patterns: ["willing to relocate if required by the position"] },
  { key: "emailContactConsent", patterns: ["consent to being contacted by email"] },
  { key: "smsContactConsent", patterns: ["consent to being contacted by text sms"] },
  { key: "militarySpouse", patterns: ["current or former military spouse"] }
];

function normalize(value) {
  return String(value ?? "")
    .toLowerCase()
    .replaceAll("&", " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function resolveTextAnswer(label, kind, profile, rules = TEXT_FIELD_RULES) {
  const normalizedLabel = normalize(label);
  for (const rule of rules) {
    if (!rule.kinds.includes(kind) || !rule.patterns.some((pattern) => normalizedLabel.includes(normalize(pattern)))) {
      continue;
    }
    let value = profile[rule.key];
    if (rule.key === "fullName") value = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
    if (typeof value === "string" && value.trim()) return { key: rule.key, value: value.trim() };
    if (typeof value === "number" && Number.isFinite(value)) return { key: rule.key, value: String(value) };
  }
  return null;
}

export function resolveRadioAnswer(question, profile, rules = RADIO_FIELD_RULES) {
  const normalizedQuestion = normalize(question);
  const rule = rules.find((candidate) => candidate.patterns.some((pattern) => normalizedQuestion.includes(normalize(pattern))));
  if (!rule) return null;
  const value = profile[rule.key];
  return typeof value === "boolean" ? { key: rule.key, value } : null;
}

export function resolveApplicationQuestion(question, profile, rules = APPLICATION_QUESTION_RULES) {
  const normalizedQuestion = normalize(question);
  const matches = rules.filter((rule) => rule.patterns.some((pattern) => normalizedQuestion.includes(normalize(pattern))));
  if (matches.length !== 1) return null;
  const value = profile.applicationAnswers?.[matches[0].key];
  return typeof value === "string" && value.trim()
    ? { key: matches[0].key, value: value.trim() }
    : null;
}

export function isAffirmativeOption(value, label = "") {
  const normalizedValue = normalize(value);
  const normalizedLabel = normalize(label);
  if (["true", "yes", "1"].includes(normalizedValue) || /\b(yes|true)\b/.test(normalizedLabel)) return true;
  if (["false", "no", "0"].includes(normalizedValue) || /\b(no|false)\b/.test(normalizedLabel)) return false;
  return null;
}

const US_STATE_NAMES = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado",
  CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho",
  IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
  ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi",
  MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
  NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma",
  OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
  TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington",
  WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", DC: "District of Columbia"
};

function normalizedAliases(value) {
  const normalized = normalize(value);
  if (normalized === "usa" || normalized === "us") return ["usa", "us", "united states", "united states of america"];
  const stateName = US_STATE_NAMES[String(value ?? "").trim().toUpperCase()];
  return stateName ? [normalized, normalize(stateName)] : [normalized];
}

export function resolveSelectOption(value, options) {
  const aliases = normalizedAliases(value).filter(Boolean);
  const matches = Array.from(options ?? []).filter((option) => {
    const optionValues = [option.value, option.label, option.textContent].map(normalize);
    return aliases.some((alias) => optionValues.includes(alias));
  });
  return matches.length === 1 ? matches[0].value : null;
}

// This function is injected into the active tab. Keep it self-contained because
// Chrome serializes it rather than retaining module imports or closures.
export async function fillKnownFields(profile, textRules = TEXT_FIELD_RULES, radioRules = RADIO_FIELD_RULES, dryRun = false, applicationQuestionRules = APPLICATION_QUESTION_RULES) {
  const normalizeInPage = (value) => String(value ?? "")
    .toLowerCase()
    .replaceAll("&", " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");

  const textAnswer = (label, kind) => {
    const normalizedLabel = normalizeInPage(label);
    for (const rule of textRules) {
      if (!rule.kinds.includes(kind) || !rule.patterns.some((pattern) => normalizedLabel.includes(normalizeInPage(pattern)))) continue;
      let value = profile[rule.key];
      if (rule.key === "fullName") value = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
      if (typeof value === "string" && value.trim()) return { key: rule.key, value: value.trim() };
      if (typeof value === "number" && Number.isFinite(value)) return { key: rule.key, value: String(value) };
    }
    return null;
  };

  const radioAnswer = (question) => {
    const normalizedQuestion = normalizeInPage(question);
    const rule = radioRules.find((candidate) => candidate.patterns.some((pattern) => normalizedQuestion.includes(normalizeInPage(pattern))));
    if (!rule || typeof profile[rule.key] !== "boolean") return null;
    return { key: rule.key, value: profile[rule.key] };
  };

  const applicationQuestionAnswer = (question) => {
    const normalizedQuestion = normalizeInPage(question);
    const matches = applicationQuestionRules.filter((rule) => rule.patterns
      .some((pattern) => normalizedQuestion.includes(normalizeInPage(pattern))));
    if (matches.length !== 1) return null;
    const value = profile.applicationAnswers?.[matches[0].key];
    return typeof value === "string" && value.trim()
      ? { key: matches[0].key, value: value.trim() }
      : null;
  };

  const selectOption = (value, options) => {
    const normalizeOption = (item) => normalizeInPage(item);
    const aliases = [normalizeOption(value)];
    if (aliases[0] === "usa" || aliases[0] === "us") aliases.push("united states", "united states of america");
    const stateNames = {
      AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado",
      CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho",
      IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
      ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi",
      MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
      NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma",
      OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
      TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington",
      WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", DC: "District of Columbia"
    };
    const stateName = stateNames[String(value ?? "").trim().toUpperCase()];
    if (stateName) aliases.push(normalizeOption(stateName));
    const matches = options.filter((option) => [option.value, option.label, option.textContent]
      .map(normalizeOption).some((candidate) => aliases.includes(candidate)));
    return matches.length === 1 ? matches[0].value : null;
  };

  const optionValue = (radio, label) => {
    const value = normalizeInPage(radio.value);
    const optionLabel = normalizeInPage(label);
    if (["true", "yes", "1"].includes(value) || /\b(yes|true)\b/.test(optionLabel)) return true;
    if (["false", "no", "0"].includes(value) || /\b(no|false)\b/.test(optionLabel)) return false;
    return null;
  };

  const humanizeIdentifier = (value) => String(value ?? "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ");

  const labelsFor = (element) => {
    const labels = Array.from(element.labels ?? []).map((label) => label.innerText || label.textContent || "");
    const describedBy = [element.getAttribute("aria-labelledby"), element.getAttribute("aria-describedby")]
      .filter(Boolean).join(" ").split(/\s+/).filter(Boolean);
    for (const id of describedBy) {
      const node = document.getElementById(id);
      if (node) labels.push(node.innerText || node.textContent || "");
    }
    labels.push(
      element.getAttribute("aria-label") || "",
      element.getAttribute("placeholder") || "",
      element.name || "",
      element.id || "",
      humanizeIdentifier(element.getAttribute("data-automation-id")),
      humanizeIdentifier(element.getAttribute("data-testid"))
    );
    return labels.map((value) => String(value).trim()).filter(Boolean);
  };

  const kindOf = (element) => {
    if (element instanceof HTMLSelectElement) return "select";
    if (element instanceof HTMLTextAreaElement) return "textarea";
    const type = (element.type || "text").toLowerCase();
    if (type === "month") return "month";
    if (type === "email") return "email";
    if (type === "tel") return "tel";
    if (type === "url") return "url";
    return "text";
  };

  const setTextValue = (element, value) => {
    const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
    if (setter) setter.call(element, value);
    else element.value = value;
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const visible = (element) => Boolean(element.getClientRects().length) && !element.disabled && !element.readOnly;
  const filled = [];
  const skipped = [];
  const inspected = [];
  const observed = [];
  const radioGroups = new Set();

  for (const element of Array.from(document.querySelectorAll("input, textarea, select"))) {
    if (!visible(element)) continue;
    const historyGroup = element.closest('[role="group"][aria-labelledby]');
    if (/^Work-Experience-\d+-panel$/.test(historyGroup?.getAttribute("aria-labelledby") || "")) continue;
    const type = (element.type || "text").toLowerCase();

    // Never touch checkboxes (including privacy consent), file inputs, passwords,
    // buttons, or any other control that is not an ordinary answer field.
    if (type === "checkbox" || type === "file" || type === "password" || type === "submit" || type === "button" || type === "hidden") continue;

    if (type === "radio") {
      if (!element.name || radioGroups.has(element.name)) continue;
      radioGroups.add(element.name);
      const options = Array.from(document.querySelectorAll('input[type="radio"]')).filter((item) => item.name === element.name);
      let question = "";
      let ancestor = element.parentElement;
      for (let depth = 0; ancestor && depth < 9; depth += 1, ancestor = ancestor.parentElement) {
        const sameGroup = Array.from(ancestor.querySelectorAll('input[type="radio"]')).filter((item) => item.name === element.name);
        if (sameGroup.length >= 2) {
          const candidate = ancestor.innerText || ancestor.textContent || "";
          if (candidate.length > question.length) question = candidate;
        }
      }
      question = [question, ...labelsFor(element)].join(" ");
      const answer = radioAnswer(question);
      observed.push({ key: answer?.key ?? "", label: question.slice(0, 120), tag: "input", type: "radio" });
      if (!answer || options.some((option) => option.checked)) continue;
      const target = options.find((option) => {
        const optionLabel = labelsFor(option).join(" ");
        return optionValue(option, optionLabel) === answer.value;
      });
      if (target && !target.checked) {
        inspected.push({ key: answer.key, label: question.slice(0, 120), tag: "input", type: "radio" });
        if (!dryRun) {
          target.checked = true;
          target.dispatchEvent(new Event("input", { bubbles: true }));
          target.dispatchEvent(new Event("change", { bubbles: true }));
          filled.push(answer.key);
        }
      }
      continue;
    }

    const labels = labelsFor(element);
    const matchedLabel = labels
      .map((label) => ({ label, answer: textAnswer(label, kindOf(element)) }))
      .find((match) => match.answer);
    observed.push({
      key: matchedLabel?.answer.key ?? "",
      label: (matchedLabel?.label ?? labels[0] ?? element.getAttribute("data-automation-id") ?? "(unlabeled field)").slice(0, 120),
      tag: element.tagName.toLowerCase(),
      type: kindOf(element),
      automationId: element.getAttribute("data-automation-id") || ""
    });
    if (!matchedLabel) continue;
    const { answer, label } = matchedLabel;
    if (String(element.value ?? "").trim()) continue;

    const detail = {
      key: answer.key,
      label: label.slice(0, 120),
      tag: element.tagName.toLowerCase(),
      type: kindOf(element),
      automationId: element.getAttribute("data-automation-id") || ""
    };
    inspected.push(detail);
    if (dryRun) continue;

    if (element instanceof HTMLSelectElement) {
      const optionValue = selectOption(answer.value, Array.from(element.options).filter((option) => !option.disabled));
      if (optionValue === null) continue;
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set;
      if (setter) setter.call(element, optionValue);
      else element.value = optionValue;
      element.dispatchEvent(new Event("input", { bubbles: true }));
      element.dispatchEvent(new Event("change", { bubbles: true }));
      filled.push(answer.key);
      continue;
    }
    setTextValue(element, answer.value);
    filled.push(answer.key);
  }

  let applicationQuestionError = "";
  let applicationQuestionsUpdated = 0;
  const configuredQuestionKeys = Object.entries(profile.applicationAnswers ?? {})
    .filter(([, value]) => typeof value === "string" && value.trim())
    .map(([key]) => key);
  const matchedQuestionKeys = new Set();
  const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
  const visibleListboxOptions = () => {
    const listboxes = Array.from(document.querySelectorAll('[role="listbox"]'))
      .filter((listbox) => visible(listbox));
    const listbox = listboxes.at(-1);
    return Array.from(listbox?.querySelectorAll('[role="option"]') ?? []).filter(visible);
  };

  for (const questionRule of applicationQuestionRules) {
    const configuredValue = profile.applicationAnswers?.[questionRule.key];
    if (typeof configuredValue !== "string" || !configuredValue.trim()) continue;
    const questionField = Array.from(document.querySelectorAll('[data-automation-id^="formField-"]'))
      .find((field) => {
        const button = field.querySelector('button[aria-haspopup="listbox"]');
        if (!button || !visible(button)) return false;
        const questionText = field.innerText || field.textContent || "";
        return applicationQuestionAnswer(questionText)?.key === questionRule.key;
      });
    if (!questionField) continue;
    const button = questionField.querySelector('button[aria-haspopup="listbox"]');
    const questionText = questionField.innerText || questionField.textContent || "";
    const answer = applicationQuestionAnswer(questionText);
    if (!answer || answer.key !== questionRule.key) continue;
    matchedQuestionKeys.add(answer.key);
    const detail = {
      key: answer.key,
      label: questionText.replace(/\s+/g, " ").trim().slice(0, 120),
      tag: "button",
      type: "workday-listbox"
    };
    observed.push(detail);
    inspected.push(detail);
    if (dryRun || normalizeInPage(button.innerText || button.textContent) === normalizeInPage(answer.value)) continue;

    button.click();
    let options = [];
    for (let attempt = 0; attempt < 30; attempt += 1) {
      await wait(100);
      options = visibleListboxOptions();
      if (options.some((option) => normalizeInPage(option.innerText || option.textContent) === normalizeInPage(answer.value))) break;
    }
    const matches = options.filter((option) =>
      normalizeInPage(option.innerText || option.textContent) === normalizeInPage(answer.value));
    if (matches.length !== 1) {
      applicationQuestionError = `Could not uniquely find the configured option for ${answer.key}; stopped processing further question dropdowns.`;
      break;
    }
    matches[0].click();
    let selected = false;
    for (let attempt = 0; attempt < 20; attempt += 1) {
      await wait(100);
      const currentButton = questionField.querySelector('button[aria-haspopup="listbox"]');
      if (currentButton && normalizeInPage(currentButton.innerText || currentButton.textContent) === normalizeInPage(answer.value)) {
        selected = true;
        break;
      }
    }
    if (!selected) {
      applicationQuestionError = `Workday did not confirm the selection for ${answer.key}; stopped processing further question dropdowns.`;
      break;
    }
    applicationQuestionsUpdated += 1;
    filled.push(answer.key);
  }
  const unmatchedQuestionKeys = configuredQuestionKeys.filter((key) => !matchedQuestionKeys.has(key));
  if (unmatchedQuestionKeys.length && !applicationQuestionError) {
    applicationQuestionError = `No matching Workday dropdown was found for: ${unmatchedQuestionKeys.join(", ")}. Use Inspect fields to review the current page.`;
  }

  let workHistoryError = "";
  let workHistoryUpdated = 0;
  if (profile.fillWorkHistory) {
    const records = Array.isArray(profile.workHistory) ? profile.workHistory : [];
    const rows = Array.from(document.querySelectorAll('[role="group"][aria-labelledby]'))
      .filter((row) => /^Work-Experience-\d+-panel$/.test(row.getAttribute("aria-labelledby") || ""));

    if (!rows.length) {
      workHistoryError = "No Workday work-history rows were found.";
    } else if (rows.length !== records.length) {
      workHistoryError = `Found ${rows.length} Workday rows but the profile has ${records.length}; no work-history fields were changed.`;
    } else {
      const plans = rows.map((row, index) => {
        const record = records[index];
        const title = row.querySelector('[data-automation-id="formField-jobTitle"] input');
        const company = row.querySelector('[data-automation-id="formField-companyName"] input');
        const description = row.querySelector('[data-automation-id="formField-roleDescription"] textarea');
        const startMonth = row.querySelector('[data-automation-id="formField-startDate"] [data-automation-id="dateSectionMonth-input"]');
        const startYear = row.querySelector('[data-automation-id="formField-startDate"] [data-automation-id="dateSectionYear-input"]');
        const endMonth = row.querySelector('[data-automation-id="formField-endDate"] [data-automation-id="dateSectionMonth-input"]');
        const endYear = row.querySelector('[data-automation-id="formField-endDate"] [data-automation-id="dateSectionYear-input"]');
        const start = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(record?.startDate ?? "");
        const end = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(record?.endDate ?? "");
        const controls = [title, company, description, startMonth, startYear, endMonth, endYear];
        if (!record || !record.company || !record.jobTitle || !record.description || !start || !end || controls.some((control) => !control)) {
          workHistoryError = `Work Experience ${index + 1} is missing a profile value or recognized Workday field; no work-history fields were changed.`;
          return null;
        }
        const existingCompany = normalizeInPage(company.value);
        if (existingCompany && existingCompany !== normalizeInPage(record.company)) {
          workHistoryError = `Work Experience ${index + 1} company does not match the resume order; no work-history fields were changed.`;
          return null;
        }
        return {
          index,
          record,
          fields: [
            [title, record.jobTitle, "jobTitle"],
            [company, record.company, "company"],
            [description, record.description, "roleDescription"],
            [startMonth, String(Number(start[2])), "startMonth"],
            [startYear, start[1], "startYear"],
            [endMonth, String(Number(end[2])), "endMonth"],
            [endYear, end[1], "endYear"]
          ]
        };
      });

      if (!workHistoryError && plans.every(Boolean)) {
        for (const plan of plans) {
          for (const [control, value, fieldName] of plan.fields) {
            const key = `workHistory${plan.index + 1}.${fieldName}`;
            const detail = {
              key,
              label: `Work Experience ${plan.index + 1} ${fieldName}`,
              tag: control.tagName.toLowerCase(),
              type: control.getAttribute("role") || kindOf(control),
              automationId: control.getAttribute("data-automation-id") || ""
            };
            observed.push(detail);
            inspected.push(detail);
            if (!dryRun && String(control.value ?? "") !== value) {
              setTextValue(control, value);
              filled.push(key);
              workHistoryUpdated += 1;
            }
          }
        }
      }
    }
  }

  return { filled, skipped, inspected, observed, dryRun, workHistoryError, workHistoryUpdated, applicationQuestionError, applicationQuestionsUpdated, message: dryRun
    ? `Found ${inspected.length} empty supported field(s). No data was changed.`
    : `Filled ${filled.length} known field(s). Review every value; nothing was submitted.` };
}
