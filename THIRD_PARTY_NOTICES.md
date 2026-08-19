# Third-party notices

## CPU Info

VoltMatrix’s Android PowerProfile capacity fallback and common thermal-node probing were
informed by the open-source CPU Info project:

- Project: https://github.com/kamgurgul/cpu-info
- Copyright: KG Soft
- License: Apache License 2.0

VoltMatrix’s implementation is independently adapted for this project, adds explicit source
labels and validation bounds, and combines the design value with locally learned charge-counter
samples. CPU Info itself reports Android’s battery health status; VoltMatrix separately labels
that status and its calculated capacity-health estimate.
