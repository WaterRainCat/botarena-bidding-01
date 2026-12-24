// BotArena deterministic bidding strategy.
//
// Short note on how a bid is chosen:
//   * Pass when no valid bid exists (order larger than the capacity left, or
//     the ceiling is not above the cost of 3 points per capacity unit).
//   * Otherwise judge the order by its profit per capacity unit at the
//     ceiling, (ceiling - 3*size) / size, because capacity (24 units over
//     30 orders) is the scarce resource, not the number of orders.
//   * Early, while many orders remain and capacity is scarce relative to
//     them, pass on thin-margin orders and keep capacity for richer ones.
//     The required margin per unit falls as the duel runs out, reaching
//     zero on the last order, where any profitable bid beats idle capacity.
//     It is also zero whenever capacity is provably free: if winning this
//     order still leaves room for every remaining order at maximum size,
//     capacity can never bind again, so passing only throws profit away
//     and the bid is shaded keener to actually win it.
//   * When bidding, claim a share of the margin above cost: a larger share
//     when capacity is scarce (only rich wins are worth taking, so keep the
//     profit), a smaller share when capacity is plentiful or the duel is
//     nearly over (winning at all matters more than the last points).
//   * Seat 1 wins equal bids, so seat 2 shades its bid one point lower to
//     win ties it would otherwise lose; seat 1 keeps the point.
//   * Everything is a pure function of the five numbers on the line: no
//     randomness, no clock, no state carried between moments, so two runs
//     on the same input write identical bytes.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const COST_PER_UNIT = 3;
const ORDERS_PER_DUEL = 30;
const MAX_ORDER_SIZE = 5;

function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x;
}

/** The strategy's move at one moment: a bid, or null for pass. */
function move(order: number, size: number, ceiling: number, capacity: number, seat: number): number | null {
  // A moment that is not five whole numbers in range (a truncated or
  // malformed line) has no bid that can be shown valid: pass, never
  // let NaN or a fractional size leak into the answer file.
  if (![order, size, ceiling, capacity, seat].every(Number.isInteger)) return null;
  if (order < 1 || size < 1 || capacity < 0 || (seat !== 1 && seat !== 2)) return null;

  const cost = COST_PER_UNIT * size;
  if (size > capacity || ceiling <= cost) return null;

  const margin = ceiling - cost; // total profit if won at the ceiling
  const marginPerUnit = margin / size;
  const ordersLeft = Math.max(1, ORDERS_PER_DUEL - order + 1); // including this one
  const ordersAfter = ordersLeft - 1;
  // Capacity units available per remaining order. Starts at 24/30 = 0.8
  // against an average order size of 3, so capacity is scarce all duel;
  // it only becomes plentiful if little was won late in the duel.
  const unitsPerOrder = capacity / ordersLeft;

  // Capacity is provably free when winning this order still leaves room
  // for every remaining order at maximum size: no future order can ever
  // be turned away for capacity, so selectivity has nothing to protect.
  const capacityIsFree = capacity - size >= MAX_ORDER_SIZE * ordersAfter;

  // Selectivity: require a healthy profit per unit while future orders can
  // still offer better ones; relax towards zero as the duel ends, and
  // relax sooner when capacity is plentiful relative to what is left.
  const futureWeight = Math.sqrt(ordersAfter / (ORDERS_PER_DUEL - 1));
  const scarcityWeight = clamp(1.25 - 0.55 * unitsPerOrder, 0.25, 1.1);
  const requiredPerUnit = capacityIsFree ? 0 : 3.4 * futureWeight * scarcityWeight;
  if (marginPerUnit < requiredPerUnit) return null;

  // Bid share of the margin above cost. Scarce capacity -> keep more of
  // the margin (a win must pay for the units it burns); plentiful capacity
  // or the last orders -> bid keener to actually win. Rich orders can also
  // be bid a little keener in share terms and still pay well per unit.
  let share = 0.67 - 0.22 * clamp(unitsPerOrder / 1.6, 0, 1);
  share -= 0.1 * (1 - futureWeight); // keener near the end
  share -= 0.04 * clamp(marginPerUnit / 5, 0, 1); // keener on rich orders
  if (capacityIsFree) share -= 0.12; // idle capacity is worthless: win it
  share = clamp(share, 0.28, 0.72);

  let bid = cost + Math.max(1, Math.round(margin * share));
  if (seat === 2) bid -= 1; // seat 1 wins ties; shade to beat a tie
  // Stay inside the valid window no matter how the rounding fell.
  bid = clamp(bid, cost + 1, ceiling);
  return bid;
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

  // The grader mounts exactly one input file; its name decides the
  // output name. Optional argv paths are accepted for local runs.
  let inputPath = process.argv[2];
  let outputPath = process.argv[3];
  if (!inputPath) {
    const names = readdirSync(inputDir).filter((n) => n.endsWith('.in')).sort();
    if (names.length === 0) throw new Error(`no .in file in ${inputDir}`);
    inputPath = join(inputDir, names[0]);
    if (!outputPath) outputPath = join(outputDir, names[0].replace(/\.in$/, '.out'));
  }
  if (!outputPath) throw new Error('no output path');

  const tokens = readFileSync(inputPath, 'utf8').split(/\s+/).filter((t) => t.length > 0);
  const declared = Number(tokens[0] ?? 0);
  // Keep exactly one answer line per declared moment even if the file is
  // truncated: missing fields read as NaN and move() passes on them.
  const n = Number.isInteger(declared) && declared > 0 ? declared : 0;
  const answers: string[] = [];
  for (let i = 0; i < n; i++) {
    const base = 1 + i * 5;
    const order = Number(tokens[base]);
    const size = Number(tokens[base + 1]);
    const ceiling = Number(tokens[base + 2]);
    const capacity = Number(tokens[base + 3]);
    const seat = Number(tokens[base + 4]);
    const bid = move(order, size, ceiling, capacity, seat);
    answers.push(bid === null ? 'pass' : String(bid));
  }

  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, answers.length > 0 ? answers.join('\n') + '\n' : '');
}

main();
