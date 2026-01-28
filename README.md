# persona

Job title classifier that categorizes contacts into personas and domains based on seniority, keywords, and technology signals.

## Purpose

Pure function worker that analyzes job titles and classifies them into personas, domains, seniority levels, and technology tags using a sophisticated scoring algorithm.

## Features

- **9 Domain Classifications**:
  - AI/ML
  - Data Engineering
  - Data Architecture
  - Security
  - Observability
  - CIO/IT
  - Risk
  - Finance Tech
  - Technical Leadership
- **11 Seniority Levels**: exec, svp, vp, head, director, manager, principal, lead, architect, engineer, analyst
- **40+ Technology Tags**: Snowflake, Kafka, Datadog, AWS, Kubernetes, etc.
- **Scoring Algorithm**: Keyword matching + tech stack detection + negative filters
- **Leadership vs Practitioner Bias**: Adjusts scores based on role level
- **Media Filtering**: Excludes reporters, journalists, editors
- **Tie-Breaking**: Intelligent resolution for security vs observability conflicts

## Quick Start

```bash
curl -X POST https://persona.YOUR-SUBDOMAIN.workers.dev/ \
  -H "Content-Type: application/json" \
  -d '{
    "jobTitle": "VP of Data Engineering"
  }'
```

### Response

```json
{
  "persona": "Lead Data Engineer Persona",
  "domain": "Data Engineering",
  "seniority": "vp",
  "subordinate": false,
  "domain_tags": ["Kafka", "Spark", "Airflow", "Snowflake"]
}
```

## Endpoints

### `POST /`
Classifies a job title into persona, domain, seniority, and tags.

**Request Body**: JSON object with:
- `jobTitle` or `text` - Job title to classify

**Response**: JSON with classification results

## Classification Output

### Response Fields

- `persona` - Mapped persona name (e.g., "CISO Persona", "Lead Data Engineer Persona")
- `domain` - Domain category (e.g., "Security", "Data Engineering")
- `seniority` - Seniority level (e.g., "exec", "vp", "director")
- `subordinate` - Boolean indicating if role is subordinate (true for principal/lead/manager/architect/engineer/analyst)
- `domain_tags` - Array of technology tags detected (max 12)

### Persona Mappings

| Domain | Persona |
|--------|---------|
| AI/ML | Head of AI Persona |
| Data Engineering | Lead Data Engineer Persona |
| Data Architecture | Enterprise Architect Persona |
| Security | CISO Persona |
| Observability | Director of Observability Persona |
| CIO/IT | CIO Persona |
| Risk | Chief Risk Officer Persona |
| Finance Tech | CFO Persona |
| Technical Leadership | Technical Leadership Persona |

## Domain Scoring Algorithm

Each domain is scored based on:

1. **Keywords** (weight: 3): Domain-specific terms (e.g., "data engineering", "machine learning")
2. **Tech Stack** (weight: 2): Technology mentions (e.g., "Kafka", "Snowflake")
3. **Negative Filters** (weight: -3): Exclusionary terms (e.g., "security" negates data engineering)
4. **Leadership Bias** (weight: 2): Bonus for leadership domains when seniority is exec/svp/vp/head/director
5. **Practitioner Bias** (weight: 2): Bonus for practitioner domains when seniority is principal/lead/architect/engineer/analyst

### Scoring Threshold

A domain must score at least 3 points to be assigned. Otherwise, the result is "Other" / "Unknown".

## Seniority Levels (Priority Order)

1. **exec**: C-level titles (CTO, CIO, CISO, CDO, etc.)
2. **svp**: Senior Vice President, EVP
3. **vp**: Vice President
4. **head**: Head, Global Head, Group Head
5. **director**: Director, Senior Director, Managing Director
6. **manager**: Manager
7. **principal**: Principal, Staff
8. **lead**: Lead, Team Lead
9. **architect**: Architect
10. **engineer**: Engineer, SRE, Developer, DevOps
11. **analyst**: Analyst, Researcher, Scientist

## Technology Tags

The worker detects 40+ technologies including:

**Data/Analytics**: Snowflake, Kafka, Airflow, Spark, dbt, BigQuery, Redshift, Glue, Databricks

**Observability**: Datadog, New Relic, Dynatrace, Grafana, Prometheus, Splunk, Elastic

**Security**: Microsoft Sentinel, Palo Alto, CrowdStrike, Okta, Zscaler

