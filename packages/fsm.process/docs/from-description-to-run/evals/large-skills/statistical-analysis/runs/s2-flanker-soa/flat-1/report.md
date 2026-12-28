# Arrow flanker: SOA and the congruency sequence effect

## Answers

1. **The congruency effect shrinks as the distractor moves from leading the target to trailing it.** It is 96 ms at SOA −100, 75 ms at −50, 65 ms at 0 and 15 ms at +100. All six differences between SOAs survive Holm correction.
2. **No overall congruency sequence effect (CSE) was detected.** The congruency effect was 63.8 ms after congruent trials and 61.5 ms after incongruent trials, a difference of 2.4 ms, 95% CI [−0.6, 5.3]. This result is fragile (see sensitivity analyses).
3. **The sequence effect depends on SOA.** It is clearly positive (smaller congruency effect after incongruent trials) at SOA −100. Its estimate declines as SOA increases and is negative at +100.

So "no overall effect" should not be read as "no sequence effect at any SOA".

## Data and exclusions

The data are 40 participants × 960 trials (38,400 rows), with no missing values. SOA was constant within each block of 120 trials, and each block had equal numbers of congruent and incongruent trials.

"Previous" was defined from the full record. Exclusions were applied in the order below, so each trial is counted once.

| Exclusion | Trials |
|---|---|
| First trial of a block | 320 |
| Error trial | 775 |
| Trial after an error | 682 |
| RT < 200 ms | 1 |
| RT > 1500 ms | 4 |
| **Retained** | **36,618 (95.4%)** |

Each of the 640 cells (40 participants × 16 conditions) has at least 33 trials (median 58).

## Method

A 2 (current congruency) × 2 (previous congruency) × 4 (SOA) repeated-measures ANOVA was run on participant mean RTs, with α = .05.

- **Sphericity:** p values for effects with 3 numerator df use the Greenhouse–Geisser correction. F and df are shown uncorrected.
- **Follow-ups:** these are paired or one-sample t tests on participant difference scores. Holm correction was applied separately within each family (4 per-SOA tests or 6 pairwise comparisons).
- **Check:** the F values match `statsmodels.AnovaRM`.

The sequence effect is defined as CSE = (incongruent − congruent after congruent) − (incongruent − congruent after incongruent). A positive value means a smaller congruency effect after an incongruent trial.

## Descriptive statistics

Mean RT in ms (SD across participants), n = 40 in every cell:

| Current / previous | SOA −100 | SOA −50 | SOA 0 | SOA +100 |
|---|---|---|---|---|
| Congruent / congruent | 445.5 (55.0) | 456.7 (48.0) | 473.4 (43.0) | 477.5 (50.8) |
| Congruent / incongruent | 450.8 (54.0) | 457.8 (47.2) | 474.4 (40.6) | 474.7 (48.6) |
| Incongruent / congruent | 546.5 (56.5) | 534.9 (47.9) | 538.4 (44.0) | 488.8 (66.1) |
| Incongruent / incongruent | 542.1 (54.1) | 529.7 (47.1) | 538.7 (49.1) | 493.2 (69.1) |

Averaged over cells, mean RT was 463.9 ms for congruent and 526.5 ms for incongruent trials.

![Congruency and sequence effects by SOA](figure.png)

## ANOVA

| Effect | F | df | GG ε | p | partial η² [95% CI] |
|---|---|---|---|---|---|
| Congruency | 542.85 | 1, 39 | – | < .001 | .933 [.885, .953] |
| Previous | 0.01 | 1, 39 | – | .943 | .000 [.000, .039] |
| SOA | 5.27 | 3, 117 | .50 | .014 | .119 [.019, .217] |
| Congruency × previous | 2.60 | 1, 39 | – | .115 | .063 [.000, .240] |
| Congruency × SOA | 117.16 | 3, 117 | .57 | < .001 | .750 [.667, .797] |
| Previous × SOA | 0.70 | 3, 117 | .98 | .554 | .018 [.000, .065] |
| Congruency × previous × SOA | 6.21 | 3, 117 | .89 | .001 | .137 [.030, .238] |

## Congruency effect by SOA

| SOA | Effect (ms) [95% CI] | t(39) | Holm p | d_z | Participants with a positive effect |
|---|---|---|---|---|---|
| −100 | 96.1 [88.5, 103.7] | 25.47 | < .001 | 4.03 | 40/40 |
| −50 | 75.0 [68.4, 81.6] | 23.07 | < .001 | 3.65 | 40/40 |
| 0 | 64.6 [57.0, 72.2] | 17.21 | < .001 | 2.72 | 40/40 |
| +100 | 14.9 [5.8, 24.0] | 3.30 | .002 | 0.52 | 31/40 |

Pairwise differences in the congruency effect:

