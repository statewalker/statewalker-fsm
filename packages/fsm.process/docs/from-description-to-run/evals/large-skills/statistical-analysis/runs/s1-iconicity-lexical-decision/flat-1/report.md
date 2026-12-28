# Iconicity and visual lexical decision in Brazilian Portuguese

## Answer
**No. There is no detectable sign that more iconic words are recognised faster or more accurately** when length, log frequency and orthographic distance are held constant.

| Iconicity, per 1 SD (1.70 rating points) | Estimate | 95% CI | p |
|---|---|---|---|
| Reaction time | +5.1 ms (slightly *slower*) | −8.5 to +18.7 ms | .456 |
| Accuracy, log-odds | +0.11 (odds ratio 1.12) | −0.23 to 0.45 (OR 0.80 to 1.57) | .521 |

This is not proof of zero effect. The RT interval argues against a speed-up larger than about 8 ms per SD. The accuracy interval is wide and still allows a moderate benefit or a small cost. With 80% power, the design could detect effects of about 19 ms or 0.49 log-odds (odds ratio 1.63) per SD.

The earlier English study's estimates were not among the materials, so these intervals are not compared with its effect size. A non-significant result here does not by itself show that the two languages differ.

## Data and exclusions
40 participants × 120 words = 4,800 trials, with no missing values or repeated participant–word pairs.

| Step (registered order) | RT analysis | Accuracy analysis |
|---|---|---|
| All trials | 4,800 | 4,800 |
| Incorrect responses removed | 4,675 | (kept) |
| Outside 200–3000 ms removed | 4,633 | 4,750 |
| Beyond 2.5 SD of the participant's mean removed | **4,475** | **4,585** (105 errors) |

- The plan does not say which trials define the accuracy analysis's participant mean and SD. I used all trials left after the time limits, errors included. Using correct trials only gives 4,580 trials, the same 105 errors and the same result (0.11, p = .524).
- Correct RTs: M = 832 ms, SD = 271, median = 761, skew = 1.62. Participant means ranged from 560 to 1144 ms.
- Accuracy was 97.7% (participants: 92.3% to 100%).
- Predictors were z-scored over each analysis's trials. One SD is about 1.47 letters, 0.38 log-frequency units, 0.40 distance units and 1.70 rating points.

## Models
Participants and words are treated as crossed random samples.

- **RT:** linear mixed model on milliseconds, fitted by REML. It has correlated by-participant intercepts and slopes for all four predictors, plus by-word intercepts. Degrees of freedom are Satterthwaite (about 105–110 for the predictors).
- **Accuracy:** logistic mixed model (Laplace approximation), with uncorrelated by-participant intercept and slopes, plus by-word intercepts. Tests are Wald z.

The request fixes the question and exclusions but not the model form; these choices are mine. Tests are two-sided at .05, with no multiplicity correction across the two outcomes (neither is near the threshold).

## Full results
**Reaction time** (intercept 836 ms)

| Predictor (1 SD) | ms | 95% CI | df | t | p |
|---|---|---|---|---|---|
| Length | +11.1 | −8.0 to 30.2 | 104 | 1.15 | .252 |
| Frequency | −23.2 | −37.2 to −9.2 | 105 | −3.29 | .001 |
| Orthographic distance | +13.3 | −5.6 to 32.3 | 110 | 1.40 | .165 |
| Iconicity | +5.1 | −8.5 to 18.7 | 110 | 0.75 | .456 |

Random-effect SDs (ms): participant intercept 143; participant slopes 14 (length), 7 (frequency), 5 (distance), 6 (iconicity); word 65; residual 219.

**Accuracy**

| Predictor (1 SD) | Log-odds | Odds ratio [95% CI] | z | p |
|---|---|---|---|---|
| Length | 0.31 | 1.36 [0.83, 2.25] | 1.21 | .226 |
| Frequency | 0.83 | 2.30 [1.28, 4.13] | 2.79 | .005 |
| Orthographic distance | 0.14 | 1.15 [0.71, 1.89] | 0.57 | .566 |
| Iconicity | 0.11 | 1.12 [0.80, 1.57] | 0.64 | .521 |

