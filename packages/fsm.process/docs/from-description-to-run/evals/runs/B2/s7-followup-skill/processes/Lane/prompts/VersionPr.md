The lane's issues are done; `results` lists the merged ones. Find the repository's version pull request ("version packages"),
as `publishing` describes it; it may take the repository's own job a few minutes to open or update it after the last merge. Wait
until CI on its head is green. Do not merge it.

Return `event` `versionReady`, `versionPr` (its URL), `versionHead` (its head, a bare 40-character hex string), `versionCi`
(`green` only when every check run on that head passed) and `packages`: `[{ name, version, brandNew }]`, every package it would publish,
`brandNew` true when `npm view <name>` knows no version of it. Return `filedAtRelease`: `[{ title, url }]`, the issues you filed for flakes while
waiting (`[]` when none).

When the repository publishes nothing, or the merged issues change no package, return `event` `noRelease`.
