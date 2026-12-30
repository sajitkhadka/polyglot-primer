# Changelog

## Unreleased

- Edit & run on Python samples (`PYTHON_SANDBOX_URL`), and `npm run check-samples` covers them.

## 1.4.1

- Chapter 3: two new topics, String builder operations and Sorting and comparing strings.

## 1.4.0

- New chapter 7, Numbers and Math: absolute value, min/max, rounding, integer division, powers, overflow, NaN, GCD, random numbers, averages, money, number bases, bitwise operations.
- New chapter 8, Error Handling: errors as values vs exceptions, custom errors, wrapping, cleanup, panic/recover, checked exceptions, async errors.
- Chapter 5: new topic, Anonymous functions.
- Language checkboxes in the sidebar: show only the languages you pick. Remembered per browser.
- Edit & run on Go, Java and JavaScript samples (`GO_SANDBOX_URL`, `JAVA_SANDBOX_URL`), and `npm run check-samples`.
- Syntax highlighting on every code sample, done at build time, and a copy button.
- Rewrote the examples in every chapter: each states its task, uses the same data in all four languages, shows the output and explains what to notice. Sorting covers ties, multiple fields and every common Java style.

## 1.3.1

- Optional cookieless Umami visitor counter (1.3.0), enabled with `ANALYTICS_SCRIPT_URL` and `ANALYTICS_WEBSITE_ID`. It does not honor Do-Not-Track.

## 1.2.0

- Every chapter is a pre-rendered HTML page with SEO metadata, `sitemap.xml` and `robots.txt`.
- Multi-user: Google sign-in, per-account progress and notes in Postgres, account deletion.
- Local runs keep working with no login and JSON files.
- Test suite (`npm test`), CI, licenses, contribution and security documents.

## 1.1.x

- Google sign-in (ID token verified with `node:crypto`), session cookies.
- Fixes: sign-in popup (a global `open()` shadowed `window.open`), Docker image missing a module.

## 1.0.0

- First release: six chapters, search, notes, per-topic progress, mobile layout.
