# Cadence DSA index

## Sources and scope

The offline index in `app/src/main/assets/fraz.js` records the public Fraz sheets on LearnYard as observed on 1 January 2027. LearnYard supplies the module, submodule, order and difficulty. Problem statements, solutions and user histories stay on their respective sites. This is a snapshot. It makes no requests at runtime until the learner follows a link.

| LearnYard tab | Modules | Entries | Problem rows | Distinct problems | LeetCode problem rows | Distinct LeetCode problems |
|---|---:|---:|---:|---:|---:|---:|
| [All DSA Patterns](https://learnyard.com/practice/dsa) | 27 | 1,432 | 1,229 | 1,153 | 1,100 | 1,025 |
| [Interview Sheet](https://learnyard.com/practice/dsa?sheet=frazs-interview-sheet) | 20 | 327 | 313 | 310 | 277 | 274 |
| [Last Minute Sheet](https://learnyard.com/practice/dsa?sheet=frazs-last-minute-sheet) | 1 | 97 | 92 | 92 | 80 | 80 |

The 1,856 entries include 1,634 problem placements and 222 lesson placements. Some entries recur across sheets and even within one module. The full collection uses 1,356 distinct progress IDs including 1,153 for problems. A completion should appear wherever the same ID is listed. Never sum the three unique counts to estimate the number of distinct problems.

## Progress keys and destinations

- Each group has `sheet`, `name` and ordered `problems`. The final tab's single module is called “Any” on LearnYard. Use `topic` to distinguish its submodules. The first three modules of All DSA Patterns contain only lesson entries. Use `kind` to distinguish a problem from a lesson, independently of difficulty.
- The `lc:` prefix identifies a LeetCode slug shared across all sheets. For example, `lc:two-sum` always opens the [Two Sum problem](https://leetcode.com/problems/two-sum/). There are 1,457 such placements. The N-ary Tree reading on LeetCode Explore is a lesson.
- The other 177 problem placements use LearnYard's chosen hosts. They include 106 GeeksforGeeks, 26 Codeforces, 20 CSES, 10 AtCoder, 7 Code360, 5 SPOJ and 3 CodeChef rows. Several are readings on the linked host. `ref:` identifies an external destination by hostname and normalized path. Preserve separate exercises if a site later redirects their distinct links to a common page.
- For 77 introductory practice prompts and four placements of Radix Sort and Bucket Sort theory, LearnYard gives no specific external target. These 81 placements have `sheetOnly: true` and open the relevant source tab. Find the title in the sheet search. Their `drill:` key uses the normalized title so they do not collapse into one progress item. Twelve other sorting lesson placements link to matching LearnYard articles.

## Link checks and editorial decisions

- Checked all 1,025 LeetCode problem slugs against the [public catalogue snapshot](https://github.com/Zanger67/leetcode-question-data/blob/7176c0f2ff48116c64cd964eb6788e26f6d50935/data/leetcode.json). Removed tracking and description suffixes. Matched missing links to [Maximize Consecutive Elements](https://leetcode.com/problems/maximize-consecutive-elements-in-an-array-after-modification/), [Minimum Cost to Make at Least One Valid Path in a Grid](https://leetcode.com/problems/minimum-cost-to-make-at-least-one-valid-path-in-a-grid/) on two tabs and [Minimum Obstacle Removal to Reach Corner](https://leetcode.com/problems/minimum-obstacle-removal-to-reach-corner/). Updated Play with Chips to [its current problem](https://leetcode.com/problems/minimum-cost-to-move-chips-to-the-same-position/).
- When a source label disagrees with the target, `sourceTitle` preserves that label. The displayed title describes the destination. This applies to [Count The Repetitions](https://leetcode.com/problems/count-the-repetitions/), [Palindrome Partitioning III](https://leetcode.com/problems/palindrome-partitioning-iii/), [Count the Number of Infection Sequences](https://leetcode.com/problems/count-the-number-of-infection-sequences/), [Message Route](https://cses.fi/problemset/task/1667/), [Shortest Routes II](https://cses.fi/problemset/task/1672/) and [Greg and Graph](https://codeforces.com/problemset/problem/295/B). Corrected the duplicate nCr link for [Factorials of Large Numbers](https://www.geeksforgeeks.org/problems/factorials-of-large-numbers2508/1). Corrected spelling in several titles and topic labels.
- The Java array and recursion practice articles had obsolete links. Verified [Types of Arrays](https://read.learnyard.com/java-fundamentals/types-of-array-in-java/) and [Recursion Practice](https://read.learnyard.com/dsa/recursion-practice-problems-with-solutions/) directly. Switched three SPOJ destinations to HTTPS. Direct requests to some judges including SPOJ, CodeChef, Codeforces and Code360 returned HTTP 403 or timed out. Their public problem references were retained. No account, submission or full live link test was used.
- To refresh, review every tab and compare its public rows with the ordered groups. Keep existing IDs when titles change. Recheck difficulty, hosts, redirects and counts, run `node --check app/src/main/assets/fraz.js` and test progress under a repeated title across sheets before rebuilding both clients.
