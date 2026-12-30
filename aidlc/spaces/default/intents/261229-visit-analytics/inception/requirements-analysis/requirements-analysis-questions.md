# Requirements Analysis Questions

Already settled by your request and the current code: you want to check how many visits the published app gets, and nothing counts them today. The app is one page, so opening it is one visit. GitHub Pages shows no visit numbers for a site, so counting needs a service that receives a small message each time the app opens.

This changes something agreed for the card number work: "No server, account or new dependency; everything stays in the phone's browser". Cards, matches and pictures will still never leave the phone. Only the visit is sent.

## Q1. [Product owner] Which service should count the visits?

You would open its website to see the numbers, and you need to create the account yourself. None of the first three costs money at this app's size. Facts were read from the services' own pages on 2026-12-29, except those for Google Analytics, which come from consent-tool vendors' pages.

A. GoatCounter: made for small sites, sets no cookies, and says a consent notice is probably not needed. Shows visits per day, country, browser and the site people came from. Run by a small independent project
B. Cloudflare Web Analytics: sets no cookies. Shows visits and page speed. Run by a large company, and its account covers many other products
C. Google Analytics: the most detailed, but it sets cookies, so visitors from the EU and the UK would need a consent banner in the app
X. Other (please specify)

[Answer]: C

## Q2. [Product owner] What do you want to see?

Counting more than visits means sending more from the phone, and changes to more of the app.

A. Visits only: how many, when, and from which countries, devices and sites
B. Visits, plus how often main features are used, for example a match started or a card scanned. Card numbers and pictures are never sent
X. Other (please specify)

[Answer]: B

## Q3. [Product owner] Where should people be told that visits are counted?

Neither the app nor the README says anything about it today.

A. In the README only
B. In the README and in a short line in the app
C. Nowhere
X. Other (please specify)

[Answer]: C

## Q4. [Product owner] Google Analytics cannot be used without telling visitors. Which should change?

This follows from Q1 (Google Analytics) and Q3 (tell people nowhere). Google's terms require a privacy policy that says the site uses Google Analytics and its cookies. For visitors from the European Economic Area, the UK and Switzerland, Google also requires their consent first.

A. Switch to GoatCounter and tell people nowhere. It sets no cookies, counts feature use too, and says a consent notice is probably not needed
B. Keep Google Analytics, and ask in the app first. A small banner lets each visitor accept or refuse, with a short privacy page. Only visitors who accept are counted, so the numbers will be lower than the real visits
X. Other (please specify)

[Answer]: B
