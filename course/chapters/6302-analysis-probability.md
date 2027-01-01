{"id": "analysis-probability", "p": "analysis", "g": "Data analysis", "module": "Statistics and experiments", "title": "Probability distributions and sampling", "level": "Intermediate", "tags": ["Predict how often a small sample looks unusually successful", "Statistics and experiments"], "prerequisites": "Fractions, combinations and sampling frames", "related": ["analysis-sampling", "analysis-spread"], "sources": {"scipy.stats.binom — SciPy v1.18.0 Manual": "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.binom.html", "Random Generator — NumPy v2.5 Manual": "https://numpy.org/doc/stable/reference/random/generator.html", "3.2.2 Probability sampling": "https://www150.statcan.gc.ca/n1/edu/power-pouvoir/ch13/prob/5214899-eng.htm"}, "date": "2027-01-01", "project": true}

## Predict how often a small sample looks unusually successful

A team invites ten learners to a pilot and observes six activations. Their planning assumption was a 40 percent activation probability. Six out of ten feels impressive. Before crediting the new onboarding flow, ask how often a sample this small could reach six or more under that assumption.

A random variable attaches a number to the outcome of a random process. A Bernoulli variable records a single success or failure. A binomial variable counts successes across a fixed number of independent Bernoulli trials with the same probability. The model describes repeated hypothetical samples. Its assumptions need a reason grounded in the recruitment design.

## Account for every arrangement

For exactly k successes in n trials, a particular ordering contributes k factors of p and n minus k factors of one minus p. There are several ways to position those successes. The binomial coefficient counts the possible arrangements. Sum their probabilities to obtain the mass at k.

```math
P(X=k)=\binom nk p^k(1-p)^{n-k}
```

The diagram distinguishes the probability of exactly six successes from the probability of six or more. A survival function evaluated at five includes every integer strictly greater than five. Evaluating it at six would miss the boundary case that motivated the question.

```dot
"10 invitations" -> "0 to 5" [label="below target"]
"10 invitations" -> "6 to 10" [label="target met"]
"6 to 10" -> "Exactly 6" [label="210 arrangements"]
"6 to 10" -> "7 to 10" [label="higher outcomes"]
```

## Worked example

Assume ten eligible people were sampled independently with a common probability of 0.4. The expected count is four. The variance is ten times 0.4 times 0.6, or 2.4. The standard deviation is about 1.55 people. Exactly six successes can occur in 210 arrangements. Multiplying 210 by 0.4 to the sixth power and 0.6 to the fourth gives about 0.1115.

Add the probabilities for seven, eight, nine and ten. The combined probability of at least six is about 0.1662. In repeated samples under this model a result at least this large is quite possible. The computation is conditional on the assumed probability and sampling process.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-probability` and add `study.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install numpy==2.5.4 scipy==1.18.1`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
exactly six 0.111477
six or more 0.166239
simulation 0.16602
cannot select ten distinct people from six
```

## Reading the result

The simulation uses seed 42 for repeatability. It approximates the exact sum, with small variation from a finite number of draws. Increasing the simulation count improves numerical precision. It cannot compensate for an incorrect model of the learners.

The six-person study fixture cannot supply ten distinct learners without replacement. This pilot is a separate hypothetical population. For sampling without replacement from a small finite register with a fixed number of successes, use a hypergeometric model. For classmates who influence one another, investigate clustered sampling.

## Interview questions

### Is the expected count the most likely observation in every distribution?

Expectation is a long-run average and can even be fractional. Compute probabilities of the specific outcomes the decision concerns.

### Why use the survival function at five?

Integer counts above five include six. If the requirement changes to more than six, move the argument to six.

### Can six activations prove the new flow helped?

A single group lacks a contemporaneous comparison. Randomize eligible learners, specify an observation window and evaluate the treatment difference with uncertainty.

## Revision

Define trials and success. Check independence and population size. Separate exact outcomes from tails and verify inclusivity with a hand sum.
