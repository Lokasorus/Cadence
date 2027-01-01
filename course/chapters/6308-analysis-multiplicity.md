{"id": "analysis-multiplicity", "p": "analysis", "g": "Data analysis", "module": "Statistics and experiments", "title": "Multiple testing and early stopping", "level": "Advanced", "tags": ["Account for ten metrics and repeated looks", "Statistics and experiments"], "prerequisites": "Null hypotheses and normal scores", "related": ["analysis-allocation", "analysis-hypothesis"], "sources": {"7.4.7.3. Bonferroni's method": "https://www.itl.nist.gov/div898/handbook/prc/section4/prc473.htm", "7.4.7. How can we make multiple comparisons?": "https://www.itl.nist.gov/div898/handbook/prc/section4/prc47.htm", "false_discovery_control — SciPy v1.18.0 Manual": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.false_discovery_control.html", "Patterns of Trustworthy Experimentation: During-Experiment Stage - Microsoft R": "https://www.microsoft.com/en-us/research/group/experimentation-platform-exp/articles/patterns-of-trustworthy-experimentation-during-experiment-stage/"}, "date": "2027-01-01", "project": true}

## Account for ten metrics and repeated looks

A team tracks ten outcomes and checks the experiment every afternoon. On Friday one comparison crosses a p-value of 0.05. The analyst highlights that result and omits the other nine. Even if none of the features changes behavior, more opportunities to declare success make an apparently impressive result more likely.

The family-wise error rate is the probability of at least one false rejection among the tested true null hypotheses. The false discovery rate is the expected proportion of false rejections among all rejections, with zero proportion when there are none. These objectives serve different purposes. Use a deliberate policy for confirmatory launch criteria and label exploratory findings separately.

## Distinguish metrics from repeated observations

With ten independent tests under their nulls, the probability of avoiding every false rejection at level 0.05 is 0.95 raised to the tenth power. Subtract from one to get about 40.13 percent. Bonferroni divides the family error budget by the number of comparisons. Its bound does not require independence, although the rule can be conservative.

```math
P(\text{at least one false rejection})=1-(1-\alpha)^m
```

The equation assumes independent exact-level tests under the global null. Daily looks at cumulative results share observations. The diagram separates this dependent sequence from ten independent metrics. The simulation below models cumulative sums rather than treating daily p-values as unrelated.

```dot
"One result below 0.05" -> "Ten metrics" [label="selection"]
"Ten metrics" -> "Family budget" [label="0.005 each"]
"One result below 0.05" -> "Daily looks" [label="shared data"]
"Daily looks" -> "Planned stopping rule" [label="control error"]
```

## Worked example

Suppose the smallest of ten p-values is 0.004 and the next two are 0.009 and 0.013. Bonferroni compares each with 0.005, so only the first passes. Under the Benjamini-Hochberg procedure at 5 percent, compare the sorted third value to three times 0.05 divided by ten, or 0.015. Here the third qualifies and no later value does, so the first three are selected under the specified discovery policy.

For repeated looks imagine ten independent batches of standardized noise. At the fourth look, sum the first four increments and divide by the square root of four. The fifth look reuses all four plus one more. Stopping at the first significant result changes how the test behaves.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-multiplicity` and add `study.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install numpy==2.5.4 scipy==1.18.1`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
independent family 0.4013
selections 1 3
final,any,budgeted 0.0496 0.1959 0.0269
```

## Reading the result

The simulation uses 50,000 hypothetical null experiments with equal information per batch. The fraction crossing at any look exceeds the fraction crossing at the final look. A conservative division over ten looks reduces false alarms. It also makes small improvements harder to detect.

Choose a primary metric, a planned horizon and explicit rules for monitoring harm. If early efficacy decisions are necessary, predefine a sequential design with suitable boundaries. The standard Benjamini-Hochberg guarantee also depends on the dependence structure of the tests. It does not automatically solve repeated monitoring.

## Interview questions

### Why is the independent ten-test error below 50 percent?

Several false positives can occur in the same experiment. Adding ten marginal probabilities counts overlapping events more than once. The complement calculation avoids that overlap.

### Can we ignore extra metrics if only one primary outcome was declared?

A truly predeclared primary decision can use its planned test. Keep secondary exploration distinct and avoid promoting a favorable secondary outcome after seeing the data.

### Should a team wait for the planned horizon during an outage?

Operational harm may require immediate mitigation under separate safety rules. Record why the test stopped and avoid interpreting the interrupted efficacy comparison as an ordinary fixed-horizon test.

## Revision

Define the testing family and decision objective. Separate exploration from confirmation. Budget repeated looks and record stopping rules before launch.
