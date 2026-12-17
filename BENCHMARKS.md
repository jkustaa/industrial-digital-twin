# Measurements

## 0.2.0 · 17 December 2026

### Software-in-the-loop timing

Intel Mac, 8 GiB, Node 26.13.1 and IronPLC 0.241.0. Two paced 140-step runs met all 11 state checkpoints each. The second includes the inter-scan trip latch change. Values measure the command, wrapper generation, compiler, VM, output decoding and JS plant together. Scheduling wait is excluded. A miss means the step finished after its absolute 100 ms slot. Samples use ordered ranks 70 and 133. The demo displays the second run.

| Run | Median ms | p95 ms | Peak ms | Late |
|---|---:|---:|---:|---:|
| Initial | 43.21 | 55.01 | 102.13 | 1/140 |
| Revised | 43.20 | 54.40 | 133.90 | 1/140 |

These are local observations from `npm run sil`. The two runs cannot establish a performance trend or a scheduling guarantee.

### Speed step

Four JS profiles use the same unloaded plant, 100 ms sample, feed-forward, drive and integral limits. The discrete law adds P times error, I times accumulated error in seconds and D times the raw error difference. D is per step. The compiled block retains the default gains. The graph displays the first 10 seconds. Metrics cover all 300 samples after a step from zero to 1 m/s.

| Profile | P / I / D | Settle (s) | Overshoot (%) | MAE (m/s) | IAE (m) |
|---|---|---:|---:|---:|---:|
| Gentle | 0.15 / 0.10 / 0.02 | 1.9 | 1.5491 | 0.0222 | 0.6651 |
| Default | 0.40 / 0.30 / 0.05 | 5.8 | 3.5804 | 0.0199 | 0.5968 |
| Fast | 1.20 / 0.20 / 0.08 | 1.3 | 1.6907 | 0.0190 | 0.5685 |
| High I | 0.40 / 1.20 / 0.05 | 3.9 | 11.5452 | 0.0195 | 0.5835 |

Settling is the first sample after the last excursion outside ±2% through 30 s. Overshoot is the positive peak above target relative to target. MAE averages absolute speed error. IAE sums absolute error times 0.1 s. Fast settled soonest and minimized IAE here. Gentle had the least overshoot. No default was changed based on one load case.

### Separate maintenance evaluation

The original 50 healthy calibration runs and thresholds remain unchanged. After choosing a confirmation rule, we used fresh deterministic traces with seeds 10000 + 1000 × class index + 0…99 in episodes.js order. The 800 new simulations share the original generator and wider test noise. Each method receives equivalent observations, with no fault labels. A flag requires two consecutive abnormal samples on any channels above 3.5 standard deviations in absolute value. A missing reading or deviation above 6 triggers immediately. Memory resets each episode. This is offline anomaly detection.

| Detector | False alarms / 100 | Detected / 700 | Mean delay (s) | Bearing (s) | Drag (s) |
|---|---:|---:|---:|---:|---:|
| Rules | 0 | 700 | 4.3491 | 9.742 | 12.800 |
| Original 3.5σ | 41 | 700 | 0.9967 | 2.486 | 3.274 |
| Confirmed | 0 | 700 | 1.6377 | 3.706 | 6.422 |

Delay includes the first post-injection sample. Confirmation cost 0.641 s on average, with a larger penalty on drag. The original statistic can flag noise before the fault has a measurable effect. A correct episode label does not prove causal identification. Zero false alarms in 100 healthy runs does not guarantee zero future errors. The model supplies neither observed machine data nor remaining-life estimates.

[Generated values and curves](docs/results.js) · `npm run compare` checks them against fresh computation.

## 0.1.0 · historical baseline

[Raw run](results.txt) · Reproduce with `npm run benchmark`. Intel-based Mac, 8 GiB, Node 26.13.1. These are synthetic data and one workstation's measurements.

## Held-out detection

Training uses 50 healthy traces of 200 scans with seeds 1–50. The held-out generator uses non-overlapping seeds 1000–1739, with 40 episodes per class, variable warm-up and a wider load-noise distribution. Each trace ends at trip or 20 simulated seconds. Neither detector receives the injected fault label. The rule thresholds use the model's operating assumptions. The alternative fits per-channel means and population deviations on training only, floors deviation at 0.03 and triggers on any absolute standardized deviation above 3.5. Both treat missing temperature as abnormal.

| Method | True positive | False positive | Precision | Recall | Accuracy | Mean delay on detections |
|---|---:|---:|---:|---:|---:|---:|
| Fixed rules | 280 | 0 / 40 | 100% | 100% | 100% | 4.259 s |
| Standardized deviation | 280 | 20 / 40 | 93.33% | 100% | 93.75% | 0.939 s |

An episode counts once on the first flag. Delay starts at injection and includes the first 0.1 s scan. For gradual bearing wear, mean rule delay was 9.563 s versus 2.690 s. For drag the respective delays were 12.8 s and 3.1 s. The statistical detector suffers from repeated opportunities for false alarms under wider noise. These are binary anomaly results, not cause classification. The rules benefit from a known simulator and easily separated faults. The HMI uses rules and an exponentially smoothed vibration indicator. The standardized detector is an offline comparison. No field lifetime prediction was validated.

## Resources

Five batches of 100,000 fixed steps in one process took 40.76, 38.01, 45.54, 40.45 and 42.48 ms. Median 40.76 ms, range 38.01–45.54 ms. Benchmark process peak RSS was 60,216 KiB. No rendering, I/O or scheduled waiting is in that loop.

With all protocols enabled, two macOS ps snapshots of the Node server showed 217,792 and 190,188 KiB RSS and 0.3% and 0.2% CPU respectively. These spot readings exclude Chrome and test processes. They are not peak, steady-state or host totals. A live scan is scheduled at 10 Hz with no real-time guarantee.
