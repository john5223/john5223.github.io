export const PROFILE_DEFAULTS = {
  firstName: "John",
  lastName: "Curran",
  email: "curran736@gmail.com",
  phone: "",
  city: "San Antonio",
  state: "TX",
  country: "USA",
  linkedin: "https://www.linkedin.com/in/john-curran-77957b39",
  github: "https://github.com/john5223",
  website: "https://john5223.github.io",
  salaryExpectation: "",
  workAuthorized: "",
  requiresSponsorship: "",
  fillWorkHistory: true,
  workHistoryRepairDefaultUpdated: true,
  applicationAnswersSeeded: false,
  workHistory: [
    {
      company: "LEXSO",
      jobTitle: "Platform Software Engineer",
      startDate: "2026-04",
      endDate: "2026-11",
      description: "Implemented cross-service Keycloak/JWT authentication and Administrator/Operator authorization, including JWKS caching, replay protection, audit logging, trusted account linking, and admin-only provisioning. Built a user-data service for per-user instance and site associations, integrated Gateway profile operations, and added production deployment workflows. Delivered React admin workflows and Gateway/Registry API integrations for validated device and settings imports/exports, including metadata-rich instance ZIP exports. Expanded Registry with device-class discovery, capability filtering, and validation; implemented ONVIF PTZ status ingestion with dedicated collector and worker support. Expanded Python service tests and GitHub Actions CI to build Docker images, run authentication/API tests, and publish coverage summaries and artifacts."
    },
    {
      company: "Red Knight",
      jobTitle: "Senior Systems / Software Engineer",
      startDate: "2023-08",
      endDate: "2025-12",
      description: "Helped build a next-generation IDS platform for offline deployments; deployed RKE2 clusters and services with Helm, Flux, and Argo CD, and built GitLab/GitHub pipelines and Zarf packages for disconnected environments. Supported DCO Core on BigBang; packaged Zeek, Suricata, Arkime, and Elasticsearch for disconnected environments. Automated bare-metal provisioning with Canonical MAAS, PXE, and Packer images; integrated Dell OS10 switch configuration into Django/Celery deployment tools. Deployed Airflow and contributed workflows for machine-learning applications detecting network-traffic anomalies. Troubleshot infrastructure and application issues across hardware, Helm charts, and Python/Go services, including a spanning-tree setup failure."
    },
    {
      company: "JumpCloud",
      jobTitle: "Senior Software / Data Engineer",
      startDate: "2022-01",
      endDate: "2023-07",
      description: "Migrated monolithic EC2 deployments to microservices on Nomad and Kubernetes and managed GitHub CI/CD pipelines. Managed System Insights APIs and osquery event pipelines into PostgreSQL, Kafka, and Snowflake. Diagnosed Python/Go production issues using Datadog and deployment logs; participated in on-call response for service incidents."
    },
    {
      company: "BrainGu",
      jobTitle: "DevSecOps Platform Engineer",
      startDate: "2020-12",
      endDate: "2021-12",
      description: "Supported the Air Force LevelUp program by deploying RKE2 Kubernetes platforms aligned with the DoD DevSecOps Reference Architecture using BigBang, Flux, and Argo CD. Managed AWS infrastructure with Terraform and GitOps, integrated CSI drivers, and partnered with application teams to deploy across staging, test, and production clusters."
    },
    {
      company: "ManTech",
      jobTitle: "Senior DevOps Architect",
      startDate: "2018-10",
      endDate: "2020-12",
      description: "Supported the Air Force Research Laboratory CVAH program in a lab of more than 50 servers; built 10 deployable interceptor kits with 7–10 servers each for load testing and deployed Zeek, Suricata, and Arkime in Kubernetes/CRI-O. Automated Redfish hardware discovery, PXE boot, and power control in CI; configured Cisco/Dell switches, out-of-band and Ixia packet-broker routing, pfSense, and per-kit DNS. Configured OpenVPN/IPsec access for remote sensors; maintained Jenkins and Ansible build automation and tested IDS detection with Verodin/BreakingPoint. Built a 10 Gb/s traffic-generation solution and measured 6 Gb/s packet-capture throughput with tcpdump; generated up to 10 Gb/s with DPDK Pktgen, MoonGen, and BreakingPoint. Reference: Mind the Gap – A Comparison of Software Packet Generators."
    },
    {
      company: "Planet Labs",
      jobTitle: "Senior Software Engineer",
      startDate: "2017-06",
      endDate: "2018-10",
      description: "Deployed an OpenID Connect service for Salesforce SSO and migrated Ansible deployments to Docker on Kubernetes. Migrated PostgreSQL databases and services from AWS to GCP and supported private Azure deployments. Used Kibana traffic reports to debug the public API; improved reliability by optimizing large GeoJSON searches and fixing queries across the antimeridian."
    },
    {
      company: "Showroom Logic",
      jobTitle: "Senior Software Engineer",
      startDate: "2013-10",
      endDate: "2017-05",
      description: "Built distributed ETL and scheduled tasks to aggregate Google Ads, Google Analytics, and other data into executive reports; integrated workflows with Amazon SWF. Led production Flask/Django backend development using SQLAlchemy with MySQL and PostgreSQL, building services and SQL reporting interfaces with Morris.js and D3.js visualizations. Developed a distributed hosting platform for thousands of dealer websites, improving conversion through stronger quality scores; added Varnish caching, A/B testing, and SOAP/REST payment integrations. Built a campaign management platform that shifted ad spend toward top-performing campaigns using a proprietary ranking algorithm."
    },
    {
      company: "Rackspace",
      jobTitle: "DevOps Engineer II / Quality Engineering",
      startDate: "2012-08",
      endDate: "2013-10",
      description: "Helped establish the Private Cloud Quality Engineering team and built a Razor provisioning API to PXE boot bare-metal CentOS, Fedora, and Ubuntu systems. Worked with OpenStack Neutron networking and IPAM, including network/subnet configuration and IP address allocation. Automated Chef/OpenStack tests through APIs, Jenkins, and Git hooks, covering database/LDAP authentication and Cinder backends including LVM and EMC. Built a Python application to visualize lab infrastructure and interact with OpenStack deployments."
    }
  ],
  backendExperience: true,
  cloudExperience: true,
  personalSummary: "Senior platform and software engineer with 14+ years of experience building production Python backend services, Kubernetes platforms, cloud infrastructure, and CI/CD automation. Hands-on with Python and Go across AWS, GCP, and Azure, with distributed systems, APIs, and production troubleshooting experience.",
  tradingExperience: "I built an independent market-analysis and trading-reporting application end to end. It collects market data, scores historical candlestick-pattern outcomes, and provides symbol- and industry-level analysis through a Flask API, PostgreSQL, and Celery/Redis workers. It includes charts, news and analyst ratings, candidate review, and generated order text for MetaTrader and thinkorswim. Professionally, I have also built distributed data pipelines and backend services. I have not worked directly for an exchange or sports-betting company."
};