**Cloud**: AWS, Azure, GCP, Oracle

**AI/ML**: TensorFlow, PyTorch, SageMaker, Vertex AI, MLflow, Kubeflow, Hugging Face

**Finance**: SAP, Workday, NetSuite, Coupa, Hyperion

**Risk**: Actimize, SAS Risk, Oracle GRC, MetricStream

**Other**: Kubernetes, VMware

## Text Normalization

Input job titles are normalized:
- Unicode NFKD normalization
- ASCII conversion
- Lowercase conversion
- Special character removal
- Whitespace normalization

## Acronym Expansion

The worker expands common acronyms:
- SVP → Senior Vice President, Vice President
- EVP → Executive Vice President, Vice President
- VP → Vice President
- CTO → Chief Technology Officer
- CIO → Chief Information Officer
- CISO → Chief Information Security Officer
- CDO → Chief Data Officer
- CDAO → Chief Data and Analytics Officer
- AI → Artificial Intelligence
- ML → Machine Learning

## Media Filtering

Titles containing these terms return "Other":
- reporter
- journalist
- editor
- news
- press

## Example Classifications

### Example 1: Data Engineering VP
```json
{
  "jobTitle": "VP of Data Engineering"
}
```
Result:
```json
{
  "persona": "Lead Data Engineer Persona",
  "domain": "Data Engineering",
  "seniority": "vp",
  "subordinate": false,
  "domain_tags": []
}
```

### Example 2: CISO with Tech Stack
```json
{
  "jobTitle": "Chief Information Security Officer - Palo Alto, Okta, CrowdStrike"
}
```
Result:
```json
{
  "persona": "CISO Persona",
  "domain": "Security",
  "seniority": "exec",
  "subordinate": false,
  "domain_tags": ["Palo Alto", "Okta", "CrowdStrike"]
}
```

### Example 3: Data Architect
```json
{
  "jobTitle": "Principal Data Architect - Snowflake, Kafka, Airflow"
}
```
Result:
```json
{
  "persona": "Enterprise Architect Persona",
  "domain": "Data Architecture",
  "seniority": "principal",
  "subordinate": true,
  "domain_tags": ["Snowflake", "Kafka", "Airflow"]
}
```

## Deployment

1. Navigate to worker directory:
```bash
cd persona
```

2. Deploy to Cloudflare Workers:
```bash
npx wrangler deploy
```

## Dashboard Link

Access your worker in the Cloudflare dashboard:
```
https://dash.cloudflare.com/?to=/:account/workers/services/view/persona
```

## External Services

None. This is a pure function worker with no external dependencies.

## Environment Variables

None required.

## GitHub Sync

This worker is NOT automatically synced with GitHub. To update the code in version control:

1. Make changes locally in `/Users/joe/work/cloudflare-workers/persona/`
2. Test the worker
3. Manually commit and push changes to GitHub
4. Deploy to Cloudflare using `npx wrangler deploy`

## Development

### Testing Locally

```bash
npx wrangler dev
```

Then trigger via:
```bash
curl -X POST http://localhost:8787/ \
  -H "Content-Type: application/json" \
  -d '{"jobTitle":"Director of Data Engineering"}'
```

### Viewing Logs

```bash
npx wrangler tail
```

## Use Cases

### HubSpot Contact Enrichment
Use with persona-enrichment-worker to classify and update HubSpot contacts.

### Lead Scoring
Classify leads by persona and domain for targeted outreach.

### ICP Filtering
Filter contacts by persona to identify ideal customer profiles.

### Tech Stack Detection
Extract technology tags for technographic segmentation.

## Notes

- Classification is deterministic (same input always produces same output)
- No external API calls or database queries
- Extremely fast (typically < 10ms)
- No rate limits or quotas
- Works offline

## Algorithm Tuning

To adjust classification behavior, modify these constants in the code:

- `W.kw` (3): Keyword match weight
- `W.tech` (2): Tech stack match weight
- `W.neg` (-3): Negative filter weight
- `W.leadBias` (2): Leadership role bonus
- `W.pracBias` (2): Practitioner role bonus
- `THRESH_DOMAIN` (3): Minimum score for domain assignment

## TODO

- [ ] Add more technology tags
- [ ] Expand seniority level detection
- [ ] Add industry-specific domains
- [ ] Implement machine learning model for classification
- [ ] Add support for batch classification
