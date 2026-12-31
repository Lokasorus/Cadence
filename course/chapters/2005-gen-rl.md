{"id": "gen-rl", "p": "ai", "g": "Generative AI", "title": "Reinforcement learning", "level": "Intermediate", "tags": ["Learn when a delayed reward is worth an earlier cost", "ML"], "prerequisites": "Probability, averages and repeated numerical updates", "related": ["gen-ml", "gen-probability", "gen-descent"], "sources": {"PyTorch · Reinforcement learning tutorial": "https://docs.pytorch.org/tutorials/intermediate/reinforcement_q_learning.html", "Google · What is machine learning?": "https://developers.google.com/machine-learning/intro-to-ml/what-is-ml"}, "date": "2027-01-01", "module": "ML"}

## Learn when a delayed reward is worth an earlier cost

A toy study planner can offer an easy question immediately or spend a turn preparing a harder exercise. The easy question gives one point and ends the lesson. Preparation costs one point but enables a later exercise worth four. Choosing only the largest immediate reward always picks the easy option. A sequential decision problem must also consider how the current action changes future possibilities.

Reinforcement learning studies an agent interacting with an environment. A state is the information used to describe the current situation. An action is a choice available there. The environment returns a reward and the next state. A policy maps states to actions or distributions over actions. An episode is one sequence ending at a terminal state. In this example the current state is sufficient to determine the next outcome. A learner's actual knowledge is much less directly observable.

## Compare returns instead of immediate scores

The discounted return adds future rewards with a factor gamma per time step. A value function estimates expected return. An action-value function Q describes the expected return after choosing an action and following a policy thereafter. A terminal state contributes no later reward.

```math
G_t=r_{t+1}+\gamma r_{t+2}+\gamma^2r_{t+3}+\cdots
```

Tabular Q-learning updates one estimate using the observed reward and the best estimated value at the next state. The difference between that target and the current estimate is a temporal-difference error. The step size alpha controls how much of the new evidence replaces the old estimate.

```math
Q(s,a)\leftarrow Q(s,a)+\alpha\left[r+\gamma\max_{a'}Q(s',a')-Q(s,a)\right]
```

This is a bootstrapped update because part of the target comes from another current estimate. Learning from exploratory actions while targeting the greedy continuation is why this method is called off-policy.

```dot
"Start" -> "Finish" [label="easy +1"]
"Start" -> "Prepared" [label="prepare -1"]
"Prepared" -> "Finish" [label="solve +4"]
```

## Worked example

With gamma equal to 0.9, the easy action has return one. Preparation gives minus one plus 0.9 times four, or 2.6. At gamma equal to 0.25 the preparation return is zero and the easy action wins. The two policies optimize different preferences for delayed outcomes. Neither proves the reward definition captures real learning.

At initialization every estimate is zero. The first preparation step sees no future value yet and updates to minus 0.5 with alpha equal to 0.5. Solving then moves its estimate from zero to two. On the next visit preparation's target becomes minus one plus 1.8, or 0.8. Its old negative estimate starts recovering.

The program alternates the initial action so both choices receive coverage. This deterministic exploration schedule makes the trace reproducible. Rewards and transitions are synthetic, with no real learner exposed to experiments.

## Implementation

Save as `gen-rl.py` and run `python gen-rl.py` with Python 3.11 or newer.

```python
from math import isclose

world = {"start": {"easy": (1, "end"), "prepare": (-1, "ready")},
         "ready": {"solve": (4, "end")}, "end": {}}

def train(gamma):
    q = {s: {a: 0.0 for a in choices} for s, choices in world.items()}
    for episode in range(160):
        state = "start"
        while state != "end":
            action = ("prepare" if episode % 2 == 0 else "easy") if state == "start" else "solve"
            reward, following = world[state][action]
            future = max(q[following].values(), default=0.0)
            target = reward + gamma * future
            q[state][action] += 0.5 * (target - q[state][action])
            state = following
    return q

for gamma in (0.9, 0.25):
    learned = train(gamma)
    start = learned["start"]
    assert isclose(start["prepare"], -1 + gamma*4, abs_tol=1e-8)
    assert isclose(start["easy"], 1)
    print(gamma, max(start, key=start.get), round(start["prepare"], 3) + 0.0)
```

```text
0.9 prepare 2.6
0.25 easy 0.0
```

## Reading the result

The first policy accepts an immediate cost for a larger later return. The second prefers the immediate reward. Each update scans the next state's available actions. The table stores one number per state-action pair. Large continuous environments need representation learning or another approximation. The simple deterministic exercise does not establish general convergence with noisy rewards and constant step sizes.

## Evaluate the behavior the reward encourages

Measure return on separate episodes using the chosen evaluation policy. Also record constraint violations, worst outcomes and performance under altered conditions. If the system is rewarded only for engagement, it may learn to keep people clicking instead of helping them remember. Prefer offline evaluation, explicit user control and safe alternatives for consequential choices. A contextual bandit can be simpler when actions have no important influence on future states.

## Interview questions

### Why is this different from supervised learning?

The environment supplies consequences of selected actions without a complete label for every alternative. The policy influences which outcomes the system observes.

### Why must the terminal bootstrap be zero?

The episode ends there. Adding a future estimate would assign credit for rewards outside the defined task.

### What can go wrong with always choosing the current best action?

An early low estimate can keep an action from being tried again. Appropriate exploration or reliable historical coverage is needed to learn about alternatives.

## Revision

Specify states, actions, rewards and termination. Trace immediate and future contributions separately, ensure exploration and evaluate the intended behavior beyond the reward alone.
