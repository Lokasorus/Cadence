{"id": "analysis-numpy", "p": "analysis", "g": "Data analysis", "module": "Python for analysts", "title": "NumPy arrays and vectorization", "level": "Intermediate", "tags": ["Evaluate several thresholds in one array operation", "Python for analysts"], "prerequisites": "Python lists, indexing and weekly counts", "related": ["analysis-notebook", "analysis-anchors"], "sources": {"Broadcasting — NumPy v2.5 Manual": "https://numpy.org/doc/stable/user/basics.broadcasting.html", "numpy.where — NumPy v2.5 Manual": "https://numpy.org/doc/stable/reference/generated/numpy.where.html", "Copies and views — NumPy v2.5 Manual": "https://numpy.org/doc/stable/user/basics.copies.html", "numpy.divide — NumPy v2.5 Manual": "https://numpy.org/doc/stable/reference/generated/numpy.divide.html"}, "date": "2027-01-01", "project": true}

## Evaluate several thresholds in one array operation

A product analyst wants to vary the five-minute rule. The spreadsheet used three columns of formulas. With a longer list of cutoffs it is easy to copy a formula incorrectly. A direct Python solution loops over every threshold and every observation. A NumPy solution can express the same comparisons over typed arrays, provided the analyst knows which axis represents each concept.

An array has a shape, a tuple describing the length of each dimension, and a dtype describing how a value is stored. Vectorization applies an operation to arrays using compiled routines. Broadcasting permits compatible shapes to interact by treating an axis of length one as repeatable. It can avoid explicit copies of the input while still allocating a large result.

## Design the axes on paper

The sixteen durations form a one-dimensional array. Add an axis to make a column of shape 16 by 1. Treat the three thresholds as a row of shape 1 by 3. Comparing them produces a 16 by 3 Boolean matrix. Entry i,j answers whether observation i reached cutoff j. Count true values down the observation axis to obtain one result per threshold.

The diagram follows the dimensions. Comparing the original one-dimensional arrays directly would try to align lengths sixteen and three. Neither equals one. A more subtle failure occurs when the lengths happen to match, yielding pairwise comparisons without the intended grid.

```dot
"16 by 1 seconds" -> "16 by 3 mask" [label="broadcast"]
"1 by 3 cutoffs" -> "16 by 3 mask" [label="compare"]
"16 by 3 mask" -> "3 counts" [label="sum axis 0"]
"16 by 3 mask" -> "16 scores" [label="sum axis 1"]
```

## Worked example

Consider the first three durations 600, 300 and 420 with cutoffs 300, 420 and 600. The first observation passes all three, the second passes only the first and the third passes the first two. Summing down yields 3, 2 and 1. Summing across instead yields 3, 1 and 2. Both vectors have length three in this small example, so a shape check alone cannot distinguish them.

For the complete file the counts should be 12, 8 and 5. Compare those with a simple loop. Adding a cutoff above every recorded duration should produce zero qualifying events and an undefined mean among qualifiers.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-numpy` and add `study.py`, `clean.py` from `course/examples/_shared`. Use a fresh Python 3.12 environment. Install `python -m pip install numpy==2.5.4`. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
(16, 4) [12, 8, 5, 0] [505.92, 601.25, 694.0, nan]
incompatible shapes (16,) (4,)
```

## Reading the result

The output includes a fourth column for the empty case. Initializing the destination with NaN preserves an undefined mean where division is skipped. Using a zero would suggest measured zero-length observations. Summing the mask counts events. Deduplicating learner IDs would require a separate identity-aware reduction.

For millions of rows and thousands of thresholds the full mask may be too large. Process chunks and add per-cutoff counts and sums, then divide once. Averaging per-chunk means without their counts gives unequal groups the same weight.

## Interview questions

### What does the inserted axis do?

It makes the observation position independent of the cutoff position. If there is only one cutoff, a scalar comparison is sufficient.

### Why can vectorization use more memory?

The inputs can broadcast without full copies, but the Boolean mask and selected values still need storage. Estimate the product of dimensions before allocating.

### How would you handle many repeated cutoff queries?

Sort the durations once and find each lower boundary with a binary search. Prefix sums can recover totals. Compare preprocessing cost with the number of future requests.

## Revision

Label each axis. Test a small asymmetric example. Compare with a loop. Guard zero denominators and estimate intermediate storage.
