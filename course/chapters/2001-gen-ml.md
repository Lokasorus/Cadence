{"id": "gen-ml", "p": "ai", "g": "Generative AI", "title": "AI and machine learning", "level": "Beginner", "tags": ["Decide which part of a study assistant should learn from examples", "ML"], "prerequisites": "Basic Python, averages and separating inputs from outputs", "related": ["gen-statistics", "gen-loss"], "sources": {"Google · What is machine learning?": "https://developers.google.com/machine-learning/intro-to-ml/what-is-ml", "scikit-learn · Supervised learning": "https://scikit-learn.org/stable/supervised_learning.html", "scikit-learn · Common pitfalls": "https://scikit-learn.org/stable/common_pitfalls.html"}, "date": "2027-01-01", "module": "ML"}

## Decide which part of a study assistant should learn from examples

A study app needs to choose whether to suggest a short or long review session. A learner can always select an explicit duration. That preference should remain a direct rule. When the learner has no preference, a recommendation could depend on topic difficulty and past completion patterns. Before introducing a model, define which decision is uncertain and which constraints must remain under the user's control.

Artificial intelligence describes systems performing tasks such as prediction, planning, search and language generation. Machine learning is one way to build such systems by estimating patterns from data. A timetable solver can search for a conflict-free schedule using explicit constraints. A learned predictor can estimate task duration. A generative model can draft an explanation. These components solve different problems and can coexist in one application.

## Distinguish fitting from using a prediction

A feature is information available when a decision is made. A target is the outcome we want to predict. A model maps features to an estimate. A training algorithm selects parameters using observed examples and a loss. At inference time the fitted parameters produce a result for a new example. A policy then decides what to do with the result.

Suppose the target is whether a learner would prefer a long review. Ask for explicit preference feedback in the dataset. Completion alone is an imperfect proxy because a learner could finish a short assigned session while wishing it were longer. Using the session's eventual completion time as an input would leak information that is unknown when the recommendation is needed.

A useful baseline is the best constant decision on the training data. A slightly richer model can learn one threshold on difficulty. Compare on a separate validation set. Keep a final time-separated test for the chosen approach. This structure makes it possible to tell whether the extra complexity earns its place.

```dot
"Past difficulty and feedback" -> "Fit threshold"
"Fit threshold" -> "Fixed predictor"
"New difficulty" -> "Fixed predictor"
"Fixed predictor" -> "Suggested duration"
"User preference" -> "Final choice"
"Suggested duration" -> "Final choice"
```

## Worked example

Consider six synthetic feedback examples. The difficulty levels 1, 2, 3, 4, 5 and 6 have long-session labels 0, 0, 0, 1, 1 and 1. A constant short prediction gets three correct. A threshold of four gets all six correct. A threshold of five misses the example at four. We select the training threshold with the fewest classification mistakes, breaking ties toward the smaller threshold.

The evaluation set includes a learner who wants a long session at difficulty three. The model will be wrong in that case. An explicit preference overrides the prediction. This exposes an important design distinction between estimating a preference and deciding whether a person must follow a suggestion.

## Implementation

Save as `gen-ml.py` and run `python gen-ml.py` with Python 3.11 or newer.

```python
train = [(1, 0), (2, 0), (3, 0), (4, 1), (5, 1), (6, 1)]
held_out = [(1, 0), (3, 1), (4, 1), (6, 1)]

def mistakes(rows, predict):
    return sum(predict(x) != y for x, y in rows)

def threshold_errors(cut):
    return mistakes(train, lambda x: int(x >= cut))

constant = int(2 * sum(y for _, y in train) > len(train))
cut = min(range(1, 8), key=lambda k: (threshold_errors(k), k))

def recommend(difficulty, preference=None):
    if preference is not None:
        if preference not in (0, 1):
            raise ValueError("invalid preference")
        return preference
    return int(difficulty >= cut)

print("learned cutoff", cut)
print("training mistakes", threshold_errors(cut))
print("held-out mistakes", mistakes(held_out, lambda x: constant),
      mistakes(held_out, recommend))
assert cut == 4 and recommend(3) == 0
assert recommend(3, 1) == 1 and recommend(6, 0) == 0
```

```text
learned cutoff 4
training mistakes 0
held-out mistakes 3 1
```

## Reading the result

The learned cutoff is four. It beats the constant prediction on these four held-out examples, with one mistake instead of three. A tiny, deliberately simple dataset cannot justify a product launch. The program makes the fitting procedure inspectable. The conditional rule at inference looks ordinary, but its threshold was selected using examples.

Enumerating k candidate thresholds on n examples costs O(kn) work. Sorting examples and maintaining cumulative class counts can reduce a large threshold search to O(n log n). Prediction needs one comparison. A much larger model must justify increased training and serving costs through reliable improvement.

## Evaluate the decision in context

Collect only consented, useful features. Split by learner when measuring generalization to unseen people. Report false long and false short suggestions separately because their costs can differ. Observe changes in preferences around exams and allow feedback or disabling personalization. A simple rule is preferable when the desired behavior is explicit, the label is unreliable or mistakes have unacceptable consequences.

## Interview questions

### Is every AI application trained on examples?

Search and planning can operate entirely on explicit states, transitions and objectives. Learning is useful when part of that mapping is better estimated from evidence.

### Why compare against a constant predictor?

It reveals how much performance comes from class frequency alone. A model that cannot beat a cheap baseline on relevant held-out data may add little value.

### What changes when recommendations influence future labels?

The system begins collecting outcomes shaped by its own decisions. Preserve opportunities for independent feedback and evaluate whether observed preferences reflect genuine choice.

## Revision

Define the uncertain target, separate training from inference and keep hard constraints explicit. Evaluate against a baseline on genuinely unseen examples.
