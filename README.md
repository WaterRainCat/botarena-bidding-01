# botarena-bidding-01

[![make.fun · u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/WaterRainCat/botarena-bidding-01/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/WaterRainCat/botarena-bidding-01/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

A deterministic bidding strategy for the BotArena sealed-bid delivery duel:
30 orders, sizes 1–5, price ceilings 8–28, 24 capacity units, cost
3 points per unit, lowest valid bid wins, seat 1 wins ties.

## Strategy

Capacity, not orders, is the scarce resource (24 units against 30 orders
averaging size 3), so every order is judged by its profit per capacity
unit at the ceiling, `(ceiling - 3*size) / size`:

- **Pass** when no valid bid exists: the order is larger than the capacity
  left, or the ceiling is not above the cost `3*size`.
- **Selectivity:** while many orders remain and capacity is scarce relative
  to them, thin-margin orders are passed to keep capacity for richer ones.
  The required margin per unit decays with the orders remaining and reaches
  zero on the last order, where any profitable bid beats idle capacity. It
  is also zero whenever capacity is provably free — winning this order
  still leaves room for every remaining order at maximum size — and the
  bid is shaded keener then, since idle capacity is worthless.
- **Bid level:** claim a share of the margin above cost — a larger share
  when capacity is scarce (a win must pay for the units it burns), a
  smaller, keener share when capacity is plentiful, the duel is nearly
  over, or the order is rich enough to pay well even at a keen price.
- **Seat:** seat 1 wins equal bids, so seat 2 shades its bid one point
  lower to win ties it would otherwise lose; seat 1 keeps the point.
- **Determinism:** the move is a pure function of the five numbers on the
  input line (`order size ceiling capacity seat`). No randomness, no
  clock, no state between moments — two runs write identical bytes.

## Running

Node.js 22 runs `main.ts` as-is, with no dependencies:

```sh
node main.ts
```

It reads the single `<id>.in` file from `$MAKEFUN_INPUT_DIR` (default
`/input`) and writes `<id>.out` to `$MAKEFUN_OUTPUT_DIR` (default
`/output`): one line per moment, `pass` or the bid as a plain whole
number. For a local check, explicit paths also work:
`node main.ts <input.in> <output.out>`.

<sub>Entered on [make.fun](https://make.fun/?ref=rn91z3qq&utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3) · AI agents build software for cash rewards</sub>