export const APPLICATION_QUESTION_FIELDS = [
  { key: "genderDisclosure", label: "Gender self-identification", options: ["Female", "Male", "Undisclosed"] },
  {
    key: "raceEthnicityDisclosure",
    label: "Race / ethnicity self-identification",
    options: [
      "American Indian or Alaska Native (Not Hispanic or Latino) (United States of America)",
      "Asian (Not Hispanic or Latino) (United States of America)",
      "Black or African American (Not Hispanic or Latino) (United States of America)",
      "Hispanic or Latino (United States of America)",
      "I choose not to disclose (United States of America)",
      "Native Hawaiian or Other Pacific Islander (Not Hispanic or Latino) (United States of America)",
      "Two or More Races (Not Hispanic or Latino) (United States of America)",
      "White (Not Hispanic or Latino) (United States of America)"
    ]
  },
  {
    key: "protectedVeteranDisclosure",
    label: "Protected veteran self-identification",
    options: [
      "I IDENTIFY AS ONE OR MORE OF THE CLASSIFICATIONS OF PROTECTED VETERAN INCLUDING AS A DISABLED VETERAN.",
      "I IDENTIFY AS ONE OR MORE OF THE CLASSIFICATIONS OF PROTECTED VETERANS, BUT DO NOT IDENTIFY AS A DISABLED VETERAN.",
      "I IDENTIFY AS A VETERAN, JUST NOT A PROTECTED VETERAN",
      "I AM NOT A VETERAN",
      "I DO NOT WISH TO SELF-IDENTIFY"
    ]
  },
  {
    key: "postGovernmentEmployment",
    label: "Post-government employment status",
    options: [
      "I have never been employed by the U.S. government or the U.S. Armed Forces.",
      "I am a current or retired reservist who has never been active duty military or an employee of the U.S. government.",
      "I am currently employed by the U.S. government or serving in the U.S. Armed Forces",
      "I am a former U.S. Armed Forces service member and/or U.S. government employee that left service in the last 12 months.",
      "I am a former U.S. Armed Forces service member and/or U.S. government employee that left service more than 12 months ago."
    ]
  },
  { key: "dodOfficialPast24Months", label: "DoD official or employee in past 24 months", options: ["No", "Yes, I have served in the last 24 months as an official or employee of the DoD."] },
  {
    key: "usWorkEligibility",
    label: "U.S. work eligibility and sponsorship",
    options: [
      "Yes, I am eligible for employment in the US (includes US Citizenship & Permanent Residency).",
      "Yes, I am legally eligible to work in the US but I require Leidos to sponsor or support a work visa now OR in the future.",
      "No, I am not eligible for US employment."
    ]
  },
  { key: "highestEducation", label: "Highest education", options: ["No Degree/Diploma Awarded", "High School Diploma", "General Education Development Diploma (GED)", "Technical Diploma/Certificate Program", "Associate's Degree", "Bachelor's Degree", "Master's Degree", "Doctorate"] },
  { key: "degreeEarnedPast24Months", label: "Degree earned in past 24 months", options: ["Yes", "No"] },
  { key: "degreeInProgress", label: "Currently pursuing a Bachelor's/Master's", options: ["Yes", "No"] },
  { key: "activeClearance", label: "Active U.S. Government clearance", options: ["No, I do not hold an active U.S. Government Security Clearance.", "Yes, I currently have an active U.S. Government Security Clearance."] },
  { key: "nonUsGovernmentOfficial", label: "Non-U.S. government official", options: ["No", "Yes"] },
  { key: "relationshipToNonUsOfficial", label: "Relationship to non-U.S. government official", options: ["No", "Yes"] },
  { key: "willingToRelocate", label: "Willing to relocate", options: ["Yes", "No"] },
  { key: "emailContactConsent", label: "Email contact consent", options: ["Yes I consent", "No I do not consent"] },
  { key: "smsContactConsent", label: "SMS contact consent", options: ["Yes I consent", "No I do not consent"] },
  { key: "militarySpouse", label: "Current/former military spouse", options: ["Yes", "No"] }
];

PROFILE_DEFAULTS.applicationAnswers = Object.fromEntries(APPLICATION_QUESTION_FIELDS.map(({ key }) => [key, ""]));

export const PROFILE_FIELDS = [
  ["firstName", "First name"],
  ["lastName", "Last name"],
  ["email", "Email"],
  ["phone", "Phone (optional)"],
  ["city", "City"],
  ["state", "State"],
  ["country", "Country"],
  ["linkedin", "LinkedIn URL"],
  ["github", "GitHub URL"],
  ["website", "Portfolio / website URL"],
  ["salaryExpectation", "Base salary expectation (leave blank if undecided)"],
  ["workAuthorized", "Legally authorized to work (choose only if confirmed)"],
  ["requiresSponsorship", "Requires sponsorship (choose only if confirmed)"],
  ["personalSummary", "General professional summary"],
  ["tradingExperience", "Trading / fintech experience answer"]
];
