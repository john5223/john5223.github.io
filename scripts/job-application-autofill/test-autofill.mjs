import test from "node:test";
import assert from "node:assert/strict";
import { attachResumeToPage, isAffirmativeOption, resolveApplicationQuestion, resolveRadioAnswer, resolveSelectOption, resolveTextAnswer } from "./autofill.mjs";
import { APPLICATION_QUESTION_FIELDS, PROFILE_DEFAULTS } from "./profile.mjs";

const profile = {
  ...PROFILE_DEFAULTS,
  fullName: `${PROFILE_DEFAULTS.firstName} ${PROFILE_DEFAULTS.lastName}`,
  location: `${PROFILE_DEFAULTS.city}, ${PROFILE_DEFAULTS.state}, ${PROFILE_DEFAULTS.country}`
};

test("maps verified contact fields and profile links", () => {
  assert.deepEqual(resolveTextAnswer("First Name*", "text", profile), { key: "firstName", value: "John" });
  assert.deepEqual(resolveTextAnswer("Email Address*", "email", profile), { key: "email", value: "curran736@gmail.com" });
  assert.deepEqual(resolveTextAnswer("Phone number", "tel", { ...profile, phone: "+1 555 010 1234" }), {
    key: "phone",
    value: "+1 555 010 1234"
  });
  assert.deepEqual(resolveTextAnswer("Current city & state", "text", profile), {
    key: "location",
    value: "San Antonio, TX, USA"
  });
  assert.deepEqual(resolveTextAnswer("GitHub profile", "url", profile), {
    key: "github",
    value: "https://github.com/john5223"
  });
});

test("resume attachment selects only the labeled resume field and leaves other uploads alone", () => {
  const makeInput = ({ id = "", label = "", context = "Upload File", files = [] } = {}) => {
    const parent = { innerText: context, textContent: context, parentElement: null };
    return {
      id,
      name: "",
      disabled: false,
      labels: label ? [{ innerText: label, textContent: label }] : [],
      parentElement: parent,
      files,
      getAttribute(name) { return name === "aria-label" ? "" : null; },
      dispatchEvent() { return true; }
    };
  };
  const parserField = makeInput({ context: "Autofill from resume Upload file" });
  const resumeField = makeInput({ id: "_systemfield_resume", label: "Resume*" });
  const coverLetterField = makeInput({ id: "cover_letter", label: "Cover Letter" });
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const originalDataTransfer = globalThis.DataTransfer;
  const originalFile = globalThis.File;
  globalThis.document = { querySelectorAll: () => [parserField, resumeField, coverLetterField] };
  globalThis.DataTransfer = class {
    constructor() {
      this.files = [];
      this.items = { add: (file) => this.files.push(file) };
    }
  };
  globalThis.File = class {
    constructor(parts, name, options) {
      this.name = name;
      this.type = options.type;
      this.parts = parts;
    }
  };

  try {
    const attachment = { name: "resume.pdf", type: "application/pdf", base64: Buffer.from("resume bytes").toString("base64") };
    assert.deepEqual(attachResumeToPage(attachment, true), { status: "ready", count: 1 });
    assert.deepEqual(attachResumeToPage(attachment), { status: "attached", count: 1, name: "resume.pdf" });
    assert.equal(parserField.files.length, 0);
    assert.equal(coverLetterField.files.length, 0);
    assert.equal(resumeField.files[0].name, "resume.pdf");
  } finally {
    if (originalDocument) Object.defineProperty(globalThis, "document", originalDocument);
    else delete globalThis.document;
    if (originalDataTransfer) globalThis.DataTransfer = originalDataTransfer;
    else delete globalThis.DataTransfer;
    if (originalFile) globalThis.File = originalFile;
    else delete globalThis.File;
  }
});

test("resume attachment does not replace a file already selected on the page", () => {
  const existing = { name: "existing.pdf" };
  const input = {
    id: "resume",
    name: "",
    disabled: false,
    labels: [{ innerText: "Resume", textContent: "Resume" }],
    parentElement: { innerText: "Resume Upload File", textContent: "Resume Upload File", parentElement: null },
    files: [existing],
    getAttribute() { return null; }
  };
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  globalThis.document = { querySelectorAll: () => [input] };
  try {
    assert.deepEqual(attachResumeToPage({ name: "new.pdf", base64: "" }), { status: "already-attached", count: 1 });
    assert.equal(input.files[0], existing);
  } finally {
    if (originalDocument) Object.defineProperty(globalThis, "document", originalDocument);
    else delete globalThis.document;
  }
});

test("does not fill undecided salary or unconfirmed legal answers", () => {
  assert.equal(resolveTextAnswer("What are your base salary expectations?", "text", profile), null);
  assert.equal(resolveRadioAnswer("Are you legally authorized to work in the U.S.?", profile), null);
  assert.equal(resolveRadioAnswer("Will you require employer sponsorship?", profile), null);
});

test("answers documented experience questions but ignores unknown questions", () => {
  assert.deepEqual(resolveRadioAnswer("Do you have at least 3 years of hands-on backend experience?", profile), {
    key: "backendExperience",
    value: true
  });
  assert.equal(resolveRadioAnswer("Are you willing to relocate?", profile), null);
  assert.equal(resolveTextAnswer("What is your favorite programming language?", "textarea", profile), null);
});

