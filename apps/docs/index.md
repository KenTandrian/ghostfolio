---
layout: home

hero:
  name: Ghostfolio
  text: Technical Documentation
  tagline: Guides for self-hosting, configuring data providers, integrating MCP & REST APIs, and developing Ghostfolio.
  image:
    light: /logo-light.svg
    dark: /logo-dark.svg
    alt: Ghostfolio
  actions:
    - theme: brand
      text: Self-Hosting & Probes
      link: /self-hosting/deployment
    - theme: alt
      text: MCP Server
      link: /integrations/mcp
    - theme: alt
      text: Environment Variables
      link: /self-hosting/configuration

features:
  - title: Operations & Probes
    details: Docker Compose, Kubernetes/GKE readiness vs. liveness probes, reverse proxy headers, and Bull/Redis queue tuning.
    link: /self-hosting/deployment
  - title: Data Providers, FX & X-Ray
    details: Enabling providers via DATA_SOURCES, data enhancers, derived currencies, benchmarks, and Portfolio X-Ray rules.
    link: /market-data/data-providers
  - title: MCP & Public REST API
    details: Connect AI clients over Model Context Protocol, permission tiers, strict ROOT_URL validation, and portfolio import/export APIs.
    link: /integrations/mcp
  - title: Auth, Sharing & Security
    details: OIDC, Google OAuth, WebAuthn passkeys, scoped access grants, Restricted/Zen view modes, security headers, and read-only mode.
    link: /auth/oidc-and-security
---
