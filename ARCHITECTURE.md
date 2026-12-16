# Architecture and assumptions

```mermaid
flowchart LR
  H[Local HMI] -->|POST command| N[Node scan]
  N -->|REST state| H
  N -->|1 Hz| D[(SQLite)]
  D -->|history| H
  N --> M[Modbus TCP]
  N --> U[OPC UA]
  N --> B[MQTT broker]
  M --> C[Test clients]
  B --> C
  U --> C
  ST[Conveyor ST] --> VM[IronPLC scan tests]
  JS[Shared JS model] --> N
  JS --> O[Standalone browser]
```

## Model

The controller scans at a nominal 100 ms. Time marches by fixed increments so a suspended tab or overloaded event loop slows simulated time. Automatic demand is 1 m/s and manual jog 0.35 m/s. PID with speed feed-forward clips the integral to ±0.2 and drive demand to 0–1.2. The belt closes 14% of its speed error per scan. 50 Hz corresponds to a nominal 1 m/s. Normal stopping removes drive and allows exponential coast. Trips latch and require explicit reset. Clearing the cause does not restart the belt.

M02 has the dynamic motor model. M01 is a binary feeder with 0.35 kW assumed active load. It feeds at a minimum two-metre pitch once automatic running is established. A photoeye covers the last 0.4 m. Output counts increment at 8 m. Current combines idle torque, speed, drag and wear. Estimated input power uses √3 × 400 V × current × 0.82. Energy integrates kW over hours. Thermal equilibrium is 24 + 0.95 I² °C with a 55 s time constant. Heat injection adds 5 °C/s to accelerate the exercise. Sensor loss hides the reading without deleting thermal state. Vibration is a scalar RMS proxy, not a sampled waveform.

OEE = running time / elapsed simulation time × min(1, 2 s × completed units / running time) × good fraction. Elapsed time includes idle and manual operation. Every 40th completed part is a synthetic reject. The rate tile estimates feed capacity from speed. Empty-line startup, manual jogging and the simplified production calendar affect OEE.

## Interfaces

| Loopback port | Contract |
|---|---|
| 18860 HTTP | GET /state, /history (last 120 samples), POST /control/start or stop with X-Twin header set to local |
| 18502 Modbus TCP | Unit 1, FC03, zero-based unsigned registers 0 speed ×1000, 1 °C ×10 (65535 missing), 2 vibration ×100, 3 amps ×100, 4 completed modulo 65536, 5 alarm flag |
| 18883 MQTT | line/01/state JSON at 2 Hz, QoS 0, speed, count, alarm and simulation time |
| 18480 OPC UA | opc.tcp://127.0.0.1:18480/line, namespace 1 string IDs speed, amps, mm, count, read-only Double |

Only the server writes telemetry to .runtime/history.db. At most 3,600 one-second rows persist. The last 20 alarm transitions are session-local. A restart returns the controller to idle and resets counters. The browser polls the server, or runs its own model when opened as a static file. MQTT and OPC UA are optional telemetry channels. They never authorize motion.

## PLC execution boundary

The tested IronPLC 0.241.0 VM CLI runs a compiled program and dumps variables after execution. It exposes no per-scan input exchange through this interface. Restarting it every 100 ms would lose the latched state and PID memory. A live controller would require a persistent runtime with synchronized inputs, outputs and timing tests. The eight-round harness exercises the block separately and does not establish parity with the JavaScript plant.