| Comparison | Difference (ms) [95% CI] | Holm p |
|---|---|---|
| −100 vs −50 | 21.1 [15.5, 26.7] | < .001 |
| −100 vs 0 | 31.5 [23.7, 39.3] | < .001 |
| −100 vs +100 | 81.2 [68.4, 94.0] | < .001 |
| −50 vs 0 | 10.4 [4.2, 16.7] | .002 |
| −50 vs +100 | 60.1 [49.0, 71.2] | < .001 |
| 0 vs +100 | 49.7 [40.8, 58.6] | < .001 |

**The +100 mean is not a typical participant's value.** The median effect there is 4.9 ms. Four participants (3, 5, 22 and 38) show effects of 81–119 ms and pull the mean up to 14.9 ms. Normality was rejected for this score (Shapiro–Wilk W = 0.70, p < .001). The Wilcoxon signed-rank test still indicates a positive effect (p < .001).

## Sequence effect by SOA

| SOA | CSE (ms) [95% CI] | t(39) | uncorrected p | Holm p | d_z |
|---|---|---|---|---|---|
| −100 | 9.7 [5.4, 14.0] | 4.53 | < .001 | **< .001** | 0.72 |
| −50 | 6.3 [0.5, 12.1] | 2.19 | .035 | .089 | 0.35 |
| 0 | 0.8 [−6.2, 7.7] | 0.22 | .825 | .825 | 0.04 |
| +100 | −7.2 [−13.7, −0.7] | −2.26 | .030 | .089 | −0.36 |

The `cse_by_soa_p` values in `results.json` are the Holm-corrected ones.

After correction, only two pairwise CSE differences remain: −100 vs +100 (16.9 ms [9.5, 24.3], p < .001) and −50 vs +100 (13.5 ms [4.0, 23.1], p = .034). The data do not locate where between those SOAs the change happens. They also do not establish a reversed sequence effect at +100.

## Assumption checks

- **Normality:** Shapiro–Wilk tests were run on the congruency-effect and CSE scores. Normality was rejected for the congruency effect at +100 and for the CSE at SOA 0 (W = 0.94, p = .029). It was not rejected for the others, which does not prove normality.
- **Extreme values:** participant 38 (at +100) and participant 7 (CSE at 0) lie more than 3 SD from the mean. Both were kept.
- **Rank tests:** Wilcoxon tests agree in direction with the t tests. Uncorrected p values are < .001 (−100), .020 (−50), .618 (0), .038 (+100) and .094 (overall).

## Sensitivity analyses (not in the plan)

**Participant 35** had a marked breakdown in blocks 6 and 7. Accuracy fell to 64% and 42%, and 35 and 58 trials respectively exceeded 1500 ms, all of them at about 2000 ms (apparently a response deadline). Block 8 was back to 96%. The fixed exclusions remove the errors and slow trials, and 239 of the 1,782 excluded trials are this participant's. The participant remains in the main analysis because the plan has no participant-level exclusion.

| Analysis | Congruency × previous | Three-way | CSE at −100 / −50 / 0 / +100 (ms) |
|---|---|---|---|
| Planned (means, n = 40) | p = .115 | p = .001 | 9.7 / 6.3 / 0.8 / −7.2 |
| Without participant 35 (n = 39) | p = .186 | p = .002 | 9.4 / 5.4 / 0.4 / −7.5 |
| Cell medians (n = 40) | **p = .047** | p = .012 | 9.6 / 4.6 / 4.6 / −5.4 |

- **The three-way interaction and the CSE at −100 hold in all three analyses.**
- **The overall CSE does not give a stable verdict.** With medians it is 3.3 ms [0.05, 6.6] and just crosses .05. The planned analysis uses means, so the answer remains "not detected". A small positive effect is still compatible with the data.

## Limitations

- **Power for small effects:** with n = 40 and the observed variability, 80% power for the overall CSE needs a true effect of about 4.2 ms (d_z = 0.45). The non-significant result does not show that the effect is zero.
- **Stimulus and response repetitions:** the file has no arrow direction or response column. Feature repetition and contingency confounds therefore cannot be examined, and the CSE should not be attributed to cognitive control on these data alone.
- **Blocked SOA:** SOA effects include anything that differs between blocks, including how participants prepared for a predictable timing.
- **Outcome:** only correct-trial RT was analysed. Accuracy was not modelled.

## Reproducing

Run `python analysis.py` from this folder. It rewrites `results.json` and `figure.png` and prints all the statistics. Versions used: pandas 3.1.2, NumPy 2.5.5, SciPy 1.18.1, statsmodels 0.15.0, pingouin 0.7.0. The normality and outlier screens come from the statistical-analysis skill's `assumption_checks.py`, and are skipped if that file is absent.

## Reference

The analysis workflow followed: Kassis, T., Agarwal, V., He, Y., Patel, D., & Brueckner, A. M. (2026). *Scientific Agent Skills: A library of procedural knowledge for research agents.* arXiv:2609.00065. https://doi.org/10.48550/arXiv.2609.00065 (cited as given by the skill; not checked online).
