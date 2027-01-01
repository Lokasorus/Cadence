{"id": "analysis-allocation", "p": "analysis", "g": "Data analysis", "module": "Statistics and experiments", "title": "Randomization and sample ratio checks", "level": "Intermediate", "tags": ["Check the assignment ratio before comparing outcomes", "Statistics and experiments"], "prerequisites": "Expected counts and significance levels", "related": ["analysis-hypothesis", "analysis-sampling"], "sources": {"Diagnosing Sample Ratio Mismatch in A/B Testing - Microsoft Research": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/diagnosing-sample-ratio-mismatch-in-a-b-testing/", "chisquare — SciPy v1.18.0 Manual": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.chisquare.html", "Patterns of Trustworthy Experimentation: Pre-Experiment Stage - Microsoft Rese": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-pre-experiment-stage/"}, "date": "2027-01-01", "project": true}

## Check the assignment ratio before comparing outcomes

A dashboard says the guided onboarding variant wins. Its analyst notices that the two groups have different sizes even though the experiment requested equal allocation. Some variation is expected if each learner receives an independent coin flip. A design that assigns exact quotas has a stronger invariant. Understanding the assignment mechanism is the first step in deciding whether an imbalance needs investigation.

Randomization assigns eligible units using chance so potential causes of an outcome are balanced in expectation. The unit here is an account. Each account must have one persistent assignment. A sample ratio mismatch is a discrepancy between observed arm counts and the intended allocation that warrants investigation under the chosen design.

## Audit the population in stages

Count assignments before looking at exposures, then compare with the records available for analysis. A missing assignment suggests an enrollment issue. A correct assignment file followed by a skewed outcome table suggests differential data loss, filtering or differences in how the experience is instrumented. Check membership by identifier because equal group sizes can hide replacement or symmetric losses.

For independent assignments with large expected cell counts, Pearson's chi-square statistic combines squared discrepancies scaled by their expected counts. In the two-arm case with a fixed allocation probability and total, there is one degree of freedom.

```math
X^2=\sum_g\frac{(O_g-E_g)^2}{E_g}
```

The diagram separates our generator's exact quota from a second hypothetical experiment using independent allocation. Use the appropriate check for each.

```dot
"Assignment design" -> "Exact blocks" [label="fixed quotas"]
"Exact blocks" -> "2000 and 2000" [label="verify IDs"]
"Assignment design" -> "Coin flips" [label="random counts"]
"Coin flips" -> "2100 and 1900" [label="test discrepancy"]
```

## Worked example

The synthetic trial shuffles 4,000 identifiers and takes exactly half for each arm. Removing 100 guided accounts leaves 2,000 control and 1,900 guided records. Compare the surviving IDs to the assignment file. The exact omission is evidence of data loss regardless of the p-value.

In a separate fair-coin design with 2,100 and 1,900 observations, the expected counts are 2,000 each. Each discrepancy contributes 100 squared divided by 2,000, or five. The total is ten. The approximate upper-tail probability is 0.00157. At an illustrative diagnostic threshold of 0.01 the team pauses interpretation and checks the assignment system.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-allocation` and add `trial.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install numpy==2.5.4 scipy==1.18.1`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
missing 100 [('A', 2000), ('B', 1900)]
independent assignment X2 10.00 p 0.001565
repeated account
```

## Reading the result

The roster identifies exactly which records disappeared. Use assignment, exposure and outcome timestamps to locate the first divergent stage. Avoid randomly discarding control accounts until the sizes match. Equalizing counts cannot restore information about who went missing or why.

A passing ratio test also cannot establish correct assignment. A deterministic split by device could produce two equal groups with very different baseline behavior. Inspect the allocation logic and relevant pre-treatment characteristics.

## Interview questions

### Why count accounts instead of sessions?

A feature can change the number of sessions per account. Using sessions would make the diagnostic depend on an outcome of treatment.

### Does every unequal split indicate a defect?

Independent assignment permits random variation. Use expected probabilities from the design. With exact blocks check completed blocks and the separately documented partial block policy.

### Can we analyze only people who saw the new screen?

Exposure may depend on treatment. Start from all eligible assigned accounts and investigate missing exposure separately. Define any triggered analysis using a condition measurable comparably in both arms.

## Revision

Identify the randomization unit and design. Compare rosters across stages. Test random allocation appropriately and investigate before interpreting effects.
