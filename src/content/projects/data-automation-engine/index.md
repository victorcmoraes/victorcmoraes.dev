---
title: "Data Automation Engine"
description: "Portfolio-ready Python CLI for CSV validation, deterministic reports, logs, and rejected-record summaries."
date: "2026-05-15"
draft: false
repoURL: "https://github.com/victorcmoraes/data-automation-engine"
kind: "project"
cvOrder: 4
cvTitle: "Data Automation Engine | Python CLI"
cvTitlePt: "Data Automation Engine | CLI em Python"
cvBullets:
  - "CSV validation with deterministic reports, rejected-record details and run logs; Pytest and GitHub Actions."
cvBulletsPt:
  - "Validação de CSV com relatórios determinísticos, detalhes de registros rejeitados e logs de execução; Pytest e GitHub Actions."
---

Data Automation Engine is a small, reproducible Python CLI for validating operational CSV records and producing clean output, rejected-record details, a summary, and a run log without exposing private client data.

## Overview

The project models a practical data workflow: receive input files, validate business rules, normalize records, generate reports, export logs, and produce an actionable summary for operational teams.

## Tech Stack

- Python
- CSV and standard-library data processing
- Automated tests
- GitHub Actions

## Architecture

- CLI/API entry point for operational jobs.
- CSV ingestion and schema validation.
- Deterministic rules for IDs, names, and positive amounts.
- Clean output plus rejected-record details.
- Summary and run log for support and reprocessing.

## Production Practices

- CI/CD pipeline with GitHub Actions.
- Reproducible local CLI execution.
- Tests for valid, invalid, and malformed input.
- Logs and error files for traceability.
- Clear separation between input, processing, output, and operational reporting.

## Operational Notes

The repository is designed as a public replacement for confidential automation work: it demonstrates data validation, workflow automation, operational reporting, and production-minded delivery practices.
