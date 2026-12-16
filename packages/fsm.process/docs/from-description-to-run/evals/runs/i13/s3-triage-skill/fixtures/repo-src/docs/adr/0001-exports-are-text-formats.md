# ADR 0001: Exports are plain-text formats

Status: accepted

We export only plain-text formats (CSV, JSON) generated in-process, with no rendering engine. Binary or
layout formats (PDF, spreadsheets) would need a rendering dependency we decided not to carry.
