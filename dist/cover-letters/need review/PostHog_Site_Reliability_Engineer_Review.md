# PostHog — Site Reliability Engineer (US - Pacific/Mountain Time)

**Reviewed:** December 3, 2026
**Official role:** https://posthog.com/careers/site-reliability-engineer-(us-pacificmountain-time)
**Team:** [Cloud Foundations](https://posthog.com/teams/cloud-foundations)

## Role focus

This is an engineering-heavy SRE role, not just alert response. PostHog describes a stateful, high-ingestion platform across multi-region, multi-account AWS, with services on Kubernetes. The work includes EKS operations (Karpenter autoscaling, Cilium networking, Argo CD/GitOps), Terraform/Terragrunt, AWS organization/IAM/networking, operational tooling for deploys and backup/restore, incident response, and reducing recurring toil. Requirements explicitly call for Kubernetes experience at large scale (thousands of nodes), production AWS across multiple accounts, Terraform/Terragrunt, Linux, stateful systems, and end-to-end operational ownership.

The posting is remote U.S./Canada, but names an overlap band of GMT-8 to GMT-6 and labels the job Pacific/Mountain time. San Antonio is GMT-6 in standard time and GMT-5 during daylight time, so confirm expected overlap and location eligibility. The application form asks for location and whether sponsorship is needed; answer the latter only after confirming personal status. Its cover-letter prompt asks for a couple of sentences, so the attached draft is intentionally short.

## BrainGu, LevelUP, and Cloud One — keep the attribution precise

John confirms that at BrainGu he deployed the Platform One RKE2/Big Bang Kubernetes platform into Cloud One (AWS GovCloud) while supporting Air Force LevelUP. The documented work also includes aligning the platform with the DoD DevSecOps Reference Architecture, managing supporting AWS GovCloud infrastructure with Terraform/GitOps, integrating CSI drivers, and enabling application teams to deploy across staging, test, and production clusters.

An official [Air Education and Training Command article](https://www.aetc.af.mil/News/Article-Display/Article/2100791/air-force-pushes-tech-boundaries-at-new-software-development-facility/) describes LevelUP Code Works as an Air Force/industry software factory delivering rapidly deployable Air Force and DoD software capabilities. It situates LevelUP in the Air Force DevSecOps/Platform One ecosystem. The article's program-wide description (including its tools and vendors) is context about the program, not evidence that John personally owned or deployed every component.

[Air Force Cloud One](https://cloudone.af.mil/) is the government cloud environment John identifies as the AWS GovCloud environment used for the Platform One deployment. This direct project connection is user-confirmed. Keep the scope precise: it establishes deployment experience in Cloud One/AWS GovCloud, not ownership of Cloud One itself, AWS Organizations, cross-account IAM, or a PostHog-scale EKS fleet.

## Evidence mapped to PostHog's scale requirements

**Direct or close evidence to use**

- BrainGu: Platform One RKE2/Big Bang deployment into Cloud One (AWS GovCloud), Terraform/GitOps for supporting infrastructure, CSI storage integration, and delivery across staging/test/production. This is direct Kubernetes/cloud platform experience, but the résumé does not state cluster or AWS-account counts.
- Red Knight: deployed and troubleshot RKE2/services using Helm, Flux, and Argo CD; packaged services and automated bare-metal provisioning in disconnected deployments.
- JumpCloud: migrated EC2 workloads to Nomad/Kubernetes; supported PostgreSQL, Kafka, and Snowflake event pipelines; production issue diagnosis and on-call response.
- Showroom Logic: built a distributed hosting platform for thousands of dealer websites. This is a relevant scale example, but it does not prove a specific request rate or ownership of PostHog-scale AWS infrastructure.
- ManTech: supported a 50+ server lab; built 10 deployable load-test kits, each with 7–10 servers; measured packet-capture throughput of 6 Gb/s. This supports systems, networking, and performance troubleshooting—not EKS fleet ownership.

**Still not established—do not imply**

- Operating EKS across thousands of nodes, Karpenter, Cilium, Terragrunt, or PostHog's specific EKS modules.
- Owning Cloud One, a large multi-account AWS organization, cross-account IAM/networking, or AWS organization migrations. Cloud One deployment experience is not the same as owning the cloud service or its account governance.
- Database/queue/storage fleet operations at PostHog's stated scale; database backup/restore/rebalancing automation; or multi-region consistency design.
- Workload containment/agent isolation and direct ownership of PostHog's cloud-cost program.

The letter bridges the gap through verified Kubernetes/IaC/storage/production examples and names EKS and multi-account scale as gaps without overstating equivalence. If John can supply additional true details—cluster/node counts at BrainGu, AWS account topology, CSI backend and operational duties, incidents/on-call, or measurable service/data volumes—those could strengthen a later revision, but none should be invented.