test("distinguishes yes and no radio options", () => {
  assert.equal(isAffirmativeOption("true"), true);
  assert.equal(isAffirmativeOption("false"), false);
  assert.equal(isAffirmativeOption("", "Yes"), true);
  assert.equal(isAffirmativeOption("", "No"), false);
  assert.equal(isAffirmativeOption("other", "Maybe"), null);
});

test("matches Workday native select options only when the choice is unambiguous", () => {
  assert.equal(resolveSelectOption("TX", [{ value: "Texas", textContent: "Texas" }]), "Texas");
  assert.equal(resolveSelectOption("USA", [{ value: "US", textContent: "United States" }]), "US");
  assert.equal(resolveSelectOption("TX", [
    { value: "TX", textContent: "Texas" },
    { value: "Texas", textContent: "Texas" }
  ]), null);
  assert.equal(resolveSelectOption("USA", [{ value: "CA", textContent: "Canada" }]), null);
});

test("Workday history repair is enabled by default and uses the corrected eight-row resume order", () => {
  const expectedCompanies = ["LEXSO", "Red Knight", "JumpCloud", "BrainGu", "ManTech", "Planet Labs", "Showroom Logic", "Rackspace"];
  assert.equal(PROFILE_DEFAULTS.fillWorkHistory, true);
  assert.deepEqual(PROFILE_DEFAULTS.workHistory.map((entry) => entry.company), expectedCompanies);
  assert.deepEqual(PROFILE_DEFAULTS.workHistory.map((entry) => [entry.startDate, entry.endDate]), [
    ["2026-04", "2026-11"],
    ["2023-08", "2025-12"],
    ["2022-01", "2023-07"],
    ["2020-12", "2021-12"],
    ["2018-10", "2020-12"],
    ["2017-06", "2018-10"],
    ["2013-10", "2017-05"],
    ["2012-08", "2013-10"]
  ]);
  assert.match(PROFILE_DEFAULTS.workHistory[0].description, /Keycloak\/JWT/);
  assert.match(PROFILE_DEFAULTS.workHistory[5].description, /Salesforce SSO/);
  assert.doesNotMatch(PROFILE_DEFAULTS.workHistory[7].description, /PERSONAL PROJECT|Candlestick/);
  assert.equal(resolveTextAnswer("Role Description", "textarea", profile), null);
});

test("Leidos custom dropdown answers require explicit local profile choices", () => {
  assert.equal(APPLICATION_QUESTION_FIELDS.length, 16);
  assert.equal(resolveApplicationQuestion(
    "3. Are you legally eligible for employment in the United States?",
    { applicationAnswers: {} }
  ), null);
  assert.deepEqual(resolveApplicationQuestion(
    "3. Are you legally eligible for employment in the United States?",
    { applicationAnswers: { usWorkEligibility: "Yes, I am eligible for employment in the US (includes US Citizenship & Permanent Residency)." } }
  ), {
    key: "usWorkEligibility",
    value: "Yes, I am eligible for employment in the US (includes US Citizenship & Permanent Residency)."
  });
  assert.deepEqual(resolveApplicationQuestion(
    "10. Do you consent to being contacted by email about this or other opportunities?",
    { applicationAnswers: { emailContactConsent: "Yes I consent" } }
  ), { key: "emailContactConsent", value: "Yes I consent" });
  assert.equal(resolveApplicationQuestion("Are you willing to relocate?", { applicationAnswers: { willingToRelocate: "Yes" } }), null);
});

test("matches each supported clearance and application question by its own prompt", () => {
  const prompts = [
    ["genderDisclosure", "Gender"],
    ["raceEthnicityDisclosure", "What is your race?"],
    ["protectedVeteranDisclosure", "If you believe you belong to any of the categories of protected veterans, please indicate by checking the appropriate box below."],
    ["postGovernmentEmployment", "Post-Government Employment Certification"],
    ["dodOfficialPast24Months", "Do you now, or did you at any time in the past 24 months, serve as an official or employee of the DoD?"],
    ["usWorkEligibility", "Are you legally eligible for employment in the United States?"],
    ["highestEducation", "What is the highest level of education you've received?"],
    ["degreeEarnedPast24Months", "Did you obtain this degree in the last 24 months?"],
    ["degreeInProgress", "Are you currently working towards a Bachelors or Master’s Degree?"],
    ["activeClearance", "Do you hold an active U.S. Government Security Clearance?"],
    ["nonUsGovernmentOfficial", "Are you currently or have you previously been a non-US government official?"],
    ["relationshipToNonUsOfficial", "Are you an immediate family member or in a close personal relationship with a non-US government official?"],
    ["willingToRelocate", "Are you willing to relocate if required by the position?"],
    ["emailContactConsent", "Do you consent to being contacted by email?"],
    ["smsContactConsent", "Do you consent to being contacted by text/SMS?"],
    ["militarySpouse", "Are you a current or former military spouse?"]
  ];
  const applicationAnswers = Object.fromEntries(APPLICATION_QUESTION_FIELDS.map(({ key, options }) => [key, options[0]]));
  for (const [key, prompt] of prompts) {
    assert.equal(resolveApplicationQuestion(prompt, { applicationAnswers })?.key, key, prompt);
  }
  assert.deepEqual(
    Object.fromEntries(["genderDisclosure", "raceEthnicityDisclosure", "protectedVeteranDisclosure"].map((key) => [key, PROFILE_DEFAULTS.applicationAnswers[key]])),
    { genderDisclosure: "", raceEthnicityDisclosure: "", protectedVeteranDisclosure: "" }
  );
});