Random-effect SDs (logit): participant intercept 0.56; participant slopes 0.38 (length), 0.79 (frequency), about 0 (distance and iconicity); word 1.27.

Frequent words were recognised faster and more accurately, so the data can show a lexical effect of this kind. Length and distance are correlated (r = .69, VIF about 1.9), which widens their intervals. Iconicity is nearly uncorrelated with the other predictors (VIF 1.01).

## Assumption checks
Figures are in `diagnostics.png`.

- **RT residuals are not normal** (right-skewed, spread growing with the fitted value; Shapiro–Wilk W = .905, p < .001). Refitting on log RT (p = .450) and on −1000/RT (p = .452, residual skew −0.05) gives the same conclusion. The primary model stays in ms, as the requested estimates are in ms.
- **By-word regressions** (the skill's screen) also reject residual normality for both outcomes. They are only a secondary check, run with robust (HC3) errors.
- **Iconicity ratings are bimodal:** no word lies between about 3.6 and 5.5. The linear slope is therefore mostly a low-versus-high contrast and says little about the shape of any relation. Splitting at 4.5 gives the same answer (RT p = .466; accuracy p = .686).
- **Accuracy is at ceiling**, so there is limited information in it. A likelihood-ratio test agrees with the Wald test (p = .523), as does a simulation-based p-value (.55, 100 simulations; 3% false positives at the .05 level).
- **Some random-effect estimates are at or near a boundary** (RT slope correlation .98 between distance and iconicity; two accuracy slope variances about 0). The by-word-and-participant intercept-only models give the same conclusion.

## Sensitivity analyses (not registered)

| Iconicity estimate under | RT, ms (p) | Accuracy, log-odds (p) |
|---|---|---|
| Intercepts only | 5.2 (.447) | 0.07 (.698) |
| No 2.5 SD trim | 7.4 (.414) | 0.12 (.516) |
| Trial number added | 4.9 (.482) | not run |
| By-word regression, HC3 | 4.3 (.594) | +0.3 percentage points (.592) |
| GEE clustered by word | not run | 0.15 (.428) |
| Onomatopoeia removed | 0.5 (.955) | **0.48 (.041)** |

The one result below .05 should not be read as an effect. It comes from a subset chosen after the registered analysis, it is one of many checks, it is uncorrected, its interval almost reaches zero (0.02 to 0.93), and RT shows nothing in the same subset.

## Exploratory: word type
Both groups of iconic words have similar ratings (onomatopoeia 6.23, other iconic 6.07, non-iconic 2.65) but differ descriptively in performance. Compared with non-iconic words, with the same covariates:

| Word type | RT, ms [95% CI] | p | Accuracy odds ratio [95% CI] | p |
|---|---|---|---|---|
| Onomatopoeia | +23 [−11, 57] | .180 | 0.75 [0.35, 1.62] | .458 |
| Other iconic | −2 [−35, 32] | .923 | 2.23 [0.78, 6.38] | .134 |

Neither group differs reliably from non-iconic words. If a future study expects onomatopoeia to behave differently from other iconic words, it should register that contrast in advance.

## Reproducing
Run `python analysis.py` from this folder; it takes several minutes, mostly for the simulation. It writes `results.json` and `diagnostics.png` and prints the numbers above. The assumption screens need the skill folder under `.claude/skills/` and are skipped without it.

The mixed models are implemented in the script itself with NumPy and SciPy. For the RT model with intercepts only, it matches statsmodels' `MixedLM` estimates closely. The logistic model and the Satterthwaite degrees of freedom have not been checked against a reference package such as R's lme4/lmerTest; do that before publication.

Versions: Python 3.12.3, NumPy 2.5.5, pandas 3.1.2, SciPy 1.18.1, statsmodels 0.15.0.

## Reference
Kassis, T., Agarwal, V., He, Y., Patel, D., & Brueckner, A. M. (2026). Scientific Agent Skills: A Library of Procedural Knowledge for Research Agents. arXiv:2609.00065. https://doi.org/10.48550/arXiv.2609.00065 (cited as given by the skill used here; not checked online).
