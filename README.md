<p align="center"><img src="assets/banner.svg" alt="SudoStudy" width="100%"></p>

# SudoStudy

**Computer science labs for high school classes.** Students write and run real Python in the browser and work through hands-on labs in a simulated terminal. Teachers assign, review and grade from one portal. Cybersecurity is one module, the part other platforms don't do well.

**[sudostudy.org](https://sudostudy.org)** · Classroom pilot planned for spring 2027. Join the waitlist on the site.

> This repository holds the public sudostudy.org website. The full application is in a private repository.

## What we're building

| | |
| --- | --- |
| **Intro to Computer Science in Python** | A full course for any high school student. All seven units are built: programming foundations, Repair the Fleet (dictionaries, files, classes), computers and networks, web basics, algorithms, data and AI, and recursion and objects. Two optional units are built too: a cybersecurity module and an Arcade of small games. Each has auto-checked missions, a project with a rubric and a teacher guide. The [signed-in demo](https://staging.sudostudy.org/#/demo) includes student activities and a fictional class. The old `/demo/` address only redirects there. |
| **Code Missions and Code Studio** | Guided split-view missions checked by really running the student's code, plus a browser editor for Python, JavaScript and web pages. |
| **Teacher portal** | Classes with join codes, assigning missions, labs or whole units, due dates, review work, a gradebook and a "who is struggling" signal. |
| **Live Quiz** (planned) | A class quiz game the teacher hosts on the projector. Not in the classroom server yet. |
| **Guided terminal labs and challenges** | Permissions, service failures, network diagnosis and an optional cybersecurity module (SSH hardening, server triage, a free-roam sandbox) in a simulated shell. |
| **Private by design** | No ads, no tracking. Runs in the browser, built for school Chromebooks. |

## Screens

From the cybersecurity labs and the study tools in the demo.

| | |
| --- | --- |
| ![Home](screenshots/home.png) | ![Security+ modules](screenshots/secplus-modules.png) |
| Home | Security+ modules |
| ![Flashcards](screenshots/flashcards.png) | ![Guided SSH lab](screenshots/lab-ssh.png) |
| Flashcards | Guided lab with a simulated terminal |
| ![SIEM console](screenshots/siem-console.png) | ![Challenges](screenshots/challenges.png) |
| SIEM investigation | Challenges and streak |

## The website

Public demo links describe the current signed-in walkthrough: Battery check, Make a website, Find the intruder and a fictional class. Course missions and teacher guides belong to the full classroom product and are not promised as part of that walkthrough.

sudostudy.org is plain HTML, CSS and JavaScript with no build step. Both forms go to one Google Apps Script web app (`backend/estimate.gs` is a copy of its code). It enters waitlist signups in a Google Form, whose own script sends the welcome email and the team alert, and it emails estimate requests to team@sudostudy.org through Resend. The site says a signup worked only when the script confirms it was saved. Changing `backend/estimate.gs` here does nothing until it is pasted into Apps Script and published as a new version. Run it locally by serving the folder, for example `python3 -m http.server`, then open http://localhost:8000.

Every page repeats the same header and footer, styled by `assets/site-nav.css`, which also holds the shared brand colors. Change them in all six `index.html` files and `404.html` together, and raise the `?v=` number on any CSS or JavaScript file you edit. GitHub Pages shows `404.html` for any address that doesn't exist, at any depth, so its links start with `/`.

`privacy/` is the notice for this website only. If a form, a provider or what is stored changes, update it and its date in the same pull request.

## Roadmap

- [x] Hands-on labs in a simulated terminal, challenges, spaced-repetition study tools
- [x] Python course units 1 to 7, the cybersecurity module, the Arcade and the teacher portal
- [ ] **Now:** classroom server (accounts, roles, grading on the server) and a privacy review
- [ ] Hosted demo with made-up data, checked on a Chromebook, a phone and a screen reader
- [ ] Spring 2027: classroom pilot

## Content and sources

All study content is original. It is written from public sources: NIST publications and MITRE ATT&CK®. Standards alignments (CSTA, AP) and the Security+ objective numbers in the study tools are unverified until checked against the official documents.

## Legal

SudoStudy is an independent study tool. It is not affiliated with, endorsed by, or sponsored by CompTIA. CompTIA and Security+ are trademarks of CompTIA, Inc.

ATT&CK® is a registered trademark of The MITRE Corporation. ATT&CK content is © The MITRE Corporation and is used under its terms of use.

© 2026 SudoStudy. All rights reserved. The code and content in this repository are shared for viewing only; no license is granted to copy, modify or redistribute them. See [NOTICE](NOTICE).
