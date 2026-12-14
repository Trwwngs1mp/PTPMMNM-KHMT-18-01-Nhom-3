---
name: data-analysis
description: >-
  Explore, transform, summarize, or report on data used by an open-source
  project. Use for data analysis and metrics work, not ordinary database CRUD
  or application persistence changes.
---

# Data analysis workflow

Ground analysis in the project's actual data, metric definitions, and intended
decision. Keep the work reproducible and distinguish measured results from
assumptions or interpretation.

## Workflow

1. Establish the question, audience, population, time window, units, and
   decision the analysis should support. Use the project's definitions for
   metrics; do not silently substitute a similar measure.
2. Locate the authoritative data source and its schema, provenance, refresh
   cadence, and known limitations. Check permissions and privacy constraints
   before exposing, copying, or exporting records.
3. Inspect data quality before drawing conclusions: missingness, duplicates,
   invalid values, changing categories, sampling, and selection effects. Make
   transformations explicit and keep raw data unchanged.
4. Choose methods that answer the question. State assumptions and uncertainty;
   distinguish correlation from causation and avoid claims the data cannot
   support. Compare against a relevant baseline when one exists.
5. Make the result reproducible using the project's existing scripts,
   notebooks, and dependency environment. Record input sources, transformation
   steps, and the exact metric definitions.
6. Present findings with clear units, time ranges, and limitations. Use a chart
   only when it makes the comparison or trend easier to understand.

For source queries or persistence changes, read
[database](../database/SKILL.md). For data-pipeline tests, read
[open-source-testing](../open-source-testing/SKILL.md). Do not use this skill to
claim statistical or causal certainty beyond the evidence available.
